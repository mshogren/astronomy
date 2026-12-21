# Omit gravitational deflection from rise/transit/set apparent positions

## Context and Problem Statement

ADR-0009 selects the NOVAS apparent-place model for `getApparentPlace`, including
gravitational light deflection by the Sun, Jupiter and Saturn. `getRiseTransitSet` calls
`getApparentPlace` three times per invocation (for the previous, current and next day), so it
pays for three sets of deflector ephemerides and deflection vector operations for every
rise/transit/set query.

For the Venus comparison case in ADR-0009, the geocentric distance is 0.911 AU
(1.36e8 km), and the Sun's deflection shifted the apparent position by about 1.652 km, about
2.5 milliarcseconds. The additional Jupiter and Saturn contributions were a few centimetres.
A 2.5 mas angular shift changes a rise/set time by far less than a millisecond (Earth rotates
15 arcseconds per second). Deflection is therefore irrelevant to second-resolution event times.

## Decision Drivers

- Rise, transit and set accuracy is on the order of seconds; sub-arcsecond position differences
  from deflection are immaterial.
- Three calls to `getApparentPlace` per query make deflection cost non-trivial for a UI that
  computes times for several bodies.
- Keep ADR-0009's full apparent-place model for `getApparentPlace` itself; this decision is
  only about the internal positions used by `getRiseTransitSet`.

## Considered Options

- **Include full gravitational deflection** via `getApparentPlace` (current behaviour).
- **Use a reduced apparent position for rise/transit/set** that keeps light-time, aberration
  and precession-nutation but omits gravitational deflection.
- **Make deflection configurable for rise/transit/set**, defaulting to omitted.

## Decision Outcome

Chosen option (proposed for review; implementation to follow): **omit gravitational deflection
for the positions used by `getRiseTransitSet`, while leaving `getApparentPlace` and its
ADR-0009 semantics unchanged.**

This removes the deflector lookups from the hot path and changes the result by at most a few
milliarcseconds of position, which is orders of magnitude below the method's accuracy. The
decision should be implemented as an internal helper or option rather than by weakening
`getApparentPlace`'s public contract.

### Consequences

* Good, because each rise/transit/set query avoids gravitational-deflection calculations at
  three epochs.
* Good, because the change to result values is negligible for rise/set timing and remains
  testable against the same Meeus example.
* Bad, because there are now two apparent-position variants in the codebase; their difference
  and intended use must be documented in code and tests.
* If a future use needs full deflection, the option should be explicit rather than relying on
  `getRiseTransitSet`.

## Validation

* Existing `getApparentPlace` tests continue to enforce full ADR-0009 deflection.
* `getRiseTransitSet` tests (Meeus Venus example, circumpolar cases) should pass with the
  omitted-deflection path; the observed difference should be below the stated 5e-5-day test
  tolerance (expected sub-millisecond effect).
