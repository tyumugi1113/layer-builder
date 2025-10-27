import { Environment } from 'aws-cdk-lib';

// Parameters for Application
export interface LayerBuilderParameter {
  env?: Environment;
  sysName: string;
}

export const parameter: LayerBuilderParameter = {
  env: {
    account: 'xxxxxxxxxxxx',
    region: 'ap-northeast-1',
  },
  sysName: 'layer-builder',
};
