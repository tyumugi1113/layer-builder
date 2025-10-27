import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { LayerBuilderStack } from '../../lib/stack/layer-builder-stack';

describe('LayerBuilderのテスト', () => {
  let template: Template;

  beforeAll(() => {
    // Appの作成
    const app = new cdk.App();

    // Stackの作成
    const testStack = new LayerBuilderStack(app, 'LayerBuilderStack', {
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
