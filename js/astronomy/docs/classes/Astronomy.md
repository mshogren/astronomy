[**@tsastronomy/astronomy**](../README.md)

***

[@tsastronomy/astronomy](../README.md) / Astronomy

# Class: Astronomy

Defined in: [astronomy.ts:29](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L29)

This class implements miscellaneous methods to calculate planetary and solar system phenomena.

## Constructors

### Constructor

> **new Astronomy**(`ephem`): `Astronomy`

Defined in: [astronomy.ts:51](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L51)

Initializes a new instance of the Ephemerides class.

#### Parameters

##### ephem

`Ephemerides`

The implementation of JPL Development Ephemerides to use.

#### Returns

`Astronomy`

## Methods

### getApparentEquatorialCoordinates()

> **getApparentEquatorialCoordinates**(`body`, `julianDate`, `deflectingBodies?`, `precessionNutationMatrix?`): `Promise`\<\{ `dec`: `number`; `ra`: `number`; \}\>

Defined in: [astronomy.ts:72](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L72)

Calculate the apparent right ascension and declination of a solar system body referred to the
true equator and equinox of date. The position from [getApparentPlace](#getapparentplace) is converted to
spherical coordinates; the precession-nutation matrix it carries places it in the true
equator and equinox of date.

#### Parameters

##### body

`Ephem`

A target to calculate the position for.

##### julianDate

`JulianDate`

A julian date to calculate the position for.

##### deflectingBodies?

`Ephem`[]

The solar system bodies to consider for the purposes of gravitational deflection.  Defaults to Sun, Jupiter, Saturn.

##### precessionNutationMatrix?

`number`[][]

The precession-nutation matrix to rotate the position by; defaults to the IAU 2006/2000A matrix (`jauPnm06a`).

#### Returns

`Promise`\<\{ `dec`: `number`; `ra`: `number`; \}\>

A promise that resolves to the apparent right ascension and declination, in radians.

***

### getApparentPlace()

> **getApparentPlace**(`body`, `julianDate`, `deflectingBodies?`, `precessionNutationMatrix?`): `Promise`\<[`Place`](Place.md)\>

Defined in: [astronomy.ts:101](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L101)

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

The solar system bodies to consider for the purposes of gravitational deflection.  Defaults to Sun, Jupiter, Saturn.

##### precessionNutationMatrix?

`number`[][] = `...`

The precession-nutation matrix to rotate position and velocity by; defaults to the IAU 2006/2000A matrix (`jauPnm06a`) at `julianDate`.

#### Returns

`Promise`\<[`Place`](Place.md)\>

A promise that resolves to a Place in the rotated frame (position in km, velocity in km/s).

***

### getAstrometricEquatorialCoordinates()

> **getAstrometricEquatorialCoordinates**(`body`, `julianDate`): `Promise`\<\{ `dec`: `number`; `ra`: `number`; \}\>

Defined in: [astronomy.ts:162](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L162)

Calculate the astrometric right ascension and declination of a solar system body. The
astrometric position from [getAstrometricPlace](#getastrometricplace) is already in the International
Celestial Reference Frame; it is converted to spherical coordinates without a
precession-nutation rotation, so the result is referred to the ICRS/J2000 equator and
equinox, not the true equator and equinox of date.

#### Parameters

##### body

`Ephem`

A target to calculate the position for.

##### julianDate

`JulianDate`

A julian date to calculate the position for.

#### Returns

`Promise`\<\{ `dec`: `number`; `ra`: `number`; \}\>

A promise that resolves to the astrometric right ascension and declination, in radians.

***

### getAstrometricPlace()

> **getAstrometricPlace**(`body`, `julianDate`, `previousDate?`, `originalDate?`): `Promise`\<[`Place`](Place.md)\>

Defined in: [astronomy.ts:179](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L179)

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

***

### getEphemeris()

> **getEphemeris**(`body`, `julianDate`): `Promise`\<[`Place`](Place.md)\>

Defined in: [astronomy.ts:221](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L221)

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

***

### getGeometricPlace()

> **getGeometricPlace**(`body`, `julianDate`): `Promise`\<[`Place`](Place.md)\>

Defined in: [astronomy.ts:236](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L236)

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

***

### getPositionCorrectedForAberration()

> **getPositionCorrectedForAberration**(`targetPosition`, `earthVelocity`): `number`[]

Defined in: [astronomy.ts:255](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L255)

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

***

### getPositionCorrectedForGravitationalDeflection()

> **getPositionCorrectedForGravitationalDeflection**(`targetPosition`, `observerPosition`, `bodyPosition`, `gm`): `number`[]

Defined in: [astronomy.ts:289](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L289)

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
