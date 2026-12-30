# Cache model calculations by exact Julian date

## Context and Problem Statement

The precession-nutation matrix, obliquity and sidereal-time model calls dominate full-model
cost (~1 ms each for IAU 2000A/2006A nutation series). In one benchmark run there are 992
`getPrecessionNutation` calls and 620 `getSiderealTime` calls, but only 64 unique matrix
cache keys and 32 unique sidereal keys. The 33 UTC RTS dates (Feb 28–Apr 1 2027) repeat
across bodies and adjacent day windows; the Moon illuminated-fraction calls use 31 distinct
TT dates (`Date`→TT adds 69.184 s, so their keys differ from the UTC keys). That is about
15.5× fewer matrix computations and 19× fewer sidereal computations.

## Decision Drivers

* Remove repeated identical nutation-series work without changing results.
* Keep caching optional; preserve no-cache default behavior and avoid unbounded memory.
* Keep cache keys safe if a cache is shared across model types.
* Avoid returning mutable cached matrices to callers.

## Decision Outcome

Chosen option: **optional exact-date memoization behind an `AstronomicalModelCache`
interface:**

* `AstronomicalModelCache.get<T>(key, compute)` returns a value or computes it.
* `ExactDateModelCache` — bounded 512-entry FIFO cache keyed by model name, field and exact
  `(jd, offset)` Julian date (pair for sidereal time). Matrices are copied on return.
* `PassThroughModelCache` — no lookup/caching; the default for `AstronomicalModelFactory.iau*`,
  preserving existing behavior. Callers opt in with
  `AstronomicalModelFactory.iau2006a(deflectingBodies, new ExactDateModelCache())`.
* Only exact dates are cached; rounding to minutes would change values (nutation changes up
  to ~0.23 mas/min, ~14 mas/hour), so no tolerance cache.

### Consequences

* Good: full-matrix Node benchmark 120 runs drops 109.9 s → 31.8 s; full models
  1450/1469 ms → 245/246 ms per run (~6×), fast models 205/227 → 146/151 ms (~1.4–1.5×).
  Peak RSS drops ~160 MB → ~75 MB. All 24 config checksums remain identical.
* Good: results are bit-identical to the pass-through implementation; cache can be shared
  safely across models because keys include the model name.
* Bad: cache state lives for the model instance; default behavior requires opt-in to get
  the speedup.
* Validation: [benchmark](../benchmarks/2026-12-29-astronomy-performance.md); tests pass;
  cache vs pass-through output checks equal.
