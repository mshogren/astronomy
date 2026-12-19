# Omit ΔT in rise, transit and set calculations

## Context and Problem Statement

`Astronomy.getRiseTransitSet` follows Meeus, *Astronomical Algorithms* chapter 15. Meeus's worked
method computes the body's right ascension and declination for 0h on three successive days and
interpolates them as a function of the day fraction `m`. The book distinguishes Terrestrial
Dynamical Time (for the positions) from Universal Time (for the Earth's rotation): its
interpolation argument is `n = m + ΔT / 86400`, where ΔT = TT − UT1 is about 69 s in 2026.

The current implementation of `getRiseTransitSet` takes one `JulianDate` and uses it for both
sides: `getApparentPlace` computes the body at that epoch, and `jauGst06a` computes apparent
sidereal time at the same epoch. No ΔT is applied. An earlier implementation computed
`deltaT = jauDat(y, m, d, 0) + TTMTAI` and added it to the interpolation fraction `n`; since
`jauDat` already returns ΔT (TT − UT1), adding `TTMTAI` (32.184 s, TT − TAI) appears to add
32.184 s too much there, and its sidereal time call passed the same epoch for UT1 and TT.

Should `getRiseTransitSet` convert between UT and TT with ΔT, and if so, which epoch does the
caller supply?

## Decision Drivers

- Keep the public API simple: one `JulianDate` per call.
- Be explicit about the time-scale approximation rather than carrying a partially applied ΔT.
- Rise, transit and set are reported to the second or better; mismodelling ΔT by tens of
  seconds must be understood and bounded.
- Do not depend on a leap-second or ΔT table without deciding who owns that data.

## Considered Options

- **No ΔT conversion** (current): use the supplied `JulianDate` for both positions and rotation.
- **Apply ΔT to the position interpolation** (Meeus's `n = m + ΔT/86400`), obtaining ΔT from
  `jauDat` for the supplied date, and keep using the supplied date for UT1 in sidereal time.
- **Two epochs in the API** (UT for rotation, TT for positions), leaving the conversion to the
  caller.
- **Apply the old `jauDat + TTMTAI` expression**, as in the earlier implementation.

## Decision Outcome

Chosen option: **no ΔT conversion; one `JulianDate` is used for both the body positions and the
Earth's rotation**, and the assumption is documented in the method's JSDoc.

The error is bounded and small for the bodies this method is used with: the body is evaluated
at an epoch up to ΔT (~69 s) away from the epoch that would be used with a TT position. The
Moon moves about 0.5 arcsecond per second, so its interpolated position can be off by roughly
35 arcseconds, which near the horizon corresponds to a few seconds of rise/set time; for the
Sun and planets the motion over 69 s is far smaller and the timing error is sub-second.
Meeus's published example (Venus at Boston) is matched to about 0.2 s with the present
implementation.

The old `jauDat + TTMTAI` form is rejected because it double-counts the TT − TAI offset by
32.184 s and because sidereal time was evaluated with UT1 = TT.

### Consequences

* Good, because the API has one unambiguous time input and no hidden time-scale conversion.
* Good, because the implementation does not need to ship a ΔT table or decide how to
  extrapolate it.
* Bad, because rise/set times for the Moon can be a few seconds off relative to a full
  UT/TT-aware computation; this is a known limitation, not a bug to be discovered later.
* If sub-second Moon timing becomes a requirement, applying `ΔT` to the position interpolation
  (not to sidereal time) is the natural follow-up; the old implementation's expression is not
  the right starting point.

## Validation

* The Meeus example (`getRiseTransitSet` test for Venus at Boston) matches the published times
  to about 0.2 s.
* The approximate effect on the Moon is stated here as an error budget, not asserted by a test;
  a follow-up test could compare against a TT/UT-aware reference at a stated tolerance.
