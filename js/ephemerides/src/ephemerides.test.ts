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

describe(`getMass`, () => {
  it(`returns masses in solar masses from the header GMs`, async () => {
    const systemUnderTest = new Ephemerides('test', '../../content/');

    expect(await systemUnderTest.getMass(Ephem.Sun)).toBe(1);
    expect(await systemUnderTest.getMass(Ephem.Mercury)).toBeCloseTo(
      1.660120825489089e-7,
      15
    );
    expect(await systemUnderTest.getMass(Ephem.Venus)).toBeCloseTo(
      2.447838287796944e-6,
      15
    );
    expect(await systemUnderTest.getMass(Ephem.Earth)).toBeCloseTo(
      3.003489615465139e-6,
      15
    );
    expect(await systemUnderTest.getMass(Ephem.Moon)).toBeCloseTo(
      3.6943033501098785e-8,
      15
    );
    expect(
      await systemUnderTest.getMass(Ephem.EarthMoonBarycenter)
    ).toBeCloseTo(3.0404326489662376e-6, 15);
    expect(await systemUnderTest.getMass(Ephem.Jupiter)).toBeCloseTo(
      0.0009547919099414246,
      15
    );
    expect(await systemUnderTest.getMass(Ephem.Saturn)).toBeCloseTo(
      0.00028588567002459455,
      15
    );
  });

  it(`rejects bodies without a mass constant`, async () => {
    const systemUnderTest = new Ephemerides('test', '../../content/');

    await expect(
      systemUnderTest.getMass(Ephem.SolarSystemBarycenter)
    ).rejects.toThrow(/No mass constant/);
  });
});
