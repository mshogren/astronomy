# Use coverage and mutation testing

## Context and Problem Statement

Pur libraries have test suites that pass, but nothing says
much about whether those tests would notice a change in behaviour. Coverage
says which lines ran; it does not say whether anything was asserted about them.
Mutation testing says whether a change to the code makes a test fail, which is
the closest automated proxy for "would we catch this regression".

Where should these measurements exist, which tools, and what should they be
allowed to do to a build?

## Decision Drivers

* A number nobody trusts is worse than no number: measurements must be
  reproducible and honestly explained.
* Adding a tool must not change what ships. Test tooling belongs in the
  development environment, not the runtime one.
* The first result will be a baseline, not a target. A threshold chosen before
  anyone understands the baseline will either be ignored or disabled.

## Considered Options

* **Coverage only** — cheap, well understood, but blind to assertion quality.
* **Mutation testing only** — the sharper signal, but slower and, on its own,
  says nothing about untested surface area.
* **Coverage and mutation testing together** — the two answer
  different questions and are more useful read side by side.
* **No measurement** — rely on review.

## Decision Outcome

Chosen option: **coverage and mutation testing together, for both layers**.

* **App coverage:** `@vitest/coverage-v8`, chosen over `@vitest/coverage-istanbul`
  for speed on a Vite project. The include list is explicit, because the
  include list is the denominator: without it, files no test imports are absent
  rather than uncovered, and the percentage describes only what was already
  tested.
* **App mutation:** StrykerJS with its vitest runner.

Both are **report-only at first**: they publish a number and never fail a build.
A threshold is added only once the baseline is understood and agreed.