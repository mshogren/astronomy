# Use NOVAS for apparent positions

## Context and Problem Statement

`Astronomy.getApparentPlace` currently applies light-time correction and stellar aberration. The library still needs an explicit reference model for a complete apparent position, including gravitational light deflection, so its behavior and test expectations remain clear.

A comparison session evaluated geocentric Venus vectors against [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) using DE441 and ICRF at JD 2448976.5 TDB. It compared geometric (`NONE`), light-time (`LT`), and apparent (`LT+S`) corrections across the JavaScript library, SuperNOVAS, and CSPICE. Which algorithm should define apparent positions in this library?

## Decision Drivers

* Use a well-defined, documented apparent-place model.
* Keep geometric, astrometric, and apparent corrections distinct.
* Make comparisons reproducible by matching correction conventions and time representation.
* Keep test expectations independent of implementation details where possible.

## Considered Options

* NOVAS apparent-place algorithm, as described in the [NOVAS C 3.1 Guide](https://aa.usno.navy.mil/downloads/novas/NOVAS_C3.1_Guide.pdf) and evaluated through SuperNOVAS.
* CSPICE apparent-position corrections.
* Keep the current light-time-plus-aberration implementation without selecting a complete apparent-place model.

## Decision Outcome

Chosen option: **Use the NOVAS algorithm as the reference model for apparent positions.**

`getApparentPlace` should follow the NOVAS apparent-place method, treating light-time, stellar aberration, and gravitational light deflection as distinct corrections. This affects apparent positions only; geometric and astrometric methods remain separate, and apparent-velocity semantics are out of scope. The decision selects the algorithm, not a specific binding or runtime C-library dependency; implementation strategy remains open.

The JavaScript implementation now applies light-time, stellar aberration and gravitational light deflection by the Sun, Jupiter and Saturn (applied in light-arrival order, as in NOVAS `grav_planets()`), and the apparent-position tests compare against correction-matched SuperNOVAS references with a stated tolerance.

### Consequences

* Good, because the library has a clear algorithmic reference for apparent positions.
* Good, because correction terms can be tested independently and compared with compatible external references.
* Bad, because a complete NOVAS-style apparent position will not necessarily equal a Horizons `LT+S` vector: that vector correction set does not include gravitational deflection (Horizons's apparent-coordinate tables do, for the Sun only).
* Apparent-position tests need correction-matched reference values: SuperNOVAS for the full model (deflection by the Sun, Jupiter and Saturn) and Horizons `LT+S` for the no-deflection comparison.
* Time representation must preserve split-day precision; using a full Julian Date in one part produced a measurable offset in the comparison session.

## Validation

* Extend the existing geocentric Venus case at JD 2448976.5 TDB to test the NOVAS corrections against an independent reference, with the correction set stated explicitly.
* Keep geometric (`NONE`), astrometric (`LT`), apparent (`LT+S`), and gravitational-deflection checks separate so a Horizons `LT+S` value is not mistaken for a full NOVAS apparent position.
* Use a split TDB representation for high-precision frame calculations.
* Compare position vectors for this decision; define velocity-correction expectations separately.
* Treat the `js/astronomy` versus `js/ephemerides` comparison as non-independent because the astronomy package depends on ephemerides.

## Pros and Cons of the Options

### NOVAS apparent-place algorithm

* Good, because it provides a documented model with explicit apparent-place corrections.
* Good, because in the tested case the JavaScript and SuperNOVAS apparent positions agreed to within about 0.1 mm (a few ulp of the 1.36e8 km geocentric distance).
* Bad, because the complete model includes deflection by Jupiter and Saturn, which Horizons `LT+S` vectors do not.

### CSPICE apparent-position corrections

* Good, because CSPICE provides a mature and widely used ephemeris toolkit.
* Bad, because its apparent-position conventions differ from NOVAS in two ways: its light-time correction is a single iteration (antedating the position once, not iterating to convergence), and its stellar aberration is the first-order (Newtonian) formula, omitting the relativistic β² term that NOVAS includes. In the tested `LT+S` case it differed from the converged NOVAS/Horizons result by about 1.9 km (about 1.8 km from light-time and 0.35 km from aberration), so expected values and correction semantics would need separate documentation and validation.

### Keep the current implementation without selecting a complete model

* Good, because it avoids additional implementation work immediately.
* Bad, because the meaning of “apparent position” remains incomplete and the library has no decision about gravitational deflection.

## More Information

The current method and baseline test are [`js/astronomy/src/astronomy.ts`](../../js/astronomy/src/astronomy.ts) and [`js/astronomy/src/astronomy.test.ts`](../../js/astronomy/src/astronomy.test.ts).

In the comparison session:

* Geometric (`NONE`) vectors agreed with Horizons to about 6e-8 km; CSPICE's geometric vector, computed from a different ephemeris kernel (de440s rather than DE441), differed by about 5 mm.
* At light-time (`LT`), the JavaScript and Horizons vectors agreed to about 4e-8 km. CSPICE differed by about 1.776 km because it applies light-time as a single iteration; iterating to convergence (three passes) reproduces Horizons to about 3e-8 km.
* A full-JD SuperNOVAS frame setup initially differed by about 0.372 m; split TDB time reduced the discrepancy to tens of micrometers. Antedating the light-time epoch in a single double Julian date, rather than with SuperNOVAS's split-day light-time iteration, left an error of about 1.4 mm; with the split-day iteration the astrometric positions agree to about 3e-8 km (2 ulp).
* For `LT+S`, the JavaScript and SuperNOVAS positions agreed within a few micrometres (about 2 ulp) and were each about 2.5 cm from Horizons. CSPICE differed by about 1.905 km: about 1.78 km from its single-pass light-time and about 0.35 km (0.53 mas) from its Newtonian, first-order stellar aberration formula (0.5 mas), which omits the relativistic β² term that NOVAS uses. These are results for one test case, not a general accuracy ranking.
* Horizons offers two products: `VEC_CORR=LT+S` vectors (light-time and stellar aberration only) and apparent-coordinate tables, which include light-time, deflection (currently by the Sun only) and stellar aberration, with `APPARENT=AIRLESS|REFRACTED` selecting refraction. Comparisons must state which product they use.
* In that case (geocentric distance 0.911 AU, 1.36e8 km), enabling solar gravitational deflection shifted the position by about 1.652 km (about 2.5 mas); Jupiter and Saturn contributed about 2.9 cm more. Horizons `LT+S` vectors exclude gravitational deflection, so that difference is expected when comparing different correction sets.
