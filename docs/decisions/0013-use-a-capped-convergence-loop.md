# Use a capped convergence loop in rise/transit/set

## Context and Problem Statement

After estimating the rise, transit and set times (Meeus's `m0`, `m1`, `m2`), the method refines
them by interpolating the body's right ascension and declination at the current estimates,
computing the hour angle and altitude, and adding a correction to each time. Because the
interpolated coordinates change slightly with the corrected time, the correction can be
repeated.

The earlier implementation performed exactly two refinement passes after the initial
estimates. The implementation before that iterated until the correction was smaller than
`1e-5` days (about 0.86 s), which also matches the accuracy expected from the method.

The two-pass choice was measured against iteration to convergence. For the Sun and planets
the two values differ by less than a millisecond, because their apparent RA/Dec change only
about 1° per day. For the Moon, whose RA/Dec change about 13 times faster, the difference is
typically 0.1–3 s, but reaches 38.2 s for the Moon's set at Yellowknife on 2005-07-04 and
68.3 s in a 70°N October 2013 sample: in shallow, high-latitude crossings the truncated
fixed-point correction has not finished moving the time. Most Moon cases reach the tolerance
in 4–5 passes (the Sun and planets in 2), and each pass is only arithmetic on positions
already computed — no ephemeris evaluation.

Should the number of passes be fixed or governed by a convergence tolerance?

## Decision Drivers

- Accuracy for the Moon and for shallow horizon crossings, without a systematic residual
  left by a fixed pass count.
- Predictable, bounded work per call: no new ephemeris calls inside the loop.
- Avoiding an unbounded loop in a library method, including in ill-conditioned geometry.

## Considered Options

- **Two fixed passes** (previous decision).
- **One pass** — cheapest, but leaves a larger residual in the estimated times.
- **Convergence loop** with a tolerance and a maximum number of passes, optionally set by
  the caller.

## Decision Outcome

Chosen option: **a convergence loop with tolerance `1e-5` days and a cap of 10 passes by
default**, with an optional `maxIterations` parameter on `getRiseTransitSet` (both overloads).

The loop stops when the largest correction of the three events is at most `1e-5` days
(about 0.86 s); successive corrections shrink geometrically, so the residual left at that
point is normally far smaller (about 0.03 s in the Yellowknife case). A caller can pass a
smaller cap for the old behaviour (`maxIterations: 2`) or `0` for the initial Meeus estimates
without refinement. Non-negative integers are accepted; other values throw `RangeError`.

### Consequences

* Good, because the Moon's rise/transit/set times no longer carry a tens-of-seconds residual
  in shallow crossings and the method matches its earlier tolerance-based behaviour.
* Good, because the work stays bounded and deterministic (at most 10 passes of arithmetic,
  default), from a cap that the caller can lower or raise.
* Good, because the default cap also terminates near-grazing geometry where the fixed-point
  correction oscillates instead of converging (the previous two-pass version was also wrong
  in such cases).
* Bad, because the chosen tolerance and cap are parameters of the method rather than its
  published shape; 10 is a practical bound from sampling, not a guarantee for every geometry.

## Validation

* `getRiseTransitSet` tests assert the Meeus Venus example and the SuperNOVAS Moon reference
  to `toBeCloseTo(..., 4)` (5e-5 day, about 4.3 s).
* A Yellowknife 2005-07-04 Moon test asserts the converged set time differs from
  `maxIterations: 2` by more than 30 s, and that invalid `maxIterations` values throw
  `RangeError`.
