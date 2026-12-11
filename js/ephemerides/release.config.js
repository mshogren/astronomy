/**
 * @type {import('semantic-release').GlobalConfig}
 */
export default {
  branches: ['main'],
  // The package is @tsastronomy/ephemerides, so its tags carry the scope too:
  // a tag named for the old unscoped package would not match the published name.
  tagFormat: '@tsastronomy/ephemerides@v${version}',
  extends: ['semantic-release-monorepo'],
  plugins: [
    [
      '@semantic-release/commit-analyzer',
      {
        preset: 'conventionalcommits',
      },
    ],
    '@semantic-release/release-notes-generator',
    [
      '@semantic-release/npm',
      {
        npmPublish: false,
      },
    ],
    [
      '@semantic-release/git',
      {
        assets: ['package.json'],
        message:
          'chore(release): ${nextRelease.version} [skip ci]\n\n${nextRelease.notes}',
      },
    ],
    //'@semantic-release/github',
  ],
};
