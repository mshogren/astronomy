[**@tsastronomy/astronomy**](../README.md)

---

[@tsastronomy/astronomy](../README.md) / RiseTransitSet

# Class: RiseTransitSet\<T\>

Defined in: [RiseTransitSet.ts:15](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/RiseTransitSet.ts#L15)

The times of rising, transit and setting of a solar-system body at an observer's location.
The time type is `JulianDate` by default, or `Date` when requested from the `Date` overload
of [Astronomy.getRiseTransitSet](Astronomy.md#getrisetransitset).

## Type Parameters

### T

`T` = `JulianDate`

## Constructors

### Constructor

> **new RiseTransitSet**\<`T`\>(`rise`, `transit`, `set`): `RiseTransitSet`\<`T`\>

Defined in: [RiseTransitSet.ts:31](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/RiseTransitSet.ts#L31)

Initializes a new instance of the RiseTransitSet class.

#### Parameters

##### rise

`T` \| `null`

The time of rising, or null.

##### transit

`T`

The time of transit.

##### set

`T` \| `null`

The time of setting, or null.

#### Returns

`RiseTransitSet`\<`T`\>

## Properties

### rise

> **rise**: `T` \| `null`

Defined in: [RiseTransitSet.ts:17](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/RiseTransitSet.ts#L17)

The time the body rises above the standard altitude, or null if it does not do so within the day.

---

### set

> **set**: `T` \| `null`

Defined in: [RiseTransitSet.ts:20](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/RiseTransitSet.ts#L20)

The time the body sets below the standard altitude, or null if it does not do so within the day.

---

### transit

> **transit**: `T`

Defined in: [RiseTransitSet.ts:23](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/RiseTransitSet.ts#L23)

The time the body transits the local meridian (upper culmination).
