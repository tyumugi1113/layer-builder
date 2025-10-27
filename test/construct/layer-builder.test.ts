import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { Construct } from 'constructs';
import { LayerBuilder } from '../../lib/construct/layer-builder';

describe('LayerBuilderのテスト', () => {
  let template: Template;

  beforeAll(() => {
    // Appの作成
    const app = new cdk.App();

    class LayerBuilderTestStack extends cdk.Stack {
      constructor(scope: Construct, id: string, props?: cdk.StackProps) {
        super(scope, id, props);
        new LayerBuilder(this, 'LayerBuilder');
      }
    }

    // Stackの作成
    const testStack = new LayerBuilderTestStack(app, 'LayerBuilderTestStack', {
      env: { account: '111122223333', region: 'ap-northeast-1' },
    });

    // Templateの作成
    template = Template.fromStack(testStack);
  });

  // スナップショットテスト
  test('Snapshot Test', () => {
    expect(template.toJSON()).toMatchSnapshot();
  });
});
