#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { LayerBuilderStack } from '../lib/stack/layer-builder-stack';
import { parameter } from '../parameter';

const app = new cdk.App();
new LayerBuilderStack(app, 'LayerBuilderStack', {
  description: 'LayerBuilder',
  env: {
    account: parameter.env?.account,
    region: parameter.env?.region,
  },
});
