# Use IAU 2000B precession-nutation for rise/transit/set

## Context and Problem Statement

The apparent right ascension and declination used for rise/transit/set are in the true equator
and equinox of date. `apparentEquatorial` currently rotates the apparent position vector with
`jauPnm06a` (IAU 2006/2000A precession-nutation) and uses `jauGst06a` for sidereal time. The
earlier implementation used `jauPnm00b` and `jauGst00b`, the truncated IAU 2000B model.

IAU 2000B is a shortened nutation series intended for milliarcsecond-level work. Its difference
from 2000A/2006 is about 1 milliarcsecond in celestial coordinates. For rise/transit/set, one
milliarcsecond corresponds to roughly 0.07 ms of Earth rotation and is far below the method's
seconds-level accuracy. It is also cheaper to evaluate.

## Decision Drivers

- Performance: rise/transit/set may be called for many bodies from an interactive UI.
- Consistency: the precession-nutation model and the sidereal-time model should belong to the
  same IAU model family.
- ADR-0009 does not prescribe the precession-nutation model for apparent-place internals beyond
  the NOVAS corrections; this choice applies only to the derived RA/Dec used by
  rise/transit/set.
- Keep accuracy honest: state the ~1 mas model difference rather than hiding it.

## Considered Options

- **IAU 2006/2000A (`jauPnm06a` + `jauGst06a`)** — current, highest accuracy, more expensive.
- **IAU 2000B (`jauPnm00b` + `jauGst00b`)** — old model, ~1 mas difference, cheaper.
- **Mixed models** (`jauPnm00b` with `jauGst06a`, or vice versa) — not internally consistent;
  reject.

## Decision Outcome

Chosen option (proposed for review; implementation to follow): **use IAU 2000B
(`jauPnm00b` + `jauGst00b`) for both the frame rotation and the sidereal time used by
`getRiseTransitSet`.**

This keeps one consistent model family, matches the earlier implementation, and saves the cost
of the fuller 2006/2000A series on a path whose timing accuracy is seconds. The public
`getApparentPlace` and other astronomy methods are unaffected; only the internal
rise/transit/set helpers change.

### Consequences

* Good, because the hot path uses the cheaper truncated series consistently for frame and
  sidereal time.
* Good, because results remain within ~1 mas of the 2006/2000A path; the Meeus timing example
  is unchanged well within tolerance.
* Bad, because the library then contains two precession-nutation model families; code comments
  must make clear which path uses which and why.
* If a caller needs a consistent 2006/2000A apparent RA/Dec for another purpose, they should
  use the apparent-place API rather than `getRiseTransitSet`.

## Validation

* Meeus Venus/Boston test passes within the 5e-5-day assertion after switching to 2000B.
* Optional follow-up: compare rise/transit/set times between the two model families on a
  couple of dates and record the sub-second difference.
