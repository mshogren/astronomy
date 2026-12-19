# Use a fixed standard altitude for the Moon in rise/transit/set

## Context and Problem Statement

Rise and set are defined by the body's upper limb crossing the horizon, including standard
refraction. Meeus chapter 15 uses a standard altitude `h0` for the centre of the body: −0.8333°
for the Sun and −0.5667° for stars and planets. For the Moon the horizon is lowered by the
parallax and raised by the Moon's semidiameter; Meeus gives

`h0 = 0.7275·π − 0.5667°`

where `π` is the Moon's horizontal parallax on the day. Because the lunar distance varies,
`h0` is not constant: at apogee (about 405,500 km) it is about +0.088°, at perigee (about
363,300 km) about +0.165°. The mean is about +0.125°.

The current `getRiseTransitSet` uses a fixed default of +0.125° for the Moon, −0.8333° for the
Sun and −0.5667° for other bodies, with an optional `standardAltitude` argument to override it.
The earlier implementation computed the lunar value from the distance of the middle-day
position (`-0.5667 + 0.7275·asin(R_earth / Δ)`).

Should the Moon's standard altitude be distance-dependent in the default path?

## Decision Drivers

- Correctness of the physical definition of lunar rise/set.
- Cost and API simplicity: the distance is already computed for the three interpolation
  positions, so deriving `h0` is inexpensive.
- The timing difference is tens of seconds at most; the method is intended for event display,
  not lunar occultation predictions.
- Callers with a specialised definition (upper limb, refraction, centre of disc) need an
  explicit override.

## Considered Options

- **Fixed default +0.125°** for the Moon (current).
- **Distance-dependent default** from the middle-day position's parallax/range, as in the old
  implementation and Meeus's formula.
- **Require the caller to always supply `standardAltitude`** for the Moon.

## Decision Outcome

Chosen option: **fixed default +0.125° for the Moon, with `standardAltitude` as an optional
override**.

The fixed value is the mean of the range and keeps the default independent of how the caller
obtains the Moon's position. The maximum error relative to the distance-dependent value is
about ±0.04° of altitude. At a typical mid-latitude horizon-crossing rate of roughly
10–15°/hour, that is on the order of 10–30 s of time at extreme lunar distances, and much less
near mean distance.

### Consequences

* Good, because the default is simple and deterministic; the same call produces the same
  altitude definition for every body type.
* Bad, because polar or extreme perigee/apogee lunar rise/set times can differ from the
  parallax-aware value by tens of seconds; a caller who needs that can pass `standardAltitude`
  explicitly.
* If the old behaviour is required, changing `defaultStandardAltitude` to compute the lunar
  case from the middle-day distance is a contained change.

## Validation

* Default `standardAltitude` values are documented and tested indirectly through the Sun
  circumpolar/no-rise tests and the Venus Meeus example; a dedicated lunar test against the
  distance-dependent formula would be the follow-up if the default is changed.
