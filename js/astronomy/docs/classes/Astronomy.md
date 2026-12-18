[**@tsastronomy/astronomy**](../README.md)

***

[@tsastronomy/astronomy](../README.md) / Astronomy

# Class: Astronomy

Defined in: [astronomy.ts:33](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L33)

This class implements miscellaneous methods to calculate planetary and solar system phenomena.

## Constructors

### Constructor

> **new Astronomy**(`ephem`): `Astronomy`

Defined in: [astronomy.ts:55](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L55)

Initializes a new instance of the Ephemerides class.

#### Parameters

##### ephem

`Ephemerides`

The implementation of JPL Development Ephemerides to use.

#### Returns

`Astronomy`

## Methods

### getApparentPlace()

> **getApparentPlace**(`body`, `julianDate`, `deflectingBodies?`): `Promise`\<[`Place`](Place.md)\>

Defined in: [astronomy.ts:72](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L72)

Calculate the geocentric position of a solar system body corrected for light-time gravitational deflection and aberration.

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

#### Returns

`Promise`\<[`Place`](Place.md)\>

A promise that resolves to a Place.

***

### getAstrometricPlace()

> **getAstrometricPlace**(`body`, `julianDate`, `previousDate?`, `originalDate?`): `Promise`\<[`Place`](Place.md)\>

Defined in: [astronomy.ts:123](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L123)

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

Defined in: [astronomy.ts:165](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L165)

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

Defined in: [astronomy.ts:180](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L180)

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

Defined in: [astronomy.ts:199](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L199)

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

Defined in: [astronomy.ts:233](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L233)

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

***

### getRiseTransitSet()

> **getRiseTransitSet**(`body`, `julianDate`, `latitude`, `longitude`, `standardAltitude?`): `Promise`\<[`RiseTransitSet`](RiseTransitSet.md)\>

Defined in: [astronomy.ts:291](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/astronomy.ts#L291)

Calculate the times at which a solar system body rises, transits and sets at an observer's
location on the day starting at the given Julian date. The method follows Meeus,
Astronomical Algorithms chapter 15: apparent right ascension and declination are computed
for the previous, current and next day, initial times are estimated from the standard
altitude and hour angle, and the times are then refined twice by interpolating those
coordinates and correcting for the altitude (or hour angle, for transit).
Times of rising and setting are null when the body does not cross the standard altitude
during the day (circumpolar or never rising above it); the transit is always returned.
The Julian date is used for both the body's position and the Earth's rotation (the
difference between TT and UT is not applied).

#### Parameters

##### body

`Ephem`

A target to calculate the rise, transit and set times for.

##### julianDate

`JulianDate`

The Julian date at the start of the day (0h UT).

##### latitude

`number`

The observer's geodetic latitude in degrees, north positive.

##### longitude

`number`

The observer's geodetic longitude in degrees, east positive.

##### standardAltitude?

`number`

The altitude above which the body is considered to rise and below
  which it sets, in degrees. Defaults to -0.8333 for the Sun, +0.125 for the Moon and
  -0.5667 for other bodies (Meeus).

#### Returns

`Promise`\<[`RiseTransitSet`](RiseTransitSet.md)\>

A promise that resolves to a RiseTransitSet.
