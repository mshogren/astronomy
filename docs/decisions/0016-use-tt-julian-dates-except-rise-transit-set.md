# Use TT/TDB Julian dates except in rise/transit/set

## Context and Problem Statement

The library has two kinds of time input and output: JavaScript `Date` objects and
`JulianDate` values. `getApparentPlace` and the astrometric/ephemeris methods expect a
`JulianDate` in Terrestrial Time (TT/TDB). `getRiseTransitSet`, however, follows Meeus,
*Astronomical Algorithms* chapter 15: it uses one Julian date as the UT day for Earth's
rotation (sidereal time) and as the nominal 0h epochs of the daily positions, and applies
ΔT only inside its interpolation (`n = m + ΔT / 86400`). Its results are therefore in the
same UT/UTC scale as its input. The Moon-phase and illuminated-fraction methods call
`getApparentPlace` directly and work in TT/TDB, with UTC `Date` overloads that convert at
the API boundary.

Without a stated rule, a caller cannot tell whether a `JulianDate` from a method is TT/TDB
or UT/UTC. The difference is about 69 s in 2026 (ΔT), enough to matter for rise, transit,
set, and phase times. SuperNOVAS, our reference, makes a similar distinction: its position
functions take an explicit time-scale timespec (our scripts pass TDB and convert to TT),
while `novas_rises_above`, `novas_sets_below` and `novas_transit_time` return UTC-based
Julian dates by contract.

## Decision Drivers

- Keep the `getApparentPlace` convention of TT/TDB Julian dates unchanged.
- JavaScript `Date` objects are always absolute UTC/UT instants.
- Make the library's time-scale convention predictable and documented rather than implicit.
- Preserve the existing `getRiseTransitSet` behaviour and Meeus/SuperNOVAS comparisons.
- Avoid adding a second epoch parameter to the public API.

## Considered Options

- **Make every Julian date TT/TDB**, including `getRiseTransitSet`. This is conceptually
  clean, but changes the public meaning and results of `getRiseTransitSet` (by ΔT), and
  requires updating its tests and ADR-0011.
- **Make every Julian date UTC/UT**, including `getApparentPlace` and the Moon-phase
  methods. This changes the apparent-place convention and pushes TT conversion onto callers.
- **TT/TDB by default, with `getRiseTransitSet` as a documented UTC/UT exception.** This
  matches existing implementations and Meeus's method, and makes the rule explicit.
- **Two epochs in every API** (separate UT and TT inputs). Explicit, but adds a second
  time argument to every call and changes the public API.

## Decision Outcome

Chosen option: **TT/TDB Julian dates by default; `getRiseTransitSet` is the documented
UTC/UT exception.**

- **JavaScript `Date` inputs and outputs are always absolute UTC instants** in every method.
  Where an algorithm works in TT/TDB, the Date overload converts UTC→TT on input and
  TT→UTC on output internally; invalid Dates throw or reject `RangeError`.
- **`JulianDate` inputs and outputs are TT/TDB** in `getApparentPlace`,
  `getAstrometricPlace`, `getEphemeris`, `getGeometricPlace`, and the Moon-phase and
  illuminated-fraction methods. Callers with a UTC Julian date convert it with
  `utcJulianDateToTt` first.
- **`getRiseTransitSet` is the exception:** its `JulianDate` overload takes and returns
  UT/UTC Julian dates. The supplied date is used for Earth's rotation (UT) and as the
  nominal daily epochs of the positions (TD); ΔT is applied internally to the position
  interpolation as Meeus does. Its `Date` overload takes and returns UTC `Date` instants.
- `dateToJulianDate` and `julianDateToDate` convert between a UTC `Date` and a UTC Julian
  date; they apply no TT or ΔT adjustment. Use `utcJulianDateToTt` (or the Date overload of a
  TT/TDB method) when a TT/TDB Julian date is needed.
- New methods must state their time scale; `JulianDate` means TT/TDB unless the method
  explicitly documents a UTC/UT exception like `getRiseTransitSet`.

### Consequences

* Good, because `getApparentPlace` keeps its TT/TDB contract and callers of its ODE/rank
  APIs are unaffected.
* Good, because `Date` overloads give one consistent UTC interface for all methods.
* Good, because `getRiseTransitSet` keeps its Meeus/SuperNOVAS-verified UT results without
  a breaking change or a second time argument.
* Bad, because `getRiseTransitSet` is an exception callers must know: its `JulianDate`
  values are not directly interchangeable with TT/TDB `JulianDate` values from the other
  methods.
* Bad, because TT/TDB `JulianDate` methods with `Date` overloads need boundary conversions
  and therefore a small amount of internal UTC↔TT plumbing.

## Validation

* `getRiseTransitSet` tests continue to compare against Meeus (chapter 15) and SuperNOVAS
  UTC-based rise/transit/set Julian dates.
* Moon-phase and illuminated-fraction tests check that the `Date` overloads agree with the
  TT/TDB `JulianDate` overloads converted to UTC, and compare the TT/TDB results against
  Meeus chapter 49 (JDE) and JPL Horizons.
* The JSDoc of `getRiseTransitSet`, `getApparentPlace`, the date helpers, and
  `utcJulianDateToTt` states the scales and the exception.
