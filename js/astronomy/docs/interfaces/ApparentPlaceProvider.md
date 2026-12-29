[**@tsastronomy/astronomy**](../README.md)

---

[@tsastronomy/astronomy](../README.md) / ApparentPlaceProvider

# Interface: ApparentPlaceProvider

Defined in: [ApparentPlaceProvider.ts:7](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/ApparentPlaceProvider.ts#L7)

Provides apparent places for the solver; implemented by Astronomy.

## Methods

### getApparentPlace()

> **getApparentPlace**(`body`, `julianDate`): `Promise`\<[`Place`](../classes/Place.md)\>

Defined in: [ApparentPlaceProvider.ts:14](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/ApparentPlaceProvider.ts#L14)

Get the apparent place of a body at a Julian date.

#### Parameters

##### body

`Ephem`

The target body.

##### julianDate

`JulianDate`

The Julian date to calculate the place for.

#### Returns

`Promise`\<[`Place`](../classes/Place.md)\>

A promise that resolves to the apparent place.
