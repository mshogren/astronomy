# Use two fixed refinement passes in rise/transit/set

## Context and Problem Statement

After estimating the rise, transit and set times (Meeus's `m0`, `m1`, `m2`), the method refines
them by interpolating the body's right ascension and declination at the current estimates,
computing the hour angle and altitude, and adding a correction to each time. Because the
interpolated coordinates change slightly with the corrected time, the correction can be
repeated.

The current implementation performs exactly two refinement passes after the initial estimates.
The earlier implementation iterated each of transit, rise and set until the correction was
smaller than `1e-5` days (about 0.86 s), calling a sidereal-time routine at every iteration.

Should the number of passes be fixed or governed by a convergence tolerance?

## Decision Drivers

- Predictable work per call: each pass is only arithmetic on already-computed positions
  (interpolating RA/Dec and evaluating a sidereal time expression); no new ephemeris calls are
  made inside the pass.
- Accuracy of the event times relative to Meeus's worked example and the underlying method.
- Avoiding an unbounded or data-dependent loop in a frequently called library method.
- Matching the published method, which is itself an approximation and not an iterative
  precision model.

## Considered Options

- **Two fixed passes** (current).
- **One pass** — cheapest, but leaves a larger residual in the estimated times.
- **Convergence loop** with a tolerance (for example `1e-5` days, as before), optionally capped
  with a maximum iteration count.

## Decision Outcome

Chosen option: **two fixed refinement passes**, with no convergence test.

The two passes are sufficient for the method's accuracy: on Meeus's Venus-in-Boston example
the computed rise, transit and set are within about 0.2 s of the published values (test
assertions at 5e-5 day). The cost per pass is tiny and does not involve new ephemeris
evaluations, so a fixed two-pass loop is simpler and has deterministic runtime. A convergence
loop would stop at an arbitrary tolerance and adds little for normal solar-system bodies.

### Consequences

* Good, because runtime is bounded and predictable and the implementation follows the
  textbook structure.
* Good, because no tolerance parameter has to be chosen or exposed.
* Bad, because an unusual case with a large change in RA/Dec over the day could benefit from
  another pass; the error remains at the method's own accuracy level.
* Revisit if a reference comparison shows a systematic residual beyond the stated tolerance;
  the loop can then be extended with a small fixed cap.

## Validation

* `getRiseTransitSet` tests assert the Meeus example to `toBeCloseTo(..., 4)` (5e-5 day,
  about 4.3 s; actual agreement about 0.2 s) and exercise circumpolar/no-rise paths without
  looping.
