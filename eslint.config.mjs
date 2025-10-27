import js from "@eslint/js";
import ts from "@typescript-eslint/eslint-plugin";
import tsParser from "@typescript-eslint/parser";
import cdkPlugin from "eslint-cdk-plugin";
import prettier from "eslint-config-prettier";

export default [
  js.configs.recommended,
  cdkPlugin.configs.recommended,
  {
    ignores: ['**/node_modules/**/*', '**/cdk.out/**/*', '**/*.js', '**/*.d.ts', "eslint.config.mjs",],
  },
  {
    files: ["**/*.ts", "**/*.tsx"],
    languageOptions: {
      globals: { // eslint-plugin-jestを導入すれば以下は不要
        describe: "readonly",
        beforeAll: "readonly",
        module: "readonly",
        test: "readonly",
        expect: "readonly",
      },
      parser: tsParser,
      sourceType: 'script',
      parserOptions: {
        project: "./tsconfig.json",
      },
    },
    plugins: {
      "@typescript-eslint": ts,
    },
    rules: {
      ...ts.configs.recommended.rules,
      ...cdkPlugin.configs.recommended.rules
    },
  },
  {
    files: ["test/**/*.ts", "test/**/*.tsx"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off"
    },
  },
  prettier,
];
