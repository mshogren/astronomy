# Circumpolar handling and day normalisation in rise/transit/set

## Context and Problem Statement

Two boundary issues arise after Meeus's initial estimates `m0`, `m1`, `m2` are computed:

1. **Circumpolar or never-rising bodies.** The hour angle `H0` is obtained from
   `cos H0 = (sin h0 − sin φ sin δ) / (cos φ cos δ)`. If the right-hand side is outside
   [−1, 1], the body does not cross the standard altitude that day. The old implementation let
   `Math.acos` produce `NaN` and passed it through to the time calculations.
2. **Day boundary.** `m0 = (α − Θ0 − L) / 360°` can be negative when the body has already
   transited before 0h UT (as in Meeus's Venus example, where raw `m0 = −0.180354`). The old
   implementation left `m` unnormalised, so rise/transit could be returned a day before the
   set in the same result.

The current implementation checks `|cos H0| ≤ 1` and returns `rise: null, set: null` when the
body does not cross the horizon, while always returning the transit. It also wraps the initial
estimates into [0, 1) of the day via `normalizeDay` (`jauAnp(fraction·2π) / 2π`). The final
corrected values are not re-normalised.

## Decision Drivers

- A result must describe one coherent day, not a mixture of adjacent days.
- Callers need an unambiguous signal for "no rise/set today" (for example, a UI should not
  display NaN dates).
- Transit is always meaningful even when the body never rises.
- Wrapping must not hide a geometry problem or change the tested Meeus values.

## Considered Options

- **NaN propagation / no normalisation** (old).
- **Null rise/set plus normalisation of initial estimates into [0, 1)** (current).
- **Null rise/set plus normalisation of the final times** (re-wrap after refinement).
- **Return times relative to the start epoch without wrapping** and document that they may fall
  on adjacent dates.

## Decision Outcome

Chosen option: **null rise/set when `|cos H0| > 1`, transit always returned, and initial `m0`,
`m1`, `m2` normalised into [0, 1) of the UT day.** This matches the Meeus Venus/Boston test:
raw values are `m0 = −0.180354`, `m1 = −0.481838`, `m2 = +0.121130`; normalised they become
`0.819646`, `0.518162`, `0.121130`, giving rise 2447241.017656, transit 2447241.319794 and set
2447240.621293. Without normalisation the rise becomes 2447240.018635 and the transit likewise
moves to the previous day, and the test fails.

The final corrected times are left as produced by the two refinement passes; near a day
boundary they can therefore fall just outside [0, 1). Re-wrapping them could hide a genuine
one-day offset or move a set to the following day; callers who need strict local-date grouping
should use the returned `JulianDate` values themselves.

### Consequences

* Good, because all three events belong to the same day starting at the supplied Julian date,
  and circumpolar bodies produce an explicit null rather than NaN.
* Good, because the Meeus regression test exercises the normalisation and passes unchanged.
* Bad, because the normalisation rule is a semantic choice (UT day starting at 0h) that may
  not match a caller's local calendar day; an event within a second of midnight can land just
  outside the nominal interval.
* If local-day grouping is needed, it should be built on top of the returned times rather than
  by changing `normalizeDay`.

## Validation

* The Venus Meeus test verifies the normalised rise, transit and set values.
* The Sun circumpolar and never-rising tests verify that rise/set are `null` and transit is
  still a valid `JulianDate`.
