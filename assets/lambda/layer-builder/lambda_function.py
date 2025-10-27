import json
import subprocess
import boto3
import os
import tempfile
import shutil
import hashlib
import logging
from typing import Dict, Any

# ロガーの設定
logger = logging.getLogger()
logger.setLevel(logging.INFO)

# AWS クライアント
lambda_client = boto3.client("lambda")


def create_or_update_layer(requirements: str, layer_name: str) -> Dict[str, str]:
    """Lambda Layerを作成または更新"""
    # requirements ハッシュを計算（Description に埋め込む用）
    req_hash = hashlib.sha256(requirements.encode("utf-8")).hexdigest()[:16]
    logger.info(f"Requirements hash: {req_hash}")

    # 既存 Layer を確認して同じハッシュのものがあれば再利用
    try:
        existing_versions = lambda_client.list_layer_versions(
            LayerName=layer_name,
            MaxItems=50,  # 最新50個まで確認
        ).get("LayerVersions", [])

        for v in existing_versions:
            if req_hash in v.get("Description", ""):
                logger.info(f"Reusing existing layer: {v['LayerVersionArn']}")
                return {"LayerVersionArn": v["LayerVersionArn"]}

    except lambda_client.exceptions.ResourceNotFoundException:
        logger.info(f"Layer {layer_name} does not exist yet, will create new one")

    # 一時ディレクトリを作成
    tmp_dir = None
    try:
        tmp_dir = tempfile.mkdtemp(prefix="layer-builder-")
        logger.info(f"Created temp directory: {tmp_dir}")

        # requirements.txt を /tmp に書き出し
        req_path = os.path.join(tmp_dir, "requirements.txt")
        with open(req_path, "w") as f:
            f.write(requirements)
        logger.info(f"Written requirements to: {req_path}")

        # python ディレクトリに pip install
        python_dir = os.path.join(tmp_dir, "python")
        os.makedirs(python_dir, exist_ok=True)

        logger.info("Installing packages...")
        result = subprocess.run(
            [
                "pip",
                "install",
                "-r",
                req_path,
                "-t",
                python_dir,
                "--no-cache-dir",
                "-q",
            ],
            capture_output=True,
            text=True,
            check=True,
        )
        if result.stderr:
            logger.warning(f"pip install warnings: {result.stderr}")
        logger.info("Packages installed successfully")

        # zip 作成
        zip_base_path = os.path.join(tmp_dir, "layer")
        zip_path = f"{zip_base_path}.zip"
        shutil.make_archive(zip_base_path, "zip", tmp_dir, "python")
        logger.info(f"Created zip file: {zip_path}")

        # ファイルサイズを確認（Lambdaの制限は50MB）
        zip_size = os.path.getsize(zip_path)
        logger.info(f"Zip file size: {zip_size / 1024 / 1024:.2f} MB")

        if zip_size > 50 * 1024 * 1024:
            raise ValueError(
                f"Layer zip file is too large: {zip_size / 1024 / 1024:.2f} MB (max 50 MB)"
            )

        # Lambda Layer を作成
        with open(zip_path, "rb") as f:
            zip_bytes = f.read()

        response = lambda_client.publish_layer_version(
            LayerName=layer_name,
            Content={"ZipFile": zip_bytes},
            CompatibleRuntimes=["python3.12", "python3.11", "python3.10"],
            Description=f"Requirements hash: {req_hash}",
        )

        logger.info(f"Created new layer: {response['LayerVersionArn']}")

        # 古いバージョンを削除（最新5個を残す）
        cleanup_old_versions(layer_name, keep_versions=5)

        return {"LayerVersionArn": response["LayerVersionArn"]}

    finally:
        # 一時ディレクトリをクリーンアップ
        if tmp_dir and os.path.exists(tmp_dir):
            try:
                shutil.rmtree(tmp_dir)
                logger.info(f"Cleaned up temp directory: {tmp_dir}")
            except Exception as e:
                logger.warning(f"Failed to cleanup temp directory: {str(e)}")


def cleanup_old_versions(layer_name: str, keep_versions: int = 5) -> None:
    """古いLayerバージョンを削除"""
    try:
        versions = lambda_client.list_layer_versions(
            LayerName=layer_name, MaxItems=50
        ).get("LayerVersions", [])

        if len(versions) > keep_versions:
            for v in versions[keep_versions:]:
                try:
                    lambda_client.delete_layer_version(
                        LayerName=layer_name, VersionNumber=v["Version"]
                    )
                    logger.info(f"Deleted old layer version: {v['Version']}")
                except Exception as e:
                    logger.warning(
                        f"Failed to delete layer version {v['Version']}: {str(e)}"
                    )

    except Exception as e:
        logger.warning(f"Failed to cleanup old versions: {str(e)}")


def delete_layer(layer_name: str) -> None:
    """Layerを削除（全バージョン）"""
    try:
        versions = lambda_client.list_layer_versions(
            LayerName=layer_name, MaxItems=50
        ).get("LayerVersions", [])

        for v in versions:
            try:
                lambda_client.delete_layer_version(
                    LayerName=layer_name, VersionNumber=v["Version"]
                )
                logger.info(f"Deleted layer version: {v['Version']}")
            except Exception as e:
                logger.warning(
                    f"Failed to delete layer version {v['Version']}: {str(e)}"
                )

    except lambda_client.exceptions.ResourceNotFoundException:
        logger.info(f"Layer {layer_name} does not exist, nothing to delete")
    except Exception as e:
        logger.warning(f"Failed to delete layer: {str(e)}")


def lambda_handler(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    """Provider用 Layer Builder Lambda関数"""
    logger.info(f"Received event: {json.dumps(event)}")

    request_type = event.get("RequestType", "")
    physical_resource_id = event.get("PhysicalResourceId", "")

    # プロパティを取得
    properties = event.get("ResourceProperties", {})
    requirements = properties.get("Requirements", "")
    layer_name = properties.get("LayerName", "DynamicRequirementsLayer")

    if request_type in ["Create", "Update"]:
        if not requirements:
            raise ValueError("Requirements property is required")

        logger.info(f"Processing {request_type} request for layer: {layer_name}")
        result = create_or_update_layer(requirements, layer_name)
        layer_version_arn = result["LayerVersionArn"]

        # Provider用のレスポンス形式
        return {
            "Data": {"LayerVersionArn": layer_version_arn},
            "PhysicalResourceId": layer_version_arn,  # LayerVersionArnを識別子として使用
        }

    elif request_type == "Delete":
        logger.info(f"Processing Delete request for layer: {layer_name}")
        delete_layer(layer_name)

        # Provider用のレスポンス形式（Deleteの場合）
        return {"Data": {}, "PhysicalResourceId": physical_resource_id or "deleted"}

    else:
        # 通常のLambda呼び出し（テスト用）
        logger.info("Processing direct invocation (test mode)")
        requirements = event.get("requirements", "boto3==1.26.137")
        layer_name = event.get("layer_name", "TestLayer")

        result = create_or_update_layer(requirements, layer_name)
        layer_version_arn = result["LayerVersionArn"]

        # テスト用のレスポンス
        return {
            "Data": {"LayerVersionArn": layer_version_arn},
            "PhysicalResourceId": layer_version_arn,
        }
