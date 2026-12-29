# Parallelize independent apparent-place calls

## Context and Problem Statement

`getRiseTransitSet` evaluates previous/current/next apparent places, and the Moon phase and
illumination paths call apparent places for the Sun and body at the same date, plus ±
bracketing dates in `getDateOfPhase`. Each call is independent (no shared mutable state).
An earlier proposed decision kept sequential awaits until profiling showed a benefit.

## Decision Drivers

* Reduce wall-clock latency on first-load ephemeris I/O, especially in the browser.
* Keep results deterministic and unchanged regardless of scheduling.
* Avoid duplicate work when many calls start together.
* Be honest about JavaScript's single-threaded CPU limits.

## Considered Options

* **Sequential awaits** — simple, no concurrency hazards.
* **`Promise.all` for independent calls** — overlaps async ephemeris reads/fetches only.
* **Larger refactor** (workers, preloading) — outside scope.

## Decision Outcome

Chosen option: **use `Promise.all` for independent apparent-place/ephemeris calls while
keeping the public API and results unchanged.** Implemented in
`getApparentPlace` (Earth + target + deflector ephemerides), `getAstrometricPlace` and
`getGeometricPlace` (Earth + target), `MoonPhaseSolver.illuminatedFraction` and
`longitudeDifferenceFromSun` (Sun + body), `dateOfPhase` ± residuals, and
`RiseTransitSetSolver.compute` (previous/current/next). Earth is fetched once and its promise
reused through the light-time recursion and from `getApparentPlace`.

Parallel first calls exposed two ephemerides hazards, fixed with internal in-flight
dedupe (ADR-0021): concurrent `getSeries()` calls initialized the series multiple times, and
concurrent coefficient fetches for the same interval duplicated HTTP/disk reads.

### Consequences

* Good, because browser median time after the in-flight dedupe is 85–137 ms per run
  (serial browser average ~149 ms) and there is no deflector-count penalty.
* Neutral in Node: single-threaded CPU cannot overlap TSOFA/deflection math; the full
  120-run benchmark is 109.9 s uncached serial vs 109.1 s parallel, and 31.8 s cached serial
  vs 32.1 s parallel (within noise).
* Bad, because a naive parallel implementation can duplicate fetches (observed 215–794 ms in
  the browser before dedupe); the in-flight caches are required.
* Bad, because code is slightly harder to step through; results remain deterministic.
* Validation: 43 unit tests + browser test pass; checksums identical before/after
  parallelization; timings in [benchmark](../benchmarks/2026-12-29-astronomy-performance.md).
