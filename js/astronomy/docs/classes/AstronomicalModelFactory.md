[**@tsastronomy/astronomy**](../README.md)

---

[@tsastronomy/astronomy](../README.md) / AstronomicalModelFactory

# Class: AstronomicalModelFactory

Defined in: [AstronomicalModels.ts:37](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L37)

Creates [AstronomicalModel](../interfaces/AstronomicalModel.md) implementations for the supported IAU
precession-nutation, obliquity and sidereal-time models.

## Constructors

### Constructor

> **new AstronomicalModelFactory**(): `AstronomicalModelFactory`

#### Returns

`AstronomicalModelFactory`

## Methods

### iau1980()

> `static` **iau1980**(): [`AstronomicalModel`](../interfaces/AstronomicalModel.md)

Defined in: [AstronomicalModels.ts:44](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L44)

Create the IAU 1980-compatible model: IAU 1976 precession and IAU 1980
nutation (`jauPnm80`, `jauNut80`), IAU 1980 mean obliquity (`jauObl80`)
and GMST82 sidereal time (`jauGmst82`).

#### Returns

[`AstronomicalModel`](../interfaces/AstronomicalModel.md)

A model using the IAU 1976/1980 precession-nutation and GMST82.

---

### iau2000a()

> `static` **iau2000a**(): [`AstronomicalModel`](../interfaces/AstronomicalModel.md)

Defined in: [AstronomicalModels.ts:60](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L60)

Create the IAU 2000A model: `jauPnm00a` precession-nutation, `jauNut00a`
nutation on IAU 1980 mean obliquity, and `jauGst00a` sidereal time.

#### Returns

[`AstronomicalModel`](../interfaces/AstronomicalModel.md)

A model using the IAU 2000A precession-nutation model.

---

### iau2000b()

> `static` **iau2000b**(): [`AstronomicalModel`](../interfaces/AstronomicalModel.md)

Defined in: [AstronomicalModels.ts:82](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L82)

Create the IAU 2000B model: `jauPnm00b` precession-nutation, `jauNut00b`
nutation on IAU 1980 mean obliquity, and `jauGst00b` sidereal time.

#### Returns

[`AstronomicalModel`](../interfaces/AstronomicalModel.md)

A model using the IAU 2000B precession-nutation model.

---

### iau2006a()

> `static` **iau2006a**(): [`AstronomicalModel`](../interfaces/AstronomicalModel.md)

Defined in: [AstronomicalModels.ts:100](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L100)

Create the IAU 2006/2000A model (the default): `jauPnm06a`
precession-nutation, `jauObl06` with `jauNut06a` nutation, and
`jauGst06a` sidereal time.

#### Returns

[`AstronomicalModel`](../interfaces/AstronomicalModel.md)

A model using the IAU 2006/2000A precession-nutation model.
