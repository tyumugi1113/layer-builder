import * as cdk from 'aws-cdk-lib';
import { aws_iam as iam, aws_lambda as lmd, aws_logs as logs } from 'aws-cdk-lib';
import { Construct } from 'constructs';

export class LayerBuilder extends Construct {
  public readonly function: lmd.Function;

  constructor(scope: Construct, id: string) {
    super(scope, id);

    const logGroup = new logs.LogGroup(this, 'LogGroup', {
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      retention: logs.RetentionDays.THREE_MONTHS,
    });

    // Lambda関数を作成
    this.function = new lmd.Function(this, 'Function', {
      runtime: lmd.Runtime.PYTHON_3_13,
      handler: 'lambda_function.lambda_handler',
      code: lmd.Code.fromAsset('assets/lambda/layer-builder'),
      memorySize: 1024,
      description: 'LayerBuilderFunction',
      logGroup: logGroup,
      timeout: cdk.Duration.minutes(15),
    });

    // Lambda Layer管理に必要な権限を付与
    this.function.addToRolePolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions: ['lambda:PublishLayerVersion', 'lambda:ListLayerVersions', 'lambda:DeleteLayerVersion'],
        resources: [
          cdk.Stack.of(this).formatArn({
            service: 'lambda',
            resource: 'layer:*',
          }),
        ],
      }),
    );
  }
}
