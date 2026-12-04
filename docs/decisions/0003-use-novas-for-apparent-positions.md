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

The current JavaScript implementation already applies light-time and stellar aberration. Adding gravitational deflection and updating the apparent-position tests are follow-up work; this ADR makes no code or test changes.

### Consequences

* Good, because the library has a clear algorithmic reference for apparent positions.
* Good, because correction terms can be tested independently and compared with compatible external references.
* Bad, because a complete NOVAS-style apparent position will not necessarily equal a Horizons `LT+S` result: that Horizons correction set does not include gravitational deflection.
* Follow-up work is needed to implement gravitational deflection and to update tests with correction-matched reference values.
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
* Good, because in the tested case the JavaScript and SuperNOVAS `LT+S` positions agreed within about 0.06 mm.
* Bad, because gravitational deflection is not yet implemented in the JavaScript library and must be added before it represents the complete model.

### CSPICE apparent-position corrections

* Good, because CSPICE provides a mature and widely used ephemeris toolkit.
* Bad, because its apparent-position conventions differed from NOVAS in the tested `LT+S` case, so expected values and correction semantics would need separate documentation and validation.

### Keep the current implementation without selecting a complete model

* Good, because it avoids additional implementation work immediately.
* Bad, because the meaning of “apparent position” remains incomplete and the library has no decision about gravitational deflection.

## More Information

The current method and baseline test are [`js/astronomy/src/astronomy.ts`](../../js/astronomy/src/astronomy.ts) and [`js/astronomy/src/astronomy.test.ts`](../../js/astronomy/src/astronomy.test.ts).

In the comparison session:

* Geometric (`NONE`) and light-time (`LT`) vectors agreed with Horizons within about 0.1 mm; CSPICE matched at displayed precision.
* A full-JD SuperNOVAS frame setup initially differed by about 0.372 m; split TDB time reduced the discrepancy to tens of micrometers.
* For `LT+S`, the JavaScript and SuperNOVAS positions agreed within about 0.06 mm and were each about 2.46 cm from Horizons. CSPICE differed by about 348 m; the session attributed this to different stellar-aberration conventions. These are results for one test case, not a general accuracy ranking.
* In that case, enabling solar gravitational deflection shifted the position by about 1.652 km; Jupiter and Saturn contributed about 2.9 cm more. Horizons `LT+S` excludes gravitational deflection, so that difference is expected when comparing different correction sets.
