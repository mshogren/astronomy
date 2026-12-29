# Make gravitational deflection configurable per astronomical model

## Context and Problem Statement

ADR-0009 selects the NOVAS apparent-place model for `getApparentPlace`, including
gravitational light deflection by the Sun, Jupiter and Saturn. An earlier proposed decision
would omit deflection from the internal apparent positions used by `getRiseTransitSet`,
because the Venus comparison case showed only ~2.5 mas of deflection and the cost of
deflector ephemerides seemed unnecessary for second-resolution event times.

Further checking showed that this is not universally true. Outer planets near solar
conjunction can have much larger deflections: about 1.65″ for Neptune on 2007-02-08
(0.28° from the Sun), 8.3″ for Uranus on 2028-05-31 (0.069°), 11.9″ for Saturn on 2020-01-13,
and 56″ for Jupiter on 2032-01-01 (0.007° from the Sun, behind the disc). For Jupiter that
changed RTS by up to 6.6 s at Edmonton (rise +6.65 s, transit +0.30 s, set −3.86 s) and
~0.2–0.4 s at the equator; realistic non-occulted separations stay under ~0.2 s. Moon-phase
methods are unaffected (the Moon is always foreground, max ~6 µas; the Sun is not
self-deflected). Existing RTS/Moon tests have no measurable sensitivity.

Performance costs of deflection were measured as negligible: in the benchmark, `none`,
`sun` and `all` differ within run noise for full models, and a microbenchmark adds only
~0.01–0.02 ms per `getApparentPlace` call (~1–2% of solver time).

## Decision Drivers

* Keep the default apparent-place contract accurate, including outer planets near the Sun.
* Allow callers who do not need that accuracy to choose cheaper/simpler deflection sets.
* Avoid an all-or-nothing API or weakening `getApparentPlace`'s public contract.
* Keep Moon-phase methods free of unnecessary deflector work if desired.

## Considered Options

* **Always include Sun, Jupiter and Saturn** (current default).
* **Always omit deflection** from rise/transit/set.
* **Make the deflecting bodies configurable through the astronomical model**, keeping the
  full default.

## Decision Outcome

Chosen option: **make the deflecting bodies configurable through `AstronomicalModel`, with
Sun/Jupiter/Saturn as the default.**

* `AstronomicalModel.getDeflectingBodies()` supplies the bodies used by solvers;
  `AstronomicalModelFactory.iau*` accepts an optional `deflectingBodies` list (`[]`,
  `[Sun]`, `[Sun, Jupiter, Saturn]`, …) and returns snapshots so callers cannot mutate a
  model's configuration.
* `AstronomicalModel.getDeflectingBodies()` results are snapshot/frozen internally; an
  explicit `deflectingBodies` argument to `Astronomy.getApparentPlace` still overrides the
  configured model.
* `RiseTransitSetSolver` and `MoonPhaseSolver` use the configured model's bodies (so Moon
  phases can be given `[]` explicitly, while the default keeps full deflection).
* `Astronomy.getApparentPlace` defaults to the configured model's bodies via an optional
  parameter (no hard-coded default initializer that would override the model).

### Consequences

* Good, because outer-planet RTS near conjunction remains accurate by default.
* Good, because callers can choose `[]` or `[Sun]` without a code fork.
* Bad, because there are more configuration combinations to test and document.
* Validation: existing RTS/Moon tests pass with full deflection (checksums unchanged);
  the benchmark in [docs/benchmarks/2026-12-29-astronomy-performance.md](../benchmarks/2026-12-29-astronomy-performance.md) records deflector timings.
