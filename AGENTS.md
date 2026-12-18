# AGENTS.md

Repository-specific notes for anyone — human or agent — working on this repo.

## Layout

- npm workspaces: `js/ephemerides` (`@tsastronomy/ephemerides`), `js/astronomy`
  (`@tsastronomy/astronomy`) and `docs`. Node 26, npm.
- `Astronomy` takes a configured `Ephemerides` instance in its constructor;
  `@tsastronomy/ephemerides` is a **peerDependency** (plus devDependency) of astronomy.
  Keep the two packages in step: package versions and the dev dependency are maintained
  by Renovate (version-sync regex manager) — do not hand-edit version fields.
- `js/<pkg>/dist` is build output; `js/<pkg>/docs` is typedoc output committed by
  `build:precommit` — regenerate it, don't hand-edit.
- `content/detest/` holds the small ASCII DE test ephemeris. Tests use
  `new Ephemerides('test', '../../content/')` (browser tests: `http://localhost:8080/`).
  Never rely on the network in tests.

## Build and test

- Build ephemerides before working on astronomy: `npm -w js/ephemerides run build`
  (`tsc && vite build`). Astronomy imports `@tsastronomy/ephemerides` through its `dist`
  types, so a stale/unbuilt ephemerides breaks astronomy's `tsc`.
- Unit tests: `npm -w js/<pkg> run test -- --run`. Astronomy's `test` script excludes
  `browser.test.ts` (that file fetches the HTTP-hosted test data and must run in a browser).
- Browser tests: `npm -w js/<pkg> run test:browser` — `pretest:browser` starts
  `http-server ../../content --cors` and webdriverio drives headless Chrome;
  `posttest:browser` stops the server. CI runs this step; locally it needs Chrome.
- `npm run test:precommit` at the root runs every workspace's precommit script.
- CI: `.github/workflows/astronomy.yaml` and `ephemerides.yaml`, each triggered only by
  its own `js/<pkg>/**`, `package.json`, `package-lock.json` and the workflow file.
  Changes to `docs/` or a repo-root `scripts/` therefore run no CI. Each workflow builds,
  runs tests, builds, then semantic-release runs on pushes to `main`.

## Lint, format and commits

- Husky precommit = lint-staged (prettier on all files, eslint + `tsc --noEmit` on TS)
  followed by `test:precommit`.
- ESLint: `@typescript-eslint/member-ordering` is **alphabetical within each member kind**
  (static fields before instance fields; getters then methods alphabetically; it applies
  to type literals too). JSDoc needs `@param`/`@returns` on every documented function.
- Prettier is enforced on code through ESLint; existing markdown (ADRs) does not pass
  prettier — match the existing `* ` bullet style rather than reformatting.
- Conventional Commits (commitlint). semantic-release runs per package from `main`:
  `fix` → patch, `feat` → minor, `chore`/`docs` → no release. A `chore` commit to a
  package publishes nothing. A commit touching `js/ephemerides/**` releases ephemerides;
  use `feat(astronomy): …` / `feat(ephemerides): …` appropriately.
- Publishing uses npm trusted publishing (OIDC) from GitHub Actions, no npm token.
  If the publish fails after semantic-release has created the tag, a workflow re-run
  publishes nothing (the publish step is gated on `new_release_published`); land a new
  `fix`/`feat` commit instead. Adding a new package needs its trusted publisher on
  npmjs.com.

## Units and API traps

- `Ephemerides.getEphemeris` returns positions in **km** and velocities in **km/day**;
  `Astronomy.getEphemeris` divides velocities by 86400 → km/s. `Ephemerides.au` is km,
  `Ephemerides.clight` is m/s (always, with a default before the series loads), and
  `Ephemerides.getGravitationalParameter(body)` returns GM in **AU³/day²**. Use these
  instead of literal constants, and precompute conversion factors (e.g.
  `Astronomy.deflectionFactor`, `minDeflectDistance`) in the constructor rather than per call.
- `Ephem` numbering is not NOVAS numbering (`Moon = 10`, `Sun = 11`,
  `EarthMoonBarycenter = 13`).
- `Astronomy.getApparentPlace(body, julianDate, deflectingBodies)` applies gravitational
  deflection by `deflectingBodies` (default Sun, Jupiter, Saturn) in light-arrival order
  before aberration; pass `[]` to get the Horizons `LT+S`-comparable no-deflection place.
- TSOFA (`@tsastro/tsofa`): static constants are lazily initialised by `*_$LI$()`
  accessors — reading `TSOFA.DAYSEC` (or any other constant) directly gives `undefined`
  until an accessor has run. Use TSOFA functions and keep literal constants locally.
  TSOFA vectors are plain arrays with no units.
- Light-time date arithmetic: keep `JulianDate`'s split `(jd, offset)`; never compute
  `jd − lt` in a single double (ulp ~40 µs at JD 2.45e6 → ~1.2 m for a body moving at
  ~30 km/s). Compare normalised
  dates, not raw offsets (the 12-hour-TT infinite recursion).
- Floating point (ADR-0010): comparisons state an explicit tolerance or ulp budget;
  `toEqual` only for values exact by construction. `toBeCloseToPlace` lives in
  `js/astronomy/src/placeMatchers.ts` — import it for the `expect.extend` side effect.
  It is excluded from the published declarations in `vite.config.ts` (`dts.exclude`),
  because its `declare module 'vitest'` augmentation would otherwise leak into the bundle;
  keep test-only helpers out of published artifacts.
- Public names are stable: don't rename exported methods or change units without an ADR.

## Decisions and reference data

- ADRs: MADR in `docs/decisions/NNNN-….md`, indexed between the `<!-- adrlog -->`
  markers, numbered in order; the next free number after 0010 is 0011. Copied ADRs from
  another repo must be adapted to this repo's context.
- Reference values come from JPL Horizons (query URLs in test comments; `VEC_CORR` is
  `NONE`, `LT` or `LT+S`) and from SuperNOVAS via
  `js/astronomy/scripts/supernovas_positions.py` (needs a DE441 `.bsp` and the Debian
  `libsupernovas1` + `libsolsys-calceph1` packages).
- Correction conventions differ: Horizons `LT+S` vectors exclude gravitational
  deflection, while Horizons apparent-coordinate tables include it (Sun only); Horizons
  light-time is the converged iteration whereas SPICE's `LT` is a single pass (~1.8 km
  apart for Venus). SuperNOVAS full-accuracy deflection is Sun + Jupiter + Saturn in
  light-arrival order (`grav_planets`). State which correction set a reference uses and
  never compare mismatched sets.
