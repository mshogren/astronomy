[**@tsastronomy/astronomy**](../README.md)

---

[@tsastronomy/astronomy](../README.md) / ApparentPlaceProvider

# Interface: ApparentPlaceProvider

Defined in: [ApparentPlaceProvider.ts:7](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/ApparentPlaceProvider.ts#L7)

Provides apparent places for the solver; implemented by Astronomy.

## Methods

### getApparentPlace()

> **getApparentPlace**(`body`, `julianDate`, `deflectingBodies`, `precessionNutationMatrix`): `Promise`\<[`Place`](../classes/Place.md)\>

Defined in: [ApparentPlaceProvider.ts:16](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/ApparentPlaceProvider.ts#L16)

Get the apparent place of a body at a Julian date.

#### Parameters

##### body

`Ephem`

The target body.

##### julianDate

`JulianDate`

The Julian date to calculate the place for.

##### deflectingBodies

`Ephem`[]

The solar system bodies to consider for the purposes of gravitational deflection; the standard models default to Sun, Jupiter, Saturn.

##### precessionNutationMatrix

`number`[][]

The precession-nutation matrix to rotate position and velocity by; defaults to the configured model's matrix at `julianDate` (IAU 2006/2000A by default).

#### Returns

`Promise`\<[`Place`](../classes/Place.md)\>

A promise that resolves to the apparent place.
