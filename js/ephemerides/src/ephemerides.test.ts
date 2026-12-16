import { describe, expect, it } from 'vitest';
import { Ephemerides, Ephem, JulianDate } from './ephemerides';
import executeTests from './JPLDETests/common';

executeTests('test');

describe(`Ephemerides.clight`, () => {
  it(`reports m/s both before and after the series is loaded`, async () => {
    const systemUnderTest = new Ephemerides('test', '../../content/');

    expect(systemUnderTest.clight).toBeCloseTo(299792458, 3);

    await systemUnderTest.getEphemeris(
      Ephem.Earth,
      new JulianDate(2448976, 0.5)
    );

    // The DE header stores CLIGHT in km/s. Before this was converted, the getter changed units
    // once the series had loaded, which made the value depend on call order.
    expect(systemUnderTest.clight).toBeCloseTo(299792458, 3);
  });
});
