[**@tsastronomy/astronomy**](../README.md)

---

[@tsastronomy/astronomy](../README.md) / AstronomicalModel

# Interface: AstronomicalModel

Defined in: [AstronomicalModels.ts:91](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L91)

The precession-nutation, obliquity and sidereal-time models used by the
astronomical calculations. Use [AstronomicalModelFactory](../classes/AstronomicalModelFactory.md) to obtain
an implementation.

## Methods

### getDeflectingBodies()

> **getDeflectingBodies**(): `Ephem`[]

Defined in: [AstronomicalModels.ts:96](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L96)

Gets the bodies to be used for calculating gravitational deflection.

#### Returns

`Ephem`[]

The array of solar system bodies to consider for the purposes of gravitational deflection.

---

### getObliquity()

> **getObliquity**(`julianDate`): `number`

Defined in: [AstronomicalModels.ts:103](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L103)

Calculate the true obliquity of the ecliptic for a Terrestrial Time (TT/TDB)
date: the mean obliquity plus the nutation in obliquity.

#### Parameters

##### julianDate

`JulianDate`

The TT/TDB Julian date to calculate the obliquity for.

#### Returns

`number`

The true obliquity of the ecliptic in radians.

---

### getPrecessionNutation()

> **getPrecessionNutation**(`julianDate`): `number`[][]

Defined in: [AstronomicalModels.ts:110](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L110)

Form the precession-nutation matrix that rotates vectors from the GCRS to the
true equator and equinox of date.

#### Parameters

##### julianDate

`JulianDate`

The TT/TDB Julian date to calculate the matrix for.

#### Returns

`number`[][]

The 3x3 precession-nutation matrix.

---

### getSiderealTime()

> **getSiderealTime**(`julianDateUT`, `julianDateTT`): `number`

Defined in: [AstronomicalModels.ts:117](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L117)

Calculate Greenwich apparent sidereal time.

#### Parameters

##### julianDateUT

`JulianDate`

The UT/UTC Julian date used for Earth's rotation.

##### julianDateTT

`JulianDate`

The TT/TDB Julian date used for precession and nutation.

#### Returns

`number`

Greenwich apparent sidereal time in radians.
