# Use a distance-dependent standard altitude for the Moon in rise/transit/set

## Context and Problem Statement

Rise and set are defined by the body's upper limb crossing the horizon, including standard
refraction. Meeus chapter 15 uses a standard altitude `h0` for the centre of the body: −0.8333°
for the Sun and −0.5667° for stars and planets. For the Moon the horizon is lowered by the
parallax and raised by the Moon's semidiameter; Meeus gives

`h0 = 0.7275·π − 0.5667°`

where `π` is the Moon's horizontal parallax on the day. Because the lunar distance varies,
`h0` is not constant: at apogee (about 405,500 km) it is about +0.088°, at perigee (about
363,300 km) about +0.165°. The mean is about +0.125°.

A fixed default of +0.125° for the Moon differed from SuperNOVAS by 7–9 s in the test case.
The apparent place already provides the Moon's distance, so the parallax can be computed
directly.

## Decision Drivers

- Correctness of the physical definition of lunar rise/set.
- The distance is already computed for the interpolation positions, so deriving `h0` is
  inexpensive.
- The method is intended for event display, not lunar occultation predictions.
- Callers with a specialised definition (upper limb, refraction, centre of disc) need an
  explicit override.

## Considered Options

- **Fixed default +0.125°** for the Moon.
- **Distance-dependent default** from the current apparent distance and Meeus's parallax
  formula.
- **Require the caller to always supply `standardAltitude`** for the Moon.

## Decision Outcome

Chosen option: **distance-dependent default for the Moon**, with `standardAltitude` still
available as an optional override.

The default lunar altitude is computed as

`h0 = 0.7275 · asin(R_earth / Δ) − 0.5667°`

using Earth's equatorial radius `R_earth` from `Ephemerides.earthRadius` (the DE header `RE`
constant, 6378.1366 km for DE441; fallback 6378.1366 km before the series loads) and the current
apparent distance `Δ` from `getApparentPlace`. The Sun keeps −0.8333° and other bodies −0.5667°.

### Consequences

* Good, because the physical horizon definition follows the Moon's actual parallax on the day.
* Good, because the change is cheap: the distance comes from the same apparent-place call used
  for RA/Dec.
* Bad, because the altitude now varies with lunar distance, so tests and users cannot assume
  a single +0.125° value for the Moon without an explicit override.
* At extreme perigee/apogee the value still remains within the method's seconds-level accuracy.

## Validation

* The Moon test at 2026-12-17, 53.55 N, 113.47 W uses the day's parallax (distance
  391,320.56 km → π = 0.933906°, h0 = 0.112717°, equivalent topocentric threshold
  −0.82119°) and matches SuperNOVAS rise/transit/set within the 5e-5-day tolerance. Using the
  fixed +0.125° would be ~7–9 s off and fail that test.
