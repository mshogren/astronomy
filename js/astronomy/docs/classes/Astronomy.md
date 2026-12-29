[**@tsastronomy/astronomy**](../README.md)

---

[@tsastronomy/astronomy](../README.md) / Astronomy

# Class: Astronomy

Defined in: [astronomy.ts:36](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L36)

This class implements miscellaneous methods to calculate planetary and solar system phenomena.

## Implements

- [`ApparentPlaceProvider`](../interfaces/ApparentPlaceProvider.md)

## Constructors

### Constructor

> **new Astronomy**(`ephem`): `Astronomy`

Defined in: [astronomy.ts:66](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L66)

Initializes a new instance of the Astronomy class.

#### Parameters

##### ephem

`Ephemerides`

The implementation of JPL Development Ephemerides to use.

#### Returns

`Astronomy`

## Properties

### dayseconds

> **dayseconds**: `number`

Defined in: [astronomy.ts:40](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L40)

Seconds per day.

---

### degToRad

> **degToRad**: `number`

Defined in: [astronomy.ts:45](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L45)

Degrees to radians.

---

### unixEpochJulianDate

> **unixEpochJulianDate**: `number`

Defined in: [astronomy.ts:50](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L50)

Julian Date at the Unix epoch (1970-01-01T00:00:00Z).

## Methods

### convertToEquatorialCoordinates()

> **convertToEquatorialCoordinates**(`position`): [`EquatorialCoordinates`](EquatorialCoordinates.md)

Defined in: [astronomy.ts:90](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L90)

Convert an equatorial position vector to right ascension and declination. No precession or
nutation is applied here; the frame of the result is the frame of the supplied vector
(for example, the true equator and equinox of date from [getApparentPlace](#getapparentplace), or the
ICRF/J2000 axes from [getAstrometricPlace](#getastrometricplace)).

#### Parameters

##### position

`number`[]

The three-component position vector to convert.

#### Returns

[`EquatorialCoordinates`](EquatorialCoordinates.md)

The right ascension (normalized to [0, 2π)) and declination, in radians.

---

### dateToJulianDate()

> **dateToJulianDate**(`date`): `JulianDate`

Defined in: [astronomy.ts:102](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L102)

Calculates the UTC Julian Date from a given `Date` object. A `Date` is an absolute
UTC instant; this conversion applies no TT or ΔT adjustment. Use
[utcJulianDateToTt](#utcjuliandatetott) before passing the result to a method that takes TT/TDB
Julian dates.

#### Parameters

##### date

`Date`

The UTC date to convert.

#### Returns

`JulianDate`

A `JulianDate` in UTC.

---

### getApparentPlace()

> **getApparentPlace**(`body`, `julianDate`, `deflectingBodies?`, `precessionNutationMatrix?`): `Promise`\<[`Place`](Place.md)\>

Defined in: [astronomy.ts:121](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L121)

Calculate the geocentric apparent position and velocity of a solar system body, corrected for
light-time, gravitational deflection and aberration, and rotated by a precession-nutation
matrix. By default the result is referred to the true equator and equinox of date using the
IAU 2006/2000A matrix (`jauPnm06a`); pass the identity matrix as `precessionNutationMatrix`
for the unrotated ICRF/GCRS axes. The velocity is the astrometric relative velocity rotated
by the same matrix; the frame rotation-rate term is not added. The Julian date is in
Terrestrial Time (TT/TDB); convert a UTC Julian date with [utcJulianDateToTt](#utcjuliandatetott)
first.

#### Parameters

##### body

`Ephem`

A target to calculate the position for.

##### julianDate

`JulianDate`

A Julian date in Terrestrial Time (TT/TDB) to calculate the position for.

##### deflectingBodies?

`Ephem`[] = `...`

The solar system bodies to consider for the purposes of gravitational deflection. Defaults to Sun, Jupiter, Saturn.

##### precessionNutationMatrix?

`number`[][] = `...`

The precession-nutation matrix to rotate position and velocity by; defaults to the IAU 2006/2000A matrix (`jauPnm06a`) at `julianDate`.

#### Returns

`Promise`\<[`Place`](Place.md)\>

A promise that resolves to a Place in the rotated frame (position in km, velocity in km/s).

#### Implementation of

[`ApparentPlaceProvider`](../interfaces/ApparentPlaceProvider.md).[`getApparentPlace`](../interfaces/ApparentPlaceProvider.md#getapparentplace)

---

### getApproximateDateOfNextMoonPhase()

#### Call Signature

> **getApproximateDateOfNextMoonPhase**(`date`, `phase`): `JulianDate`

Defined in: [astronomy.ts:184](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L184)

Approximate the Julian date of the next occurrence of a phase of the Moon after the
given Julian date, using the mean phase formula of Meeus chapter 49 (constant terms
only, no periodic terms). Its coefficients are an analytic summary of the Moon's mean
motion from modern lunar theory (ELP-2000/82 lineage, constrained by long-term
observations), omitting the periodic perturbations (Meeus table 49.A); the result is
within about a day and is intended as the starting point for [getDateOfPhase](#getdateofphase).
The Julian date is in Terrestrial Time (TT/TDB), like [getApparentPlace](#getapparentplace).

##### Parameters

###### date

`JulianDate`

The Julian date after which to find the phase, in TT/TDB.

###### phase

`number`

0 for new moon, 1 for first quarter, 2 for full moon, 3 for last quarter.

##### Returns

`JulianDate`

A Julian Date in Terrestrial Time, to within the accuracy of the approximation.

#### Call Signature

> **getApproximateDateOfNextMoonPhase**(`date`, `phase`): `Date`

Defined in: [astronomy.ts:196](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L196)

Approximate the next occurrence of a Moon phase after the given JavaScript `Date`.
The Date is an absolute UTC instant, converted to TT for the mean-phase formula and
converted back to a Date.

##### Parameters

###### date

`Date`

The instant after which to find the phase.

###### phase

`number`

0 for new moon, 1 for first quarter, 2 for full moon, 3 for last quarter.

##### Returns

`Date`

A Date for the approximate phase instant.

---

### getAstrometricPlace()

> **getAstrometricPlace**(`body`, `julianDate`, `previousDate?`, `originalDate?`): `Promise`\<[`Place`](Place.md)\>

Defined in: [astronomy.ts:216](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L216)

Calculate the astrometric position of a solar system body corrected for light-time by interpolating.
The Julian dates are in Terrestrial Time (TT/TDB).

#### Parameters

##### body

`Ephem`

A target to calculate the position for.

##### julianDate

`JulianDate`

A Julian date in Terrestrial Time (TT/TDB) to calculate the position for in order to interpolate.

##### previousDate?

`JulianDate`

The julian date used in the last interpolation step.

##### originalDate?

`JulianDate` = `julianDate`

The original julian date to calulate the position for.

#### Returns

`Promise`\<[`Place`](Place.md)\>

A promise that resolves to a Place.

---

### getDateOfPhase()

#### Call Signature

> **getDateOfPhase**(`body`, `phase`, `julianDate`): `Promise`\<`JulianDate`\>

Defined in: [astronomy.ts:264](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L264)

Calculate the Julian date at which a body reaches a phase, defined by the difference in
apparent geocentric ecliptic longitude from the Sun: 0 new, 1 first quarter, 2 full,
3 last quarter (the target difference is `phase * 90°`). The date is refined from the
given estimate by quadratic interpolation and Newton steps until the longitude
difference is within 1e-6 radians. The input and result are Julian dates in
Terrestrial Time (TT/TDB), like [getApparentPlace](#getapparentplace).

##### Parameters

###### body

`Ephem`

A target body to calculate the phase date for.

###### phase

`number`

0 for new, 1 for first quarter, 2 for full, 3 for last quarter.

###### julianDate

`JulianDate`

An estimate of the phase date in TT/TDB (for example from [getApproximateDateOfNextMoonPhase](#getapproximatedateofnextmoonphase)).

##### Returns

`Promise`\<`JulianDate`\>

A promise that resolves to the Julian Date of the phase.

#### Call Signature

> **getDateOfPhase**(`body`, `phase`, `date`): `Promise`\<`Date`\>

Defined in: [astronomy.ts:278](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L278)

Calculate the JavaScript `Date` at which a body reaches a phase. The Date is an
absolute UTC instant; it is converted to TT for the calculation and the result is
converted back to a Date.

##### Parameters

###### body

`Ephem`

A target body to calculate the phase date for.

###### phase

`number`

0 for new, 1 for first quarter, 2 for full, 3 for last quarter.

###### date

`Date`

An estimate of the phase date.

##### Returns

`Promise`\<`Date`\>

A promise that resolves to the Date of the phase.

---

### getEphemeris()

> **getEphemeris**(`body`, `julianDate`): `Promise`\<[`Place`](Place.md)\>

Defined in: [astronomy.ts:301](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L301)

Calculate ephemeris for planetary and solar system phenomena. The Julian date is in
Terrestrial Time (TT/TDB).

#### Parameters

##### body

`Ephem`

A target to calculate ephemeris for.

##### julianDate

`JulianDate`

A Julian date in Terrestrial Time (TT/TDB) to calculate the ephemeris for.

#### Returns

`Promise`\<[`Place`](Place.md)\>

A promise that resolves to a Place.

---

### getGeometricPlace()

> **getGeometricPlace**(`body`, `julianDate`): `Promise`\<[`Place`](Place.md)\>

Defined in: [astronomy.ts:315](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L315)

Calculate the geometric geocentric position of a solar system body. The Julian date is
in Terrestrial Time (TT/TDB).

#### Parameters

##### body

`Ephem`

A target to calculate the position for.

##### julianDate

`JulianDate`

A Julian date in Terrestrial Time (TT/TDB) to calculate the position for.

#### Returns

`Promise`\<[`Place`](Place.md)\>

A promise that resolves to a Place.

---

### getIlluminatedFraction()

#### Call Signature

> **getIlluminatedFraction**(`body`, `julianDate`): `Promise`\<`number`\>

Defined in: [astronomy.ts:335](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L335)

Calculate the illuminated fraction of a body's disc as seen from Earth: 0 at new, 0.5 at
quarter, 1 at full. The phase angle is found from the geocentric elongation of the body
from the Sun and the geocentric distances of both (Meeus chapter 41). The Julian date
is in Terrestrial Time (TT/TDB), like [getApparentPlace](#getapparentplace).

##### Parameters

###### body

`Ephem`

The solar system body to calculate the illuminated fraction for.

###### julianDate

`JulianDate`

A Julian date in TT/TDB to calculate the fraction for.

##### Returns

`Promise`\<`number`\>

A promise that resolves to the illuminated fraction in the range 0 to 1.

#### Call Signature

> **getIlluminatedFraction**(`body`, `date`): `Promise`\<`number`\>

Defined in: [astronomy.ts:346](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L346)

Calculate the illuminated fraction of a body's disc at the given JavaScript `Date`.
The Date is an absolute UTC instant, converted to TT for the apparent place calculation.

##### Parameters

###### body

`Ephem`

The solar system body to calculate the illuminated fraction for.

###### date

`Date`

The instant to calculate the fraction for.

##### Returns

`Promise`\<`number`\>

A promise that resolves to the illuminated fraction in the range 0 to 1.

---

### getPositionCorrectedForAberration()

> **getPositionCorrectedForAberration**(`targetPosition`, `earthVelocity`): `number`[]

Defined in: [astronomy.ts:364](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L364)

Calculate the position of a target corrected for stellar aberration.
This implementation follows the method used by the
[Naval Observatory Vector Astronomy Software (NOVAS)](https://aa.usno.navy.mil/downloads/novas/NOVAS_C3.1_Guide.pdf).

#### Parameters

##### targetPosition

`number`[]

The position of the target to find the aberration for.

##### earthVelocity

`number`[]

The velocity of earth (the observer).

#### Returns

`number`[]

An array of position coordinates.

---

### getPositionCorrectedForGravitationalDeflection()

> **getPositionCorrectedForGravitationalDeflection**(`targetPosition`, `observerPosition`, `bodyPosition`, `gm`): `number`[]

Defined in: [astronomy.ts:381](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L381)

Calculates the corrected position for the gravitational deflection of light by a gravitating body.
This is a port of the method used by NOVAS after Murray (1981), MNRAS 195, 639,
and the formulae in section B of the Astronomical Almanac.

#### Parameters

##### targetPosition

`number`[]

The position of the target relative to the observer.

##### observerPosition

`number`[]

The barycentric position of the observer.

##### bodyPosition

`number`[]

The barycentric position of the gravitating body.

##### gm

`number`

The gravitational parameter of the gravitating body, in AU^3/day^2.

#### Returns

`number`[]

An array of position coordinates.

---

### getRiseTransitSet()

#### Call Signature

> **getRiseTransitSet**(`body`, `julianDate`, `latitude`, `longitude`, `standardAltitude?`, `maxIterations?`): `Promise`\<[`RiseTransitSet`](RiseTransitSet.md)\<`JulianDate`\>\>

Defined in: [astronomy.ts:423](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L423)

Calculate the times at which a solar system body rises, transits and sets at an observer's
location in the 24 hours starting at the given Julian date. The method follows Meeus,
Astronomical Algorithms chapter 15: apparent right ascension and declination are computed
for the previous, current and next day, initial times are estimated from the standard
altitude and hour angle, and the times are then refined by interpolating those
coordinates and correcting for the altitude (or hour angle, for transit) until every
correction is at most 1e-5 days (about 0.86 s) or `maxIterations` passes have run.
Times of rising and setting are null when the body does not cross the standard altitude
during the day (circumpolar or never rising above it); the transit is always returned.
<br><br>
<strong>UTC/UT Julian-date exception:</strong> unlike the apparent-place and Moon-phase
methods, whose JulianDate inputs and outputs are in Terrestrial Time (TT/TDB), this
overload takes and returns Julian dates in UT/UTC, following Meeus's convention. The
supplied Julian date sets Earth's rotation (UT) and the nominal daily epochs of the
positions (TD); ΔT is applied internally to the position interpolation as Meeus does
(n = m + ΔT/86400, with ΔT from TSOFA for the date). For the Moon the default standard
altitude uses that day's distance to compute the horizontal parallax (0.7275π - 0.5667°).

##### Parameters

###### body

`Ephem`

A target to calculate the rise, transit and set times for.

###### julianDate

`JulianDate`

The UT/UTC Julian date at the start of the 24-hour window.

###### latitude

`number`

The observer's geodetic latitude in degrees, north positive.

###### longitude

`number`

The observer's geodetic longitude in degrees, east positive.

###### standardAltitude?

`number`

The altitude above which the body is considered to rise and below
which it sets, in degrees. Defaults to -0.8333 for the Sun, a distance-dependent Meeus
parallax altitude for the Moon, and -0.5667 for other bodies.

###### maxIterations?

`number`

The maximum number of refinement passes (default 10). A
non-negative integer; 0 returns the initial estimates without refining them.

##### Returns

`Promise`\<[`RiseTransitSet`](RiseTransitSet.md)\<`JulianDate`\>\>

A promise that resolves to a RiseTransitSet of UT/UTC JulianDates.

#### Call Signature

> **getRiseTransitSet**(`body`, `date`, `latitude`, `longitude`, `standardAltitude?`, `maxIterations?`): `Promise`\<[`RiseTransitSet`](RiseTransitSet.md)\<`Date`\>\>

Defined in: [astronomy.ts:447](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L447)

Calculate the rise, transit and set times in the 24 hours starting at the given JavaScript
`Date`, returning `Date` instances. A `Date` is an absolute UTC instant, so a Date
constructed for local midnight starts the window at local midnight and the results are
absolute UTC instants that display in local time; no timezone offset parameter is needed.

##### Parameters

###### body

`Ephem`

A target to calculate the rise, transit and set times for.

###### date

`Date`

The instant at the start of the 24-hour window.

###### latitude

`number`

The observer's geodetic latitude in degrees, north positive.

###### longitude

`number`

The observer's geodetic longitude in degrees, east positive.

###### standardAltitude?

`number`

The altitude above which the body is considered to rise and below
which it sets, in degrees. Defaults to -0.8333 for the Sun, a distance-dependent Meeus
parallax altitude for the Moon, and -0.5667 for other bodies.

###### maxIterations?

`number`

The maximum number of refinement passes (default 10). A
non-negative integer; 0 returns the initial estimates without refining them.

##### Returns

`Promise`\<[`RiseTransitSet`](RiseTransitSet.md)\<`Date`\>\>

A promise that resolves to a RiseTransitSet of Dates.

---

### julianDateToDate()

> **julianDateToDate**(`julianDate`): `Date`

Defined in: [astronomy.ts:497](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L497)

Calculates the UTC `Date` from a given `JulianDate` in UTC. This conversion applies no
TT or ΔT adjustment; use it for UTC Julian dates (such as rise/transit/set results).

#### Parameters

##### julianDate

`JulianDate`

The UTC `JulianDate` to convert.

#### Returns

`Date`

A UTC `Date`.

---

### utcJulianDateToTt()

> **utcJulianDateToTt**(`julianDate`): `JulianDate`

Defined in: [astronomy.ts:508](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L508)

Convert a UTC Julian Date to Terrestrial Time (within a few ms of TDB), for methods
that take TT/TDB Julian dates such as [getApparentPlace](#getapparentplace). The Date overloads of
those methods perform the UTC/TT conversion themselves.

#### Parameters

##### julianDate

`JulianDate`

The UTC JulianDate to convert.

#### Returns

`JulianDate`

The Julian Date in Terrestrial Time.
