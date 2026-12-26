# Parallelize independent apparent-place calls in rise/transit/set and phase calculations

## Context and Problem Statement

`getRiseTransitSet` evaluates `getApparentPlace` for three consecutive days (previous, current
and next) to interpolate the apparent right ascension and declination. The Moon phase and
illumination calculations also call `getApparentPlace` several times per step: each
Sun-minus-body longitude difference needs the apparent place of both the Sun and the body, and
the root-finding step in `getDateOfPhase` evaluates that difference at three dates around the
estimate. Each call is independent (no shared mutable state) and includes light-time
iteration, deflector ephemerides, aberration and the precession-nutation rotation.

They are currently awaited one at a time. Parallelizing them with `Promise.all` is a possible
optimization if profiling shows that latency matters (for example, overlapping the ephemeris
file requests on a first call in the browser). The arithmetic itself is synchronous JavaScript
on one thread, so parallelism does not reduce CPU time, only waits for asynchronous I/O.

## Decision Drivers

- Keep the code simple to follow and deterministic while the public API is still small.
- Interactive use (for example a UI showing rise/set and Moon phases for several bodies) could
  benefit from overlapping first-load ephemeris fetches.
- Every call must remain individually testable and produce identical results regardless of
  scheduling.
- The root-finding code should stay readable; fewer moving parts is better unless there is a
  measured gain.

## Considered Options

- **Sequential `await` calls (current).** Simple, lowest memory, predictable ordering.
- **`Promise.all` for the independent calls in these paths**: the three dates in
  `getRiseTransitSet`; the Sun and body places for a longitude difference; the three
  bracketing dates in `getDateOfPhase` (and the Sun/body pair in `getIlluminatedFraction`).
- **Larger refactor**: preloading ephemeris files, caching daily Sun places across a query, or
  moving calculation to workers. More complex and outside the scope of a cosmetic change.

## Decision Outcome

Chosen option (proposed for review; implementation to follow only if measuring a benefit):
**use `Promise.all` to issue the independent `getApparentPlace` calls concurrently in
`getRiseTransitSet` and the Moon phase and illumination helpers, while keeping the public API
and numerical results unchanged.**

Until a benchmark (especially in the browser with uncached ephemeris data) shows an
improvement, the sequential awaits remain the default. Any implementation must issue the same
calls with the same arguments, propagate the first rejection, and add no caches that could
diverge between calls.

### Consequences

* Good, if adopted: first-load ephemeris fetches for the three days or for Sun and body can
  overlap, reducing wall-clock latency in interactive use.
* Good, because results are identical: the calls are pure and independent.
* Bad, because the code becomes slightly harder to read and to step through while debugging.
* Bad, because it adds no CPU parallelism in Node; it can even increase peak memory if many
  places are materialized at once.
* The existing tests (Meeus Venus example, Moon parallax/Delta-T, phase/illumination examples)
  should pass unchanged, confirming the scheduling does not affect the numbers.

## Validation

* Benchmark `getRiseTransitSet` and `getDateOfPhase` with sequential and `Promise.all` versions
  on cached and uncached ephemerides in Node and in the browser test.
* Re-run the existing astronomy tests; every expected value must match within the current
  tolerances.
