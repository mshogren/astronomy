# Use an automated software release pipeline

## Context and Problem Statement

We need to pick a method and associated tools to use to release our software package that
* reduces the friction and effort in releasing versioned software
* helps us generate release notes and changelogs
* maintains [semantic versioning](https://semver.org/)

Which one should we choose?

## Considered Options

* [semantic-release](https://semantic-release.gitbook.io/semantic-release/)
* [Conventional Changelog Action](https://github.com/marketplace/actions/conventional-changelog-action)
* [Manual processes for packaging](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry#pushing-container-images) and [release](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository#creating-a-release)

## Decision Outcome

Chosen option: "semantic-release", because
* Conventional Changelog Action is longer compatible with the ESM module versions for some of our dependencies such as conventionalcommits.
* semantic-release is extremely flexible and aimed at npm package publishers and somewhat more complicated for non-default configurations.
* Manual processes are error prone and may be ignored or forgotten once changes become less frequent.
