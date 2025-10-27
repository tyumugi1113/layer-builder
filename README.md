# Lambda Layer Builder

このリポジトリは、AWS Lambda Layerを動的に作成、更新、および削除するためのCDKプロジェクトです。Pythonの`requirements.txt`ファイルの内容に基づいて、必要なライブラリを含むLambda Layerを自動的に構築します。

## 概要

`LayerBuilder`は、AWS CDKのカスタムリソースとして実装されており、CloudFormationスタックのデプロイ時にLambda Layerを管理します。これにより、Lambda関数のデプロイプロセスから依存関係の管理を分離し、より効率的な開発ワークフローを実現します。

主な機能:

- `requirements.txt`の内容に基づいてPython Lambda Layerを動的に作成・更新。
- 既存のLayerバージョンをチェックし、同じ依存関係のLayerがあれば再利用。
- Layerのサイズが50MBを超過しないか検証。
- 古いLayerバージョンを自動的にクリーンアップ（最新5バージョンを保持）。
- CloudFormationスタックの削除時にLayerを自動的に削除。

## 使い方

### 1. LayerBuilderのデプロイ

`LayerBuilder`はCDKコンストラクトとして提供されます。あなたのCDKアプリケーションに組み込むことで、Layerを管理するLambda関数をデプロイできます。

```typescript
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { LayerBuilder } from './lib/construct/layer-builder'; // LayerBuilderのパスを適宜変更

export class MyStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // LayerBuilderコンストラクトをインスタンス化
    const layerBuilder = new LayerBuilder(this, 'MyLayerBuilder');

    // LayerBuilderのLambda関数を直接呼び出すことも可能ですが、
    // 通常はカスタムリソースとして利用します。
    // 例: layerBuilder.function.functionArn
  }
}
```

### 2. カスタムリソースとしての利用

`LayerBuilder`のLambda関数は、CloudFormationカスタムリソースのプロバイダーとして機能します。これにより、CloudFormationテンプレート内で動的にLayerを作成・更新できます。

以下は、`requirements.txt`の内容を渡してLayerを作成するカスタムリソースの例です。

```typescript
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { CustomResource, CustomResourceProvider } from 'aws-cdk-lib/custom-resources';
import { LayerBuilder } from './lib/construct/layer-builder'; // LayerBuilderのパスを適宜変更
import * as fs from 'fs';

export interface DynamicLayerProps extends cdk.StackProps {
  readonly layerName: string;
  readonly requirementsFilePath: string;
}

export class DynamicLayerStack extends cdk.Stack {
  public readonly layerVersionArn: string;

  constructor(scope: Construct, id: string, props: DynamicLayerProps) {
    super(scope, id, props);

    const layerBuilder = new LayerBuilder(this, 'LayerBuilder');

    // requirements.txt の内容を読み込む
    const requirementsContent = fs.readFileSync(props.requirementsFilePath, 'utf-8');

    // カスタムリソースを作成
    const dynamicLayer = new CustomResource(this, 'DynamicLayer', {
      serviceToken: layerBuilder.function.functionArn,
      properties: {
        LayerName: props.layerName,
        Requirements: requirementsContent,
      },
    });

    this.layerVersionArn = dynamicLayer.getAtt('LayerVersionArn').toString();

    // 例: 作成されたLayerをLambda関数にアタッチ
    // new lmd.Function(this, 'MyLambda', {
    //   runtime: lmd.Runtime.PYTHON_3_13,
    //   handler: 'index.handler',
    //   code: lmd.Code.fromInline('def handler(event, context): return "Hello"'),
    //   layers: [lmd.LayerVersion.fromLayerVersionArn(this, 'ImportedLayer', this.layerVersionArn)],
    // });
  }
}
```

この例では、`DynamicLayerStack`が`LayerBuilder`を利用して、指定された`requirements.txt`からLayerを作成し、そのARNをエクスポートします。

### 3. Layerの更新

`requirements.txt`の内容を変更してCDKスタックを再デプロイすると、`LayerBuilder`は新しい依存関係に基づいてLayerを自動的に更新します。同じ`requirements.txt`の内容であれば、既存のLayerバージョンが再利用されます。

### 4. Layerの削除

`DynamicLayerStack`（または`LayerBuilder`を利用しているスタック）を削除すると、関連するLambda Layerも自動的に削除されます。

## 開発

### 必要なコマンド

- `npm run build` &nbsp; TypeScriptをJavaScriptにコンパイル
- `npm run watch` &nbsp; 変更を監視してコンパイル
- `npm run test` &nbsp; Jestユニットテストを実行
- `npx cdk deploy` &nbsp; このスタックをデフォルトのAWSアカウント/リージョンにデプロイ
- `npx cdk diff` &nbsp; デプロイ済みのスタックと現在の状態を比較
- `npx cdk synth` &nbsp; 合成されたCloudFormationテンプレートを出力
