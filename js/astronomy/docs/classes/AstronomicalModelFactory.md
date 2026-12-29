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

Defined in: [AstronomicalModels.ts:45](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L45)

Create the IAU 1980-compatible model: IAU 1976 precession and IAU 1980
nutation (`jauPnm80`, `jauNut80`), IAU 1980 mean obliquity (`jauObl80`)
and apparent sidereal time from GMST82 plus the equation of the equinoxes
(`jauGst94`).

#### Returns

[`AstronomicalModel`](../interfaces/AstronomicalModel.md)

A model using the IAU 1976/1980 precession-nutation and GAST94.

---

### iau2000a()

> `static` **iau2000a**(): [`AstronomicalModel`](../interfaces/AstronomicalModel.md)

Defined in: [AstronomicalModels.ts:62](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L62)

Create the IAU 2000A model: `jauPnm00a` precession-nutation, `jauNut00a`
nutation and obliquity (`jauObl80` with the `jauPr00` precession correction
plus the `jauNut00a` obliquity nutation), and `jauGst00a` sidereal time.

#### Returns

[`AstronomicalModel`](../interfaces/AstronomicalModel.md)

A model using the IAU 2000A precession-nutation model.

---

### iau2000b()

> `static` **iau2000b**(): [`AstronomicalModel`](../interfaces/AstronomicalModel.md)

Defined in: [AstronomicalModels.ts:85](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L85)

Create the IAU 2000B model: `jauPnm00b` precession-nutation, `jauNut00b`
nutation and obliquity (`jauObl80` with the `jauPr00` precession correction
plus the `jauNut00b` obliquity nutation), and `jauGst00b` sidereal time.

#### Returns

[`AstronomicalModel`](../interfaces/AstronomicalModel.md)

A model using the IAU 2000B precession-nutation model.

---

### iau2006a()

> `static` **iau2006a**(): [`AstronomicalModel`](../interfaces/AstronomicalModel.md)

Defined in: [AstronomicalModels.ts:103](https://github.com/mshogren/astronomy/blob/main/js/astronomy/src/AstronomicalModels.ts#L103)

Create the IAU 2006/2000A model (the default): `jauPnm06a`
precession-nutation, `jauObl06` with `jauNut06a` nutation, and
`jauGst06a` sidereal time.

#### Returns

[`AstronomicalModel`](../interfaces/AstronomicalModel.md)

A model using the IAU 2006/2000A precession-nutation model.
