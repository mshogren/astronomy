import { describe, expect, it } from 'vitest';
import { EquatorialCoordinates } from './EquatorialCoordinates';
import './equatorialCoordinatesMatcher';

const base = new EquatorialCoordinates(5.518269092713629, -0.3296536817818308);

describe(`toBeCloseToEquatorialCoordinates`, () => {
  it(`passes for identical coordinates`, () => {
    expect(base).toBeCloseToEquatorialCoordinates(base);
  });

  it(`passes inside the tolerance and fails outside it`, () => {
    const within = new EquatorialCoordinates(base.ra + 1e-9, base.dec);
    expect(within).toBeCloseToEquatorialCoordinates(base, 5e-9);

    const outside = new EquatorialCoordinates(base.ra, base.dec + 1e-7);
    expect(() =>
      expect(outside).toBeCloseToEquatorialCoordinates(base, 5e-9)
    ).toThrow(/dec:.*difference/s);
  });

  it(`compares right ascension circularly across 0/2π`, () => {
    const nearZero = new EquatorialCoordinates(1e-10, 0);
    const nearTwoPi = new EquatorialCoordinates(2 * Math.PI - 1e-10, 0);
    expect(nearZero).toBeCloseToEquatorialCoordinates(nearTwoPi, 5e-9);
  });

  it(`rejects anything that is not EquatorialCoordinates`, () => {
    expect(() =>
      expect({ ra: 0, dec: 0 }).toBeCloseToEquatorialCoordinates(base)
    ).toThrow(/expects two EquatorialCoordinates instances/);
  });
});
