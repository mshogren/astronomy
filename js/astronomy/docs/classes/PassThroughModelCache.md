[**@tsastronomy/astronomy**](../README.md)

---

[@tsastronomy/astronomy](../README.md) / PassThroughModelCache

# Class: PassThroughModelCache

Defined in: [AstronomicalModels.ts:46](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L46)

A cache that never caches or looks up values; it always runs the computation
directly.

## Implements

- [`AstronomicalModelCache`](../interfaces/AstronomicalModelCache.md)

## Constructors

### Constructor

> **new PassThroughModelCache**(): `PassThroughModelCache`

#### Returns

`PassThroughModelCache`

## Methods

### get()

> **get**\<`T`\>(`key`, `compute`): `T`

Defined in: [AstronomicalModels.ts:53](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L53)

Run the computation without caching.

#### Type Parameters

##### T

`T`

#### Parameters

##### key

`string`

Ignored cache key.

##### compute

() => `T`

Computes the value.

#### Returns

`T`

The newly computed value.

#### Implementation of

[`AstronomicalModelCache`](../interfaces/AstronomicalModelCache.md).[`get`](../interfaces/AstronomicalModelCache.md#get)
