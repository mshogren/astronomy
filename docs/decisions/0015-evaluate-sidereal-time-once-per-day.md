# Evaluate sidereal time once per day and interpolate it linearly

## Context and Problem Statement

Rise, transit and set require Greenwich apparent sidereal time (GAST) at each candidate time
during the day. Calling SOFA's `jauGst06a` at every refinement iteration is simple but repeats
an expensive nutation calculation for every candidate pass. The old implementation called
`jauGst00b` at each candidate time; the current implementation evaluates `jauGst06a` twice,
at the supplied epoch and one day later, and uses a constant rate for the rest of the day.

Is a single day's sidereal time plus a linear rate accurate enough, and what rate is used?

## Decision Drivers

- Avoid repeating SOFA precession-nutation work inside the interpolation loop.
- Keep the sidereal time consistent with the same epoch used for the body positions (see
  ADR-0011 on ΔT).
- Over one day the Earth's rotation rate and the equation of the equinoxes vary only slightly;
  the method's accuracy is far coarser than that variation.
- Use the same IAU 2006/2000A family as the apparent-place rotation.

## Considered Options

- **Evaluate `jauGst06a` at every candidate time** (most exact, repeated cost).
- **Evaluate at 0h and 0h + 1 day; use `ω = 2π + anp(θ1 − θ0)` and `θ0 + ω·m`** (current).
- **Use Meeus's constant `1.00273790935` turns per day** without a second SOFA call.

## Decision Outcome

Chosen option: **one pair of `jauGst06a` evaluations and a linear rate `ω` over the day**:

`theta0 = jauGst06a(jd)`, `thetaNext = jauGst06a(jd + 1)`,
`omega = 2π + jauAnp(thetaNext − theta0)`, then `θ(m) = theta0 + omega·m`.

This reuses the same passed epoch as the positions (no ΔT; ADR-0011), avoids a per-iteration
SOFA call, and captures the actual sidereal rotation over the day rather than a hard-coded
constant. The error from neglecting the slow variation of GAST's rate (Earth rotation and
equation of the equinoxes over one day) is far below the seconds-level accuracy of the
rise/transit/set method. The second evaluation also anchors the rate to the date and time
scale passed by the caller.

### Consequences

* Good, because refinement cost is only arithmetic and interpolation.
* Good, because the sidereal model is the IAU 2006/2000A implementation already used for
  apparent positions, and the rate is measured for the actual day rather than assumed.
* Bad, because the linear approximation can differ from exact GAST at intermediate times by a
  tiny amount (sub-millisecond timing effect); this is not material for event display.
* If sub-millisecond event timing were ever required, the loop could call `jauGst06a` at each
  candidate instead; the interface would not change.

## Validation

* The Meeus Venus/Boston test matches the published rise, transit and set to ~0.2 s.
* The second `jauGst06a` call is the only extra sidereal evaluation; its rate is
  `ω = 2π + anp(θ1 − θ0)`, matching one sidereal turn plus the nutation/rotation difference
  over the day.
