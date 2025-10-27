// Replace hash values and unstable names of assets in snapshots with fixed values
const accountIdMatch = '[0-9]{12}';
const regionNameMatch = '[0-9a-z]{1,}';
const bucketNameMatch = new RegExp(`cdk-[0-9a-z]{9}-assets-${accountIdMatch}-${regionNameMatch}`);
const jsonAssetMatch = /[0-9a-f]{64}\.json/;
const zipAssetMatch = /[0-9a-f]{64}\.zip/;
// Sample Pattern:
//  \"cdk-assets --path \\\"assembly-BLEA-Prod-Stage/BLEAProdStageBLEADBAuroraPg1F6BF089.assets.json\\\" --verbose publish \\\"eb5b005c858404ea0c8f68098ed5dcdf5340e02461f149751d10f59c210d5ef8:current_account-ap-northeast-1\\\"\"
const cdkAssetsPublishMatch = /[0-9a-f]{64}:current_account-[0-9a-z-]{1,}/;

module.exports = {
  test: (val: unknown) =>
    typeof val === 'string' &&
    (val.match(bucketNameMatch) != null ||
      val.match(jsonAssetMatch) != null ||
      val.match(zipAssetMatch) != null ||
      val.match(cdkAssetsPublishMatch) != null),
  print: (val: string) => {
    const replaceVal = val
      .replace(bucketNameMatch, 'dummy-bucket-name')
      .replace(jsonAssetMatch, 'dummy-assets.json')
      .replace(zipAssetMatch, 'dummy-assets.zip')
      .replace(cdkAssetsPublishMatch, 'dummy-publish-assets');
    return `"${replaceVal}"`;
  },
  /* eslint @typescript-eslint/no-explicit-any: 0 */
  serialize: (val: any) => {
    return `"${val.replace(/[A-Fa-f0-9]{64}(\.zip|\.json|:[A-Za-z0-9_-]*)/g, 'HASH-REPLACED$1')}"`;
  },
};
