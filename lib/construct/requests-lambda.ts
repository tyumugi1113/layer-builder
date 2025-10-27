import * as cdk from 'aws-cdk-lib';
import { custom_resources as cr, aws_lambda as lmd, aws_logs as logs } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as fs from 'fs';

export interface IRequestsLambdaProps {
  /**
   * LayerBuilderインスタンス
   */
  readonly layerBuilder: lmd.IFunction;
}

export class RequestsLambda extends Construct {
  constructor(scope: Construct, id: string, props: IRequestsLambdaProps) {
    super(scope, id);

    const logGroup = new logs.LogGroup(this, 'LogGroup', {
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      retention: logs.RetentionDays.THREE_MONTHS,
    });

    // requirements.txtを読み込む
    const requirementsPath = 'assets/lambda/requests-lambda/requirements.txt';
    const requirements = fs.readFileSync(requirementsPath, 'utf-8');

    // 共通のLayerBuilderを使用してCustomResourceを作成
    const provider = new cr.Provider(this, 'RequestsLambdaLayerProvider', {
      onEventHandler: props.layerBuilder,
    });

    const layerResource = new cdk.CustomResource(this, 'RequestsLambdaLayer', {
      serviceToken: provider.serviceToken,
      properties: {
        Requirements: requirements,
        LayerName: 'RequestsLambdaLayer',
      },
    });

    // CustomResourceから返されるLayerVersionArnを取得
    const layerVersionArn = layerResource.getAttString('LayerVersionArn');

    // LayerVersionオブジェクトを作成
    const layer = lmd.LayerVersion.fromLayerVersionArn(this, 'ImportedRequestsLambdaLayer', layerVersionArn);

    // Lambda関数を作成（Layerを適用）
    const lambdaFunction = new lmd.Function(this, 'Function', {
      runtime: lmd.Runtime.PYTHON_3_13,
      handler: 'lambda_function.lambda_handler',
      code: lmd.Code.fromAsset('assets/lambda/requests-lambda'),
      memorySize: 1024,
      description: 'RequestsLambda',
      logGroup: logGroup,
      timeout: cdk.Duration.minutes(15),
      layers: [layer],
    });

    // CustomResourceのLayer作成が完了してからLambda関数をデプロイするように明示的な依存関係を追加
    lambdaFunction.node.addDependency(layerResource);
  }
}
