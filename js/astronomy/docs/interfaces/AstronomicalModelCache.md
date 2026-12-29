[**@tsastronomy/astronomy**](../README.md)

---

[@tsastronomy/astronomy](../README.md) / AstronomicalModelCache

# Interface: AstronomicalModelCache

Defined in: [AstronomicalModels.ts:32](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L32)

Caches model calculations. Implementations receive a key and a computation
to run on a cache miss.

## Methods

### get()

> **get**\<`T`\>(`key`, `compute`): `T`

Defined in: [AstronomicalModels.ts:39](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L39)

Return the cached value for a key, or compute and cache it.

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
