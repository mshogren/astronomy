# Use Github Actions for CI/CD

## Context and Problem Statement

We need to pick a tool for Continuous Integration and Continuous Delivery
* that provides us with an opportunity to learn a new technology
* allows us to implement the technical requirements of the project
* allows us to be productive

Which one should we choose?

## Decision Drivers

These are the core decision drivers
* Cost, either monetary for a hosted service, or in time, effort and maintenance for a self-hosted solution.
* Plain text configuration allows the build configuration to be stored modified and diff'ed in the same repository as the source code for the project.
* Features
  * Monorepo compatibility
  * Build chaining
  * Storing and reusing build artifacts

## Considered Options

* [Github Actions](https://docs.github.com/en/actions)
* [Azure DevOps Pipelines](https://docs.microsoft.com/en-us/azure/devops/pipelines/?view=azure-devops)
* [Gitlab CI/CD](https://docs.gitlab.com/ee/ci/index.html)
* [CircleCI](https://circleci.com/docs/)

## Decision Outcome

Chosen option: "Github Actions", because
* Github Actions has advanced features, good documentation, and is currently being improved by Github
* Github Actions is well integrated with our chosen source repository
* Github Actions may help with other tasks in a Github repository and be worth learning just for that
* The current project is not likely to require the advanced artifact dependencies and build chaining features mentioned above, but if it is unable to handle that in the future we can try to use Gitlab CI/CD or CircleCI instead, though it is not clear that they would be better.
