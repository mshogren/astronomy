# Use Vite as bundler for libraries

## Context and Problem Statement

We need to pick a bundler/framework for building our libraries.

Which one should we choose?

## Decision Drivers

These are the core decision drivers
* Prefer not to worry about bundler setup.
* Need formatting, linting and testing.
* Prefer fewer dependencies.
* Prefer smaller bundle size.
* Prefer flexibility in configuration.

## Considered Options

* [Vite](https://vitejs.dev/) - Next Generation Frontend Tooling.
* [esbuild](https://esbuild.github.io/) - An extremely fast bundler for the web.


## Decision Outcome

Chosen option: "Vite", because
* Vite is a tool that is compatible for use with Svelte or Vue if we decide to change UI frameworks in the future.
* Vite bundles using esbuild anyway but provides more than just compilation/bundling.
