[**@tsastronomy/astronomy**](../README.md)

***

[@tsastronomy/astronomy](../README.md) / RiseTransitSet

# Class: RiseTransitSet

Defined in: [RiseTransitSet.ts:6](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/RiseTransitSet.ts#L6)

The times of rising, transit and setting of a solar-system body at an observer's location.

## Constructors

### Constructor

> **new RiseTransitSet**(`rise`, `transit`, `set`): `RiseTransitSet`

Defined in: [RiseTransitSet.ts:22](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/RiseTransitSet.ts#L22)

Initializes a new instance of the RiseTransitSet class.

#### Parameters

##### rise

`JulianDate` \| `null`

The time of rising, or null.

##### transit

`JulianDate`

The time of transit.

##### set

`JulianDate` \| `null`

The time of setting, or null.

#### Returns

`RiseTransitSet`

## Properties

### rise

> **rise**: `JulianDate` \| `null`

Defined in: [RiseTransitSet.ts:8](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/RiseTransitSet.ts#L8)

The time the body rises above the standard altitude, or null if it does not do so within the day.

***

### set

> **set**: `JulianDate` \| `null`

Defined in: [RiseTransitSet.ts:11](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/RiseTransitSet.ts#L11)

The time the body sets below the standard altitude, or null if it does not do so within the day.

***

### transit

> **transit**: `JulianDate`

Defined in: [RiseTransitSet.ts:14](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/RiseTransitSet.ts#L14)

The time the body transits the local meridian (upper culmination).
