# AGENTS.md

Notes for agents working in this repo; only what the code, JSDoc, ADRs and commit log do
not tell you. Keep this short and delete anything that stops being true.

## Working environment and CI

- **Browser tests need Chrome.** `npm -w js/<pkg> run test:browser` drives headless Chrome
  via webdriverio, and the husky precommit hook runs it (`test:precommit`). CI has Chrome;
  the agent container usually does not, so commits there use `--no-verify`. Whenever you
  bypass the hook, run the checks yourself: `prettier --write` on changed files, `eslint`,
  `tsc -p tsconfig.json --noEmit`, `npm -w js/<pkg> run test -- --run`, and
  `npm -w js/<pkg> run test:coverage`.
- **Codecov gate.** `codecov.yml`: project status `target: auto, threshold: 0%` per flag
  (astronomy, ephemerides), patch status 80%. A drop in lines coverage fails the PR — run
  coverage before pushing rather than after.
- **Path-filtered workflows.** `astronomy.yaml` and `ephemerides.yaml` run only for
  `js/<pkg>/**`, `package.json`, `package-lock.json` and the workflow file. A docs-only or
  root-`scripts/` PR runs no workflow, so its required Codecov contexts stay pending until a
  maintainer bypasses the ruleset.
- **Build ephemerides before astronomy.** Astronomy's `tsc` reads
  `@tsastronomy/ephemerides` through its `dist` types; run
  `npm -w js/ephemerides run build` after pulling ephemerides changes.
- **Docs are generated.** lint-staged runs `build:precommit` (`typedoc` with
  `gitRevision: 'main'`, then `prettier --write docs`, then `git add docs`) on commits
  touching `src/**/*.ts`. Don't hand-edit `js/<pkg>/docs`.
- **Publishing is npm trusted publishing (OIDC).** A failure after the tag looks like a
  56 ms `E404` with no "Signed provenance statement" line; a workflow re-run publishes
  nothing (gated on `new_release_published`) — land a new `fix`/`feat` commit.

## Failure signatures

- `TSOFA.DAYSEC` (and other TSOFA constants) read as `undefined` until a lazy
  `*_$LI$()` accessor (`TSOFA.DAYSEC_$LI$()`) has run. Always call the accessor.
- `TSOFA.jauIr()` returns the zero matrix in `@tsastro/tsofa` 18.1.0; use an explicit
  identity literal in tests.
- ESLint `@typescript-eslint/member-ordering` is alphabetical within each member kind and
  applies to type literals as well; documented functions need `@param`/`@returns`.
- Prettier formats Markdown: it rewrites typedoc's `***` thematic break as `---` and
  collapses double spaces. Generated docs committed through the hook look different from
  raw `typedoc` output; don't "fix" that by hand.
- Horizons/SPICE/SuperNOVAS correction sets differ (light-time convergence, deflection
  bodies, aberration form); state which product a reference number came from. Details in
  `docs/decisions/0009-*.md`.

## Pointers

- Design rules and tolerances: `docs/decisions/` (MADR, indexed between
  `<!-- adrlog -->` markers; next free number in `docs/decisions/`).
- Reference-value generators: `js/astronomy/scripts/supernovas_positions.py`,
  `supernovas_rise_set.py`, `supernovas_equatorial_positions.py`,
  `supernovas_check.py` (need a DE `.bsp` and `libsupernovas1` + `libsolsys-calceph1`).
- Ephemeris head constants (`RE`, `GM*`, `EMRAT`, `AU`, `CLIGHT`…) are parsed into
  `series.header.constants` and exposed on `Ephemerides`; use those instead of literals.
- Tests use the bundled DE441 test ephemeris in `content/detest`; never rely on the
  network.
