[**@tsastronomy/astronomy**](../README.md)

---

[@tsastronomy/astronomy](../README.md) / AstronomicalModelFactory

# Class: AstronomicalModelFactory

Defined in: [AstronomicalModels.ts:124](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L124)

Creates [AstronomicalModel](../interfaces/AstronomicalModel.md) implementations for the supported IAU
precession-nutation, obliquity and sidereal-time models.

## Constructors

### Constructor

> **new AstronomicalModelFactory**(): `AstronomicalModelFactory`

#### Returns

`AstronomicalModelFactory`

## Methods

### iau1980()

> `static` **iau1980**(`deflectingBodies?`, `cache?`): [`AstronomicalModel`](../interfaces/AstronomicalModel.md)

Defined in: [AstronomicalModels.ts:134](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L134)

Create the legacy IAU model: IAU 1976 precession and IAU 1980 nutation
(`jauPnm80`, `jauNut80`), obliquity from IAU 1980 mean obliquity plus the
`jauNut80` nutation (`jauObl80` + `jauNut80`), and apparent sidereal time
from `jauGst94`.

#### Parameters

##### deflectingBodies?

readonly `Ephem`[]

The solar system bodies to consider for the purposes of gravitational deflection. Defaults to Sun, Jupiter, Saturn.

##### cache?

[`AstronomicalModelCache`](../interfaces/AstronomicalModelCache.md) = `passThroughModelCache`

Optional cache for repeated exact-date calculations; defaults to no caching. Pass an [ExactDateModelCache](ExactDateModelCache.md) to enable memoization.

#### Returns

[`AstronomicalModel`](../interfaces/AstronomicalModel.md)

A model using IAU 1976 precession, IAU 1980 nutation and `jauGst94`.

---

### iau2000a()

> `static` **iau2000a**(`deflectingBodies?`, `cache?`): [`AstronomicalModel`](../interfaces/AstronomicalModel.md)

Defined in: [AstronomicalModels.ts:171](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L171)

Create the IAU 2000A model: `jauPnm00a` precession-nutation, `jauNut00a`
nutation and obliquity (`jauObl80` with the `jauPr00` precession correction
plus the `jauNut00a` obliquity nutation), and `jauGst00a` sidereal time.

#### Parameters

##### deflectingBodies?

readonly `Ephem`[]

The solar system bodies to consider for the purposes of gravitational deflection. Defaults to Sun, Jupiter, Saturn.

##### cache?

[`AstronomicalModelCache`](../interfaces/AstronomicalModelCache.md) = `passThroughModelCache`

Optional cache for repeated exact-date calculations; defaults to no caching. Pass an [ExactDateModelCache](ExactDateModelCache.md) to enable memoization.

#### Returns

[`AstronomicalModel`](../interfaces/AstronomicalModel.md)

A model using the IAU 2000A precession-nutation model.

---

### iau2000b()

> `static` **iau2000b**(`deflectingBodies?`, `cache?`): [`AstronomicalModel`](../interfaces/AstronomicalModel.md)

Defined in: [AstronomicalModels.ts:217](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L217)

Create the IAU 2000B model: `jauPnm00b` precession-nutation, `jauNut00b`
nutation and obliquity (`jauObl80` with the `jauPr00` precession correction
plus the `jauNut00b` obliquity nutation), and `jauGst00b` sidereal time.

#### Parameters

##### deflectingBodies?

readonly `Ephem`[]

The solar system bodies to consider for the purposes of gravitational deflection. Defaults to Sun, Jupiter, Saturn.

##### cache?

[`AstronomicalModelCache`](../interfaces/AstronomicalModelCache.md) = `passThroughModelCache`

Optional cache for repeated exact-date calculations; defaults to no caching. Pass an [ExactDateModelCache](ExactDateModelCache.md) to enable memoization.

#### Returns

[`AstronomicalModel`](../interfaces/AstronomicalModel.md)

A model using the IAU 2000B precession-nutation model.

---

### iau2006a()

> `static` **iau2006a**(`deflectingBodies?`, `cache?`): [`AstronomicalModel`](../interfaces/AstronomicalModel.md)

Defined in: [AstronomicalModels.ts:256](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L256)

Create the IAU 2006/2000A model (the default): `jauPnm06a`
precession-nutation, `jauObl06` with `jauNut06a` nutation, and
`jauGst06a` sidereal time.

#### Parameters

##### deflectingBodies?

readonly `Ephem`[]

The solar system bodies to consider for the purposes of gravitational deflection. Defaults to Sun, Jupiter, Saturn.

##### cache?

[`AstronomicalModelCache`](../interfaces/AstronomicalModelCache.md) = `passThroughModelCache`

Optional cache for repeated exact-date calculations; defaults to no caching. Pass an [ExactDateModelCache](ExactDateModelCache.md) to enable memoization.

#### Returns

[`AstronomicalModel`](../interfaces/AstronomicalModel.md)

A model using the IAU 2006/2000A precession-nutation model.
