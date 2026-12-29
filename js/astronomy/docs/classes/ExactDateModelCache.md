[**@tsastronomy/astronomy**](../README.md)

---

[@tsastronomy/astronomy](../README.md) / ExactDateModelCache

# Class: ExactDateModelCache

Defined in: [AstronomicalModels.ts:62](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L62)

Caches model calculations by exact Julian dates, with a bounded FIFO cache.

## Implements

- [`AstronomicalModelCache`](../interfaces/AstronomicalModelCache.md)

## Constructors

### Constructor

> **new ExactDateModelCache**(): `ExactDateModelCache`

#### Returns

`ExactDateModelCache`

## Methods

### get()

> **get**\<`T`\>(`key`, `compute`): `T`

Defined in: [AstronomicalModels.ts:72](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L72)

Return a cached value or compute and store it, evicting the oldest entry
when the cache is full.

#### Type Parameters

##### T

`T`

#### Parameters

##### key

`string`

Identifies the value to look up.

##### compute

() => `T`

Computes the value when the key is not cached.

#### Returns

`T`

The cached or newly computed value.

#### Implementation of

[`AstronomicalModelCache`](../interfaces/AstronomicalModelCache.md).[`get`](../interfaces/AstronomicalModelCache.md#get)
