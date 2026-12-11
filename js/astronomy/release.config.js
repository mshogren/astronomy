/**
 * @type {import('semantic-release').GlobalConfig}
 */
export default {
  branches: ['main'],
  // Scoped with the organization, like the package itself.
  tagFormat: '@tsastronomy/astronomy@v${version}',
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
