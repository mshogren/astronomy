# Selectable precession-nutation, obliquity and sidereal-time models

## Context and Problem Statement

The apparent-place, rise/transit/set and Moon-phase paths depend on precession-nutation
models, obliquity of the ecliptic and Greenwich apparent sidereal time. An earlier proposed
decision would force IAU 2000B (`jauPnm00b` + `jauGst00b`) for rise/transit/set because it is
cheaper and differs from 2006/2000A by roughly 1 mas. There are several standard IAU model
families, and the right trade-off between accuracy, speed and compatibility differs by use.

## Decision Drivers

* Offer the standard IAU families rather than hard-coding one.
* Keep the most accurate model as the default (`iau2006a`, IAU 2006/2000A).
* State the measured accuracy and performance differences honestly.
* Keep precession-nutation and sidereal time within one consistent model family.

## Considered Options

* **Fixed IAU 2006/2000A** — highest accuracy, most expensive.
* **Fixed IAU 2000B for RTS** — cheaper, ~1 mas difference.
* **Selectable astronomical models** via an interface and factory.

## Decision Outcome

Chosen option: **expose `AstronomicalModel` and `AstronomicalModelFactory` with four
implementations, defaulting to IAU 2006/2000A:**

* `iau1980` — legacy IAU 1976 precession + IAU 1980 nutation (`jauPnm80`, `jauNut80`),
  obliquity `jauObl80` + `jauNut80`, apparent sidereal time `jauGst94`.
* `iau2000a` — `jauPnm00a`, `jauNut00a` with `jauObl80` + `jauPr00` correction, `jauGst00a`.
* `iau2000b` — truncated IAU 2000B version (`jauPnm00b`, `jauNut00b`, `jauGst00b`).
* `iau2006a` — `jauPnm06a`, `jauObl06` + `jauNut06a`, `jauGst06a` (default).

`Astronomy` accepts a model in its constructor and uses it for `getApparentPlace`'s default
matrix, `RiseTransitSetSolver` (precession-nutation and sidereal time) and `MoonPhaseSolver`
(precession-nutation and obliquity). An explicit `precessionNutationMatrix` still overrides
the default.

Measured differences from 2006A (matrix / obliquity / sidereal time): iau1980 0.04–0.08″
in 1977–2026 (0.30″ by 2100), obliquity 0.036–0.056″, sidereal off 2.7–5.3 ms; iau2000a
~3 mas matrix / ~0.042″ obliquity; iau2000b ~4 mas matrix (~1 mas vs 2000A) / ~0.041″.
RTS/Moon outputs differ by ~0–4 ms typically; Moon phases ~1–7 ms; at grazing polar
horizons model differences can amplify to seconds.

Performance (Node benchmark, median ms/run for 310 RTS + 31 Moon fractions):
uncached iau1980 205, iau2000b 227, iau2006a 1450, iau2000a 1469; with exact-date cache
146 / 151 / 246 / 245. `iau2000b` is the fast/accurate sweet spot; `iau2006a` stays default.

### Consequences

* Good, because callers can choose accuracy vs speed explicitly.
* Good, because the default contract is unchanged and 2000B remains available.
* Bad, because the interface adds four model implementations and more test surface.
* Validation: [benchmark](../benchmarks/2026-12-29-astronomy-performance.md); 43 unit tests
  and the browser benchmark fixture pass with unchanged checksums.
