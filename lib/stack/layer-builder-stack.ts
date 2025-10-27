import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { LayerBuilder } from '../construct/layer-builder';
import { RequestsLambda } from '../construct/requests-lambda';

export class LayerBuilderStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // 共通のLayerBuilderを作成
    const layerBuilder = new LayerBuilder(this, 'LayerBuilder');

    // RequestsLambdaを追加
    new RequestsLambda(this, 'RequestsLambda', {
      layerBuilder: layerBuilder.function,
    });
  }
}
