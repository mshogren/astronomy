[**@tsastronomy/astronomy**](../README.md)

---

[@tsastronomy/astronomy](../README.md) / Astronomy

# Class: Astronomy

Defined in: [astronomy.ts:31](https://github.com/mshogren/astronomy/blob/test/utc-to-tt-tsofa/js/astronomy/src/astronomy.ts#L31)

This class implements miscellaneous methods to calculate planetary and solar system phenomena.

## Constructors

### Constructor

> **new Astronomy**(`ephem`): `Astronomy`

Defined in: [astronomy.ts:68](https://github.com/mshogren/astronomy/blob/test/utc-to-tt-tsofa/js/astronomy/src/astronomy.ts#L68)

Initializes a new instance of the Ephemerides class.

#### Parameters

##### ephem

`Ephemerides`

The implementation of JPL Development Ephemerides to use.

#### Returns

`Astronomy`

## Properties

### dayseconds

> **dayseconds**: `number`

Defined in: [astronomy.ts:35](https://github.com/mshogren/astronomy/blob/test/utc-to-tt-tsofa/js/astronomy/src/astronomy.ts#L35)

Seconds per day.

---

### degToRad

> **degToRad**: `number`

Defined in: [astronomy.ts:40](https://github.com/mshogren/astronomy/blob/test/utc-to-tt-tsofa/js/astronomy/src/astronomy.ts#L40)

Degrees to radians.

---

### unixEpochJulianDate

> **unixEpochJulianDate**: `number`

Defined in: [astronomy.ts:45](https://github.com/mshogren/astronomy/blob/test/utc-to-tt-tsofa/js/astronomy/src/astronomy.ts#L45)

Julian Date at the Unix epoch (1970-01-01T00:00:00Z).

## Methods

### convertToEquatorialCoordinates()

> **convertToEquatorialCoordinates**(`position`): [`EquatorialCoordinates`](EquatorialCoordinates.md)

Defined in: [astronomy.ts:89](https://github.com/mshogren/astronomy/blob/test/utc-to-tt-tsofa/js/astronomy/src/astronomy.ts#L89)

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

Defined in: [astronomy.ts:99](https://github.com/mshogren/astronomy/blob/test/utc-to-tt-tsofa/js/astronomy/src/astronomy.ts#L99)

Calculates the Julian Date from a given `Date` object.

#### Parameters

##### date

`Date`

The date to convert.

#### Returns

`JulianDate`

A `JulianDate`.

---

### getApparentPlace()

> **getApparentPlace**(`body`, `julianDate`, `deflectingBodies?`, `precessionNutationMatrix?`): `Promise`\<[`Place`](Place.md)\>

Defined in: [astronomy.ts:119](https://github.com/mshogren/astronomy/blob/test/utc-to-tt-tsofa/js/astronomy/src/astronomy.ts#L119)

Calculate the geocentric apparent position and velocity of a solar system body, corrected for
light-time, gravitational deflection and aberration, and rotated by a precession-nutation
matrix. By default the result is referred to the true equator and equinox of date using the
IAU 2006/2000A matrix (`jauPnm06a`); pass the identity matrix as `precessionNutationMatrix`
for the unrotated ICRF/GCRS axes. The velocity is the astrometric relative velocity rotated
by the same matrix; the frame rotation-rate term is not added.

#### Parameters

##### body

`Ephem`

A target to calculate the position for.

##### julianDate

`JulianDate`

A julian date to calculate the position for.

##### deflectingBodies?

`Ephem`[] = `...`

The solar system bodies to consider for the purposes of gravitational deflection. Defaults to Sun, Jupiter, Saturn.

##### precessionNutationMatrix?

`number`[][] = `...`

The precession-nutation matrix to rotate position and velocity by; defaults to the IAU 2006/2000A matrix (`jauPnm06a`) at `julianDate`.

#### Returns

`Promise`\<[`Place`](Place.md)\>

A promise that resolves to a Place in the rotated frame (position in km, velocity in km/s).

---

### getAstrometricPlace()

> **getAstrometricPlace**(`body`, `julianDate`, `previousDate?`, `originalDate?`): `Promise`\<[`Place`](Place.md)\>

Defined in: [astronomy.ts:178](https://github.com/mshogren/astronomy/blob/test/utc-to-tt-tsofa/js/astronomy/src/astronomy.ts#L178)

Calculate the astrometric position of a solar system body corrected for light-time by interpolating.

#### Parameters

##### body

`Ephem`

A target to calculate the position for.

##### julianDate

`JulianDate`

A julian date to calculate the position for in order to interpolate.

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

### getEphemeris()

> **getEphemeris**(`body`, `julianDate`): `Promise`\<[`Place`](Place.md)\>

Defined in: [astronomy.ts:220](https://github.com/mshogren/astronomy/blob/test/utc-to-tt-tsofa/js/astronomy/src/astronomy.ts#L220)

Calculate ephemeris for planetary and solar system phenomena.

#### Parameters

##### body

`Ephem`

A target to calculate ephemeris for.

##### julianDate

`JulianDate`

A julian date to calculate the ephemeris for.

#### Returns

`Promise`\<[`Place`](Place.md)\>

A promise that resolves to a Place.

---

### getGeometricPlace()

> **getGeometricPlace**(`body`, `julianDate`): `Promise`\<[`Place`](Place.md)\>

Defined in: [astronomy.ts:235](https://github.com/mshogren/astronomy/blob/test/utc-to-tt-tsofa/js/astronomy/src/astronomy.ts#L235)

Calculate the geometric geocentric position of a solar system body.

#### Parameters

##### body

`Ephem`

A target to calculate the position for.

##### julianDate

`JulianDate`

A julian date to calculate the position for.

#### Returns

`Promise`\<[`Place`](Place.md)\>

A promise that resolves to a Place.

---

### getPositionCorrectedForAberration()

> **getPositionCorrectedForAberration**(`targetPosition`, `earthVelocity`): `number`[]

Defined in: [astronomy.ts:254](https://github.com/mshogren/astronomy/blob/test/utc-to-tt-tsofa/js/astronomy/src/astronomy.ts#L254)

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

Defined in: [astronomy.ts:288](https://github.com/mshogren/astronomy/blob/test/utc-to-tt-tsofa/js/astronomy/src/astronomy.ts#L288)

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

> **getRiseTransitSet**(`body`, `julianDate`, `latitude`, `longitude`, `standardAltitude?`): `Promise`\<[`RiseTransitSet`](RiseTransitSet.md)\<`JulianDate`\>\>

Defined in: [astronomy.ts:346](https://github.com/mshogren/astronomy/blob/test/utc-to-tt-tsofa/js/astronomy/src/astronomy.ts#L346)

Calculate the times at which a solar system body rises, transits and sets at an observer's
location in the 24 hours starting at the given Julian date. The method follows Meeus,
Astronomical Algorithms chapter 15: apparent right ascension and declination are computed
for the previous, current and next day, initial times are estimated from the standard
altitude and hour angle, and the times are then refined twice by interpolating those
coordinates and correcting for the altitude (or hour angle, for transit).
Times of rising and setting are null when the body does not cross the standard altitude
during the day (circumpolar or never rising above it); the transit is always returned.
The Julian date is used for both the body's position and the Earth's rotation (the
difference between TT and UT is not applied).

##### Parameters

###### body

`Ephem`

A target to calculate the rise, transit and set times for.

###### julianDate

`JulianDate`

The Julian date at the start of the 24-hour window.

###### latitude

`number`

The observer's geodetic latitude in degrees, north positive.

###### longitude

`number`

The observer's geodetic longitude in degrees, east positive.

###### standardAltitude?

`number`

The altitude above which the body is considered to rise and below
which it sets, in degrees. Defaults to -0.8333 for the Sun, +0.125 for the Moon and
-0.5667 for other bodies (Meeus).

##### Returns

`Promise`\<[`RiseTransitSet`](RiseTransitSet.md)\<`JulianDate`\>\>

A promise that resolves to a RiseTransitSet of JulianDates.

#### Call Signature

> **getRiseTransitSet**(`body`, `date`, `latitude`, `longitude`, `standardAltitude?`): `Promise`\<[`RiseTransitSet`](RiseTransitSet.md)\<`Date`\>\>

Defined in: [astronomy.ts:367](https://github.com/mshogren/astronomy/blob/test/utc-to-tt-tsofa/js/astronomy/src/astronomy.ts#L367)

Calculate the rise, transit and set times in the 24 hours starting at the given JavaScript
`Date`, returning `Date` instances. A `Date` is an absolute instant, so a Date constructed
for local midnight starts the window at local midnight and the results are absolute
instants that display in local time; no timezone offset parameter is needed.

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
which it sets, in degrees. Defaults to -0.8333 for the Sun, +0.125 for the Moon and
-0.5667 for other bodies (Meeus).

##### Returns

`Promise`\<[`RiseTransitSet`](RiseTransitSet.md)\<`Date`\>\>

A promise that resolves to a RiseTransitSet of Dates.

---

### julianDateToDate()

> **julianDateToDate**(`julianDate`): `Date`

Defined in: [astronomy.ts:412](https://github.com/mshogren/astronomy/blob/test/utc-to-tt-tsofa/js/astronomy/src/astronomy.ts#L412)

Calculates the Date from a given `JulianDate` object.

#### Parameters

##### julianDate

`JulianDate`

The `JulianDate` to convert.

#### Returns

`Date`

A `Date`.

---

### utcJulianDateToTt()

> **utcJulianDateToTt**(`jd`): `JulianDate`

Defined in: [astronomy.ts:425](https://github.com/mshogren/astronomy/blob/test/utc-to-tt-tsofa/js/astronomy/src/astronomy.ts#L425)

Convert a UTC Julian Date to Terrestrial Time (within a few ms of TDB).

#### Parameters

##### jd

`number`

The UTC Julian Date to convert.

#### Returns

`JulianDate`

The Julian Date in Terrestrial Time.
