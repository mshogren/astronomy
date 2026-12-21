# Apply ΔT in rise, transit and set calculations

## Context and Problem Statement

`Astronomy.getRiseTransitSet` follows Meeus, *Astronomical Algorithms* chapter 15. Meeus's
method computes the body's right ascension and declination for the start of three successive
days and interpolates them as a function of the day fraction `m`. The book distinguishes
Terrestrial Dynamical Time (for the positions) from Universal Time (for the Earth's rotation):
its interpolation argument is `n = m + ΔT / 86400`, where ΔT = TT − UT1 is about 69 s in 2026.

An earlier implementation applied `deltaT = jauDat(y, m, d, 0) + TTMTAI`. Since `jauDat` already
returns ΔT (TT − UT1), adding `TTMTAI` (32.184 s, TT − TAI) added too much. A later version
omitted ΔT entirely and used one `JulianDate` for both the body positions and the Earth's
rotation, which leaves a few-seconds error for the Moon. Which time-scale treatment should
`getRiseTransitSet` use?

## Decision Drivers

- Match Meeus's method and the available SuperNOVAS reference to the method's stated accuracy.
- Keep the public API simple: one `JulianDate` per call.
- Use the library's existing ΔT data source rather than shipping a separate table.
- Keep the treatment of the UT fraction `m` and the TT fraction `n` explicit and testable.

## Considered Options

- **No ΔT conversion**: use the supplied `JulianDate` for both positions and rotation.
- **Apply ΔT to the position interpolation** (Meeus's `n = m + ΔT/86400`), obtaining ΔT from
  TSOFA (`jauDat`) for the supplied date, and keep the supplied date for UT in sidereal time.
- **Two epochs in the API** (UT for rotation, TT for positions), leaving the conversion to the
  caller.
- **Apply the old `jauDat + TTMTAI` expression**, as in the earlier implementation.

## Decision Outcome

Chosen option: **apply ΔT to the position interpolation while keeping the supplied date for
sidereal time**.

The implementation converts the supplied `JulianDate` to a calendar date with `jauJd2cal`,
gets ΔT in seconds from `jauDat(iy, im, id, fd)`, and interpolates RA and dec at
`n = m + ΔT / 86400`. The hour angle and sidereal time still use the UT fraction `m`; the
same supplied `JulianDate` remains the single API input. `jauDat` is TSOFA's ΔT (TT − UT1);
`TTMTAI` is not added.

### Consequences

* Good, because the time-scale distinction is applied in the same place as Meeus's method
  without changing the API.
* Good, because ΔT comes from TSOFA, the same library used for precession-nutation and
  sidereal time.
* Bad, because the UT/TD split assumes the supplied instant's nominal day start serves for
  both epochs; residual sub-second differences remain.
* Omitting ΔT leaves the Moon's set time about 6 s off in the SuperNOVAS comparison (see
  Validation).

## Validation

* The Moon test at 2026-12-17, 53.55 N, 113.47 W compares with SuperNOVAS
  `supernovas_rise_set.py` using the day's parallax (`--el -0.82119 --no-refraction`):
  rise 2461392.313256, transit 2461391.556393, set 2461391.817684, asserted at
  `toBeCloseTo(..., 4)` (5e-5 day). The same test fails by ~5.9 s if ΔT is omitted.
* The Meeus Venus-in-Boston and circumpolar/never-rising tests continue to pass.
