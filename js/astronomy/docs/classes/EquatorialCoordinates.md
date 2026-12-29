[**@tsastronomy/astronomy**](../README.md)

---

[@tsastronomy/astronomy](../README.md) / EquatorialCoordinates

# Class: EquatorialCoordinates

Defined in: [EquatorialCoordinates.ts:6](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/EquatorialCoordinates.ts#L6)

This class defines a structure for accessing equatorial coordinates.

## Constructors

### Constructor

> **new EquatorialCoordinates**(`ra`, `dec`): `EquatorialCoordinates`

Defined in: [EquatorialCoordinates.ts:22](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/EquatorialCoordinates.ts#L22)

Initializes a new instance of the EquatorialCoordinates class.

#### Parameters

##### ra

`number`

The right ascension in radians.

##### dec

`number`

The declination in radians.

#### Returns

`EquatorialCoordinates`

## Properties

### dec

> **dec**: `number`

Defined in: [EquatorialCoordinates.ts:10](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/EquatorialCoordinates.ts#L10)

The declination in radians.

---

### ra

> **ra**: `number`

Defined in: [EquatorialCoordinates.ts:15](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/EquatorialCoordinates.ts#L15)

The right ascension in radians, normalized to [0, 2π).

## Methods

### fromPosition()

> `static` **fromPosition**(`position`): `EquatorialCoordinates`

Defined in: [EquatorialCoordinates.ts:33](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/EquatorialCoordinates.ts#L33)

Convert an equatorial position vector to right ascension and declination. No precession or
nutation is applied here; the frame of the result is the frame of the supplied vector.

#### Parameters

##### position

`number`[]

The three-component position vector to convert.

#### Returns

`EquatorialCoordinates`

The right ascension (normalized to [0, 2π)) and declination, in radians.
