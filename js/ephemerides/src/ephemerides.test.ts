import { describe, expect, it } from 'vitest';
import { Ephemerides, Ephem, JulianDate } from './ephemerides';
import executeTests from './JPLDETests/common';

executeTests('test');

describe(`clight`, () => {
  it(`reports m/s both before and after the series is loaded`, async () => {
    const systemUnderTest = new Ephemerides('test', '../../content/');

    expect(systemUnderTest.clight).toBeCloseTo(299792458, 3);

    await systemUnderTest.getEphemeris(
      Ephem.Earth,
      new JulianDate(2448976, 0.5)
    );

    expect(systemUnderTest.clight).toBeCloseTo(299792458, 3);
  });
});

describe(`earthRadius`, () => {
  it(`reports the equatorial radius in km both before and after the series is loaded`, async () => {
    const systemUnderTest = new Ephemerides('test', '../../content/');

    expect(systemUnderTest.earthRadius).toBe(6378.1366);

    await systemUnderTest.getEphemeris(
      Ephem.Earth,
      new JulianDate(2448976, 0.5)
    );

    expect(systemUnderTest.earthRadius).toBe(6378.1366);
  });
});
