import { describe, expect, it } from 'vitest';
import { Ephem, Ephemerides, JulianDate } from '@tsastronomy/ephemerides';
import { TSOFA } from '@tsastro/tsofa';
import { Astronomy, AstronomicalModelFactory } from './astronomy';
import { EquatorialCoordinates } from './EquatorialCoordinates';
import { Place } from './Place';
import type { AstronomicalModel } from './AstronomicalModels';
import './equatorialCoordinatesMatcher';
import './placeMatchers';
import {
  dateToJulianDate,
  unixEpochJulianDate,
  utcJulianDateToTt,
} from './dates';

const ephem = new Ephemerides('test', '../../content/');
const identityMatrix = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

describe(`getGeometricPlace`, () => {
  const systemUnderTest = new Astronomy(ephem);

  // NASA/JPL Horizons API returns
  // X = 9.318212560858807E+07 Y =-8.912901947195560E+07 Z =-4.404616640945074E+07
  // VX= 1.469062506823699E+01 VY= 2.751540946201179E+01 VZ= 1.337558944959914E+01
  // https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=%272%27&OBJ_DATA=%27YES%27&MAKE_EPHEM=%27YES%27&EPHEM_TYPE=%27VECTORS%27&CENTER=%27@399%27&START_TIME=%27JD2448976.5%27&STOP_TIME=%27JD2448976.6%27&STEP_SIZE=%2712%20HOURS%27&VEC_TABLE=%273%27&REF_SYSTEM=%27ICRF%27&REF_PLANE=%27FRAME%27&VEC_CORR=%27NONE%27&CAL_TYPE=%27M%27&OUT_UNITS=%27KM-S%27&VEC_LABELS=%27YES%27&VEC_DELTA_T=%27NO%27
  //
  // SuperNOVAS (using python3 scripts/supernovas_positions.py de441.bsp Venus 2448976.5) returns
  // 93182125.608588070 -89129019.471955597 -44046166.409450740
  // 14.690625068237 27.515409462012 13.375589449599
  it(`gets the geometric place for Venus on December 20, 1992`, async () => {
    const actual = await systemUnderTest.getGeometricPlace(
      Ephem.Venus,
      new JulianDate(2448976, 0.5)
    );
    expect(actual).toEqual(
      new Place([
        93182125.60858807, -89129019.47195554, -44046166.40945074,
        14.690625068236992, 27.515409462011792, 13.375589449599136,
      ])
    );
  });
});

describe(`getAstrometricPlace`, () => {
  const systemUnderTest = new Astronomy(ephem);

  // NASA/JPL Horizons API returns
  // X = 9.318920792516218E+07 Y =-8.914182439061107E+07 Z =-4.405237498622179E+07
  // VX= 1.469522656587233E+01 VY= 2.751758092507149E+01 VZ= 1.337627507102714E+01
  // https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=%272%27&OBJ_DATA=%27YES%27&MAKE_EPHEM=%27YES%27&EPHEM_TYPE=%27VECTORS%27&CENTER=%27@399%27&START_TIME=%27JD2448976.5%27&STOP_TIME=%27JD2448976.6%27&STEP_SIZE=%2712%20HOURS%27&VEC_TABLE=%273%27&REF_SYSTEM=%27ICRF%27&REF_PLANE=%27FRAME%27&VEC_CORR=%27LT%27&CAL_TYPE=%27M%27&OUT_UNITS=%27KM-S%27&VEC_LABELS=%27YES%27&VEC_DELTA_T=%27NO%27
  //
  // SuperNOVAS (using python3 scripts/supernovas_positions.py de441.bsp Venus 2448976.5) returns
  // 93189207.925162211 -89141824.390611097 -44052374.986221805
  // 14.695226565872 27.517580925071 13.376275071027
  it(`gets the astrometric place for Venus on December 20, 1992`, async () => {
    const actual = await systemUnderTest.getAstrometricPlace(
      Ephem.Venus,
      new JulianDate(2448976, 0.5)
    );
    expect(actual).toEqual(
      new Place([
        93189207.92516215, -89141824.39061105, -44052374.986221805,
        14.695226565872332, 27.517580925071492, 13.37627507102714,
      ])
    );
  });

  // A JD-integer date is 12h TT, so the fractional part is 0 and the light-time correction pushes it
  // negative -- the case that used to recurse forever.
  // NASA/JPL Horizons API returns
  // X = 9.254513058455218E+07 Y =-9.032979137843300E+07 Z =-4.462935948005168E+07
  // VX= 1.512449344139305E+01 VY= 2.747768701913245E+01 VZ= 1.333441621242254E+01
  // https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=%272%27&OBJ_DATA=%27YES%27&MAKE_EPHEM=%27YES%27&EPHEM_TYPE=%27VECTORS%27&CENTER=%27@399%27&TLIST=%272448976.0%27&VEC_TABLE=%273%27&REF_SYSTEM=%27ICRF%27&REF_PLANE=%27FRAME%27&VEC_CORR=%27LT%27&CAL_TYPE=%27M%27&OUT_UNITS=%27KM-S%27&VEC_LABELS=%27YES%27&VEC_DELTA_T=%27NO%27
  it(`terminates and matches Horizons on an integer Julian date`, async () => {
    const actual = await systemUnderTest.getAstrometricPlace(
      Ephem.Venus,
      new JulianDate(2448976, 0)
    );
    expect(actual).toEqual(
      new Place([
        92545130.58455238, -90329791.3784334, -44629359.480051875,
        15.124493441393193, 27.477687019132503, 13.334416212422557,
      ])
    );
  });
});

describe(`getApparentPlace`, () => {
  const systemUnderTest = new Astronomy(ephem);

  // NASA/JPL Horizons API returns
  // X = 9.318204236243196E+07 Y =-8.914783724009950E+07 Z =-4.405536480283658E+07
  // VX= 1.469522656587233E+01 VY= 2.751758092507149E+01 VZ= 1.337627507102714E+01
  // https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=%272%27&OBJ_DATA=%27YES%27&MAKE_EPHEM=%27YES%27&EPHEM_TYPE=%27VECTORS%27&CENTER=%27@399%27&START_TIME=%27JD2448976.5%27&STOP_TIME=%27JD2448976.6%27&STEP_SIZE=%2712%20HOURS%27&VEC_TABLE=%273%27&REF_SYSTEM=%27ICRF%27&REF_PLANE=%27FRAME%27&VEC_CORR=%27LT%2BS%27&CAL_TYPE=%27M%27&OUT_UNITS=%27KM-S%27&VEC_LABELS=%27YES%27&VEC_DELTA_T=%27NO%27
  //
  // SuperNOVAS (using python3 scripts/supernovas_positions.py de441.bsp Venus 2448976.5) returns
  // 93182042.362414032 -89147837.240114585 -44055364.802844077
  // 14.695226565872 27.517580925071 13.376275071027
  it(`gets the apparent place without gravitational deflection for Venus on December 20, 1992`, async () => {
    const actual = await systemUnderTest.getApparentPlace(
      Ephem.Venus,
      new JulianDate(2448976, 0.5),
      [],
      identityMatrix
    );
    expect(actual).toEqual(
      new Place([
        93182042.36241399, -89147837.24011457, -44055364.80284409,
        14.695226565872332, 27.517580925071492, 13.37627507102714,
      ])
    );
    expect(actual).toBeCloseToPlace(
      new Place([
        93182042.362414032, -89147837.240114585, -44055364.802844077,
        14.695226565872, 27.517580925071, 13.376275071027,
      ]),
      5e-8
    );
  });

  // Horizons LT+S does not include gravitational deflection, so the
  // reference here is SuperNOVAS, which applies deflection by the Sun, Jupiter and Saturn:
  // python3 scripts/supernovas_positions.py de441.bsp Venus 2448976.5
  // 93182043.565129623 -89147836.177919090 -44055364.408361740
  // 14.695226565872 27.517580925071 13.376275071027
  it(`gets the apparent place for Venus on December 20, 1992`, async () => {
    const actual = await systemUnderTest.getApparentPlace(
      Ephem.Venus,
      new JulianDate(2448976, 0.5),
      [Ephem.Sun, Ephem.Jupiter, Ephem.Saturn],
      identityMatrix
    );
    expect(actual).toBeCloseToPlace(
      new Place([
        93182043.565129623, -89147836.17791909, -44055364.40836174,
        14.695226565872, 27.517580925071, 13.376275071027,
      ]),
      2e-7
    );
  });

  // SuperNOVAS reference at JD 2448976.5 TDB: the full-deflection GCRS apparent vector
  // (place_gcrs / the app_full vector in venus_test_case.json) rotated by SuperNOVAS
  // gcrs_to_tod(), with the astrometric velocity rotated the same way:
  //   position (km)  93019712.466272 -89287694.86911456 -44115141.49341715
  //   velocity (km/s) 14.745131099468537 27.495658660304986 13.366433415889212
  it(`matches SuperNOVAS with gravitational deflection and precession-nutation`, async () => {
    const actual = await systemUnderTest.getApparentPlace(
      Ephem.Venus,
      new JulianDate(2448976, 0.5)
    );
    expect(actual).toBeCloseToPlace(
      new Place([
        93019712.466272, -89287694.86911456, -44115141.49341715,
        14.745131099468537, 27.495658660304986, 13.366433415889212,
      ]),
      { position: 1e-3, velocity: 1e-9 }
    );
  });
});

describe(`convertToEquatorialCoordinates`, () => {
  const systemUnderTest = new Astronomy(ephem);

  // NASA/JPL Horizons API observer table for Venus (299), geocentric (500@399),
  // TLIST=2448976.5 (1992-Dec-20 00:00 UTC), QUANTITIES='2', APPARENT=AIRLESS:
  // RA = 316.173514509 deg, DEC = -18.887764592 deg.
  // https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=%27299%27&EPHEM_TYPE=%27OBSERVER%27&CENTER=%27500@399%27&TLIST=%272448976.5%27&TLIST_TYPE=%27JD%27&QUANTITIES=%272%27&ANG_FORMAT=%27DEG%27&CSV_FORMAT=%27YES%27&OBJ_DATA=%27NO%27&EXTRA_PREC=%27YES%27
  //
  // Horizons notes its apparent RA/Dec uses the EOP-corrected IAU 76/80 frame, whose RA
  // origin is offset -53 mas from the IAU 2006/2000A P&N frame used here; the expected RA
  // adds that 53 mas back. Horizons observer-table times are UTC, so the JulianDate below is
  // 0h UTC converted to TT with TSOFA (TAI-UTC = 27 s, TT-TAI = 32.184 s on this date).
  //
  // SuperNOVAS reference: python3 scripts/supernovas_equatorial_positions.py de441.bsp Venus 2448976.5
  it(`converts the apparent place to true-of-date RA/Dec (Horizons)`, async () => {
    const place = await systemUnderTest.getApparentPlace(
      Ephem.Venus,
      utcJulianDateToTt(new JulianDate(2448976, 0.5))
    );
    const actual = EquatorialCoordinates.fromPosition(place.position);
    const arcsecToRad = TSOFA.DD2R / 3600;
    const expectedRa = 316.173514509 * TSOFA.DD2R + 53 * 1e-3 * arcsecToRad;
    const expectedDec = -18.887764592 * TSOFA.DD2R;
    expect(actual).toBeCloseToEquatorialCoordinates(
      new EquatorialCoordinates(expectedRa, expectedDec),
      5e-9
    );
    expect(actual.ra).toBeGreaterThanOrEqual(0);
    expect(actual.ra).toBeLessThan(TSOFA.D2PI);
  });

  // SuperNOVAS (using python3 scripts/supernovas_equatorial_positions.py de441.bsp Venus 2448976.5) returns
  // RA: 316.17273894 Dec: -18.888011707
  it(`converts the apparent place to true-of-date RA/Dec (SuperNOVAS)`, async () => {
    const place = await systemUnderTest.getApparentPlace(
      Ephem.Venus,
      new JulianDate(2448976, 0.5)
    );
    const actual = EquatorialCoordinates.fromPosition(place.position);
    const expectedRa = 316.17273894 * TSOFA.DD2R;
    const expectedDec = -18.888011707 * TSOFA.DD2R;
    expect(actual).toBeCloseToEquatorialCoordinates(
      new EquatorialCoordinates(expectedRa, expectedDec),
      5e-9
    );
    expect(actual.ra).toBeGreaterThanOrEqual(0);
    expect(actual.ra).toBeLessThan(TSOFA.D2PI);
  });

  // NASA/JPL Horizons API observer table for Venus (299), geocentric (500@399),
  // TLIST=2448976.5 (1992-Dec-20 00:00 UTC), QUANTITIES='1', astrometric RA/Dec in ICRF:
  // RA = 316.272432628 deg, DEC = -18.859875235 deg.
  // https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=%27299%27&EPHEM_TYPE=%27OBSERVER%27&CENTER=%27500@399%27&TLIST=%272448976.5%27&TLIST_TYPE=%27JD%27&QUANTITIES=%271%27&ANG_FORMAT=%27DEG%27&CSV_FORMAT=%27YES%27&OBJ_DATA=%27NO%27&EXTRA_PREC=%27YES%27
  //
  // Horizons observer-table times are UTC, so the JulianDate below is 0h UTC converted to TT
  // with TSOFA (TAI-UTC = 27 s, TT-TAI = 32.184 s on this date). No precession-nutation
  // rotation is applied: the astrometric vector is already ICRF/J2000.
  //
  // SuperNOVAS reference: python3 scripts/supernovas_equatorial_positions.py de441.bsp Venus 2448976.5
  it(`converts the astrometric place to ICRF/J2000 RA/Dec (Horizons)`, async () => {
    const place = await systemUnderTest.getAstrometricPlace(
      Ephem.Venus,
      utcJulianDateToTt(new JulianDate(2448976, 0.5))
    );
    const actual = EquatorialCoordinates.fromPosition(place.position);
    const expectedRa = 316.272432628 * TSOFA.DD2R;
    const expectedDec = -18.859875235 * TSOFA.DD2R;
    expect(actual).toBeCloseToEquatorialCoordinates(
      new EquatorialCoordinates(expectedRa, expectedDec),
      5e-9
    );
    expect(actual.ra).toBeGreaterThanOrEqual(0);
    expect(actual.ra).toBeLessThan(TSOFA.D2PI);
  });

  // SuperNOVAS (using python3 scripts/supernovas_equatorial_positions.py de441.bsp Venus 2448976.5) returns
  // RA: 316.271642647 Dec: -18.860122629
  it(`converts the astrometric place to ICRF/J2000 RA/Dec (SuperNOVAS)`, async () => {
    const place = await systemUnderTest.getAstrometricPlace(
      Ephem.Venus,
      new JulianDate(2448976, 0.5)
    );
    const actual = EquatorialCoordinates.fromPosition(place.position);
    const expectedRa = 316.271642647 * TSOFA.DD2R;
    const expectedDec = -18.860122629 * TSOFA.DD2R;
    expect(actual).toBeCloseToEquatorialCoordinates(
      new EquatorialCoordinates(expectedRa, expectedDec),
      5e-9
    );
    expect(actual.ra).toBeGreaterThanOrEqual(0);
    expect(actual.ra).toBeLessThan(TSOFA.D2PI);
  });
});

describe(`getRiseTransitSet (JulianDate)`, () => {
  const systemUnderTest = new Astronomy(ephem);

  // Meeus, Astronomical Algorithms, chapter 15, example 15.a:
  // Venus on 1988 March 20 at Boston (longitude 71°05' W, latitude 42°20' N).
  it(`matches Meeus's worked example for Venus at Boston`, async () => {
    const start = new JulianDate(2447239, 0.75);
    const { rise, transit, set } = await systemUnderTest.getRiseTransitSet(
      Ephem.Venus,
      start,
      42 + 20 / 60,
      -(71 + 5 / 60)
    );
    expect(rise).not.toBeNull();
    expect(set).not.toBeNull();
    expect(rise!.jd + rise!.offset).toBeCloseTo(2447240.018656, 4);
    expect(transit.jd + transit.offset).toBeCloseTo(2447240.319615, 4);
    expect(set!.jd + set!.offset).toBeCloseTo(2447240.621275, 4);
  });

  // SuperNOVAS reference (scripts/supernovas_rise_set.py) for the Moon on 2026-12-17 at
  // 53.55 N, 113.47 W, using the day's lunar parallax: with distance 391320.56 km the
  // horizontal parallax is 0.933906 deg and Meeus's h0 = 0.7275*pi - 0.5667 = 0.112717 deg;
  // the equivalent topocentric centre threshold is h0 - pi = -0.82119 deg, so:
  //   python3 scripts/supernovas_rise_set.py de441.bsp Moon 2026-12-17 53.55 -113.47 \
  //     --el -0.82119 --no-refraction
  // gives rise 2461392.313256, transit 2461391.556393, set 2461391.817684.
  it(`matches SuperNOVAS for the Moon with distance-dependent parallax and Delta-T`, async () => {
    const start = new JulianDate(2461391, 0.5);
    const actual = await systemUnderTest.getRiseTransitSet(
      Ephem.Moon,
      start,
      53.55,
      -113.47
    );
    expect(actual.rise).not.toBeNull();
    expect(actual.set).not.toBeNull();
    expect(actual.rise!.jd + actual.rise!.offset).toBeCloseTo(
      2461392.313256,
      4
    );
    expect(actual.transit.jd + actual.transit.offset).toBeCloseTo(
      2461391.556393,
      4
    );
    expect(actual.set!.jd + actual.set!.offset).toBeCloseTo(2461391.817684, 4);
  });

  it(`refines the Moon beyond two passes unless maxIterations caps it`, async () => {
    // Yellowknife, 2005-07-04: shallow crossing; two passes leave the set time about
    // 38 s earlier than the converged value.
    const start = new JulianDate(2453555, 0.5);
    const converged = await systemUnderTest.getRiseTransitSet(
      Ephem.Moon,
      start,
      62.453907,
      -114.371624
    );
    const capped = await systemUnderTest.getRiseTransitSet(
      Ephem.Moon,
      start,
      62.453907,
      -114.371624,
      undefined,
      2
    );
    expect(capped.set!.jd + capped.set!.offset).toBeCloseTo(2453555.703618, 4);
    expect(converged.set!.jd + converged.set!.offset).toBeCloseTo(
      2453555.70406,
      4
    );
    expect(
      converged.set!.jd +
        converged.set!.offset -
        (capped.set!.jd + capped.set!.offset)
    ).toBeGreaterThan(30 / 86400);
  });

  it(`rejects a non-integer or negative maxIterations`, async () => {
    const start = new JulianDate(2453555, 0.5);
    await expect(
      systemUnderTest.getRiseTransitSet(
        Ephem.Moon,
        start,
        62,
        -114,
        undefined,
        1.5
      )
    ).rejects.toThrow(RangeError);
    await expect(
      systemUnderTest.getRiseTransitSet(
        Ephem.Moon,
        start,
        62,
        -114,
        undefined,
        -1
      )
    ).rejects.toThrow(RangeError);
  });

  it(`returns null rise and set when the Sun is circumpolar`, async () => {
    const start = new JulianDate(2461212, 0.5);
    const actual = await systemUnderTest.getRiseTransitSet(
      Ephem.Sun,
      start,
      80,
      15
    );
    expect(actual.rise).toBeNull();
    expect(actual.set).toBeNull();
    expect(actual.transit).not.toBeNull();
  });

  it(`returns null rise and set when the Sun never rises`, async () => {
    const start = new JulianDate(2461395, 0.5);
    const actual = await systemUnderTest.getRiseTransitSet(
      Ephem.Sun,
      start,
      80,
      15
    );
    expect(actual.rise).toBeNull();
    expect(actual.set).toBeNull();
    expect(actual.transit).not.toBeNull();
  });
});

describe(`getRiseTransitSet (Date)`, () => {
  const systemUnderTest = new Astronomy(ephem);
  const dateToMs = (jd: number): number =>
    (jd - unixEpochJulianDate) * TSOFA.DAYSEC * 1000;

  it(`matches Meeus's worked example for Venus at Boston`, async () => {
    const start = new Date(dateToMs(2447240.5));
    const actual = await systemUnderTest.getRiseTransitSet(
      Ephem.Venus,
      start,
      42 + 20 / 60,
      -(71 + 5 / 60)
    );
    expect(actual.rise).toBeInstanceOf(Date);
    expect(actual.transit).toBeInstanceOf(Date);
    expect(actual.set).toBeInstanceOf(Date);
    expect(
      Math.abs(actual.rise!.getTime() - dateToMs(2447241.01765833))
    ).toBeLessThan(500);
    expect(
      Math.abs(actual.transit.getTime() - dateToMs(2447241.31979167))
    ).toBeLessThan(500);
    expect(
      Math.abs(actual.set!.getTime() - dateToMs(2447240.62129167))
    ).toBeLessThan(500);
  });

  it(`returns correct rise transit and set times in UTC for the Moon in Edmonton on 2013/3/21`, async () => {
    const start = new Date(Date.UTC(2013, 2, 21, 6));
    const actual = await systemUnderTest.getRiseTransitSet(
      Ephem.Moon,
      start,
      53.5304709,
      -113.455572
    );
    const locale = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Edmonton',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZoneName: 'shortOffset',
    });
    expect(locale.format(actual.rise!)).toEqual('2013-03-21, 13:42:57 GMT-6');
    expect(locale.format(actual.transit)).toEqual('2013-03-21, 21:32:13 GMT-6');
    expect(locale.format(actual.set!)).toEqual('2013-03-21, 04:40:21 GMT-6');
  });

  it(`returns correct rise transit and set times in UTC for the Sun in Edmonton on 2020/1/21`, async () => {
    const start = new Date(Date.UTC(2020, 0, 21, 7));
    const actual = await systemUnderTest.getRiseTransitSet(
      Ephem.Sun,
      start,
      53.5304709,
      -113.455572
    );
    const locale = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Edmonton',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZoneName: 'shortOffset',
    });
    expect(locale.format(actual.rise!)).toEqual('2020-01-21, 08:35:40 GMT-7');
    expect(locale.format(actual.transit)).toEqual('2020-01-21, 12:45:03 GMT-7');
    expect(locale.format(actual.set!)).toEqual('2020-01-21, 16:54:58 GMT-7');
  });

  it(`treats a local-midnight Date as that instant`, async () => {
    // Local midnight at UTC-6 is 06:00 UTC, i.e. JD 2447240.75.
    const localMidnight = new Date(Date.UTC(1988, 2, 20, 6, 0, 0));
    const fromDate = await systemUnderTest.getRiseTransitSet(
      Ephem.Venus,
      localMidnight,
      42 + 20 / 60,
      -(71 + 5 / 60)
    );
    const fromJulianDate = await systemUnderTest.getRiseTransitSet(
      Ephem.Venus,
      new JulianDate(2447240, 0.75),
      42 + 20 / 60,
      -(71 + 5 / 60)
    );
    const toMs = (jd: JulianDate | null): number =>
      jd === null
        ? NaN
        : (jd.jd + jd.offset - unixEpochJulianDate) * TSOFA.DAYSEC * 1000;
    expect(
      Math.abs(fromDate.rise!.getTime() - toMs(fromJulianDate.rise))
    ).toBeLessThan(1);
    expect(
      Math.abs(fromDate.transit.getTime() - toMs(fromJulianDate.transit))
    ).toBeLessThan(1);
    expect(
      Math.abs(fromDate.set!.getTime() - toMs(fromJulianDate.set))
    ).toBeLessThan(1);
  });

  it(`returns null rise and set for a circumpolar body`, async () => {
    const actual = await systemUnderTest.getRiseTransitSet(
      Ephem.Sun,
      new Date(dateToMs(2461212.5)),
      80,
      15
    );
    expect(actual.rise).toBeNull();
    expect(actual.set).toBeNull();
    expect(actual.transit).toBeInstanceOf(Date);
  });

  it(`passes maxIterations through the Date overload`, async () => {
    const start = new Date(Date.UTC(2005, 6, 4));
    const actual = await systemUnderTest.getRiseTransitSet(
      Ephem.Moon,
      start,
      62.453907,
      -114.371624,
      undefined,
      2
    );
    expect(
      Math.abs(actual.set!.getTime() - dateToMs(2453555.703618))
    ).toBeLessThan(500);
  });

  it(`rejects an invalid Date`, async () => {
    await expect(
      systemUnderTest.getRiseTransitSet(
        Ephem.Venus,
        new Date('not a date'),
        42,
        -71
      )
    ).rejects.toThrow(RangeError);
  });
});

describe(`getApproximateDateOfNextMoonPhase`, () => {
  const systemUnderTest = new Astronomy(ephem);
  const ttStart = (date: Date): JulianDate => {
    const utc = dateToJulianDate(date);
    return utcJulianDateToTt(utc);
  };
  const ttToUtcMs = (jd: number, iy: number, im: number, id: number): number =>
    (jd - unixEpochJulianDate) * TSOFA.DAYSEC * 1000 -
    (TSOFA.jauDat(iy, im, id, 0) + TSOFA.TTMTAI_$LI$()) * 1000;

  // Meeus, Astronomical Algorithms, chapter 49, example 49.a: New Moon of 1977 February 18
  // at 3h37m42s TD (JDE 2443192.65118).
  it(`approximates the 1977 February new moon within a day`, () => {
    const date = new Date(Date.UTC(1977, 1, 1));
    const actual = systemUnderTest.getApproximateDateOfNextMoonPhase(
      ttStart(date),
      0
    );
    expect(actual).toBeInstanceOf(JulianDate);
    expect(Math.abs(actual.jd + actual.offset - 2443192.65118)).toBeLessThan(1);

    const actualDate = systemUnderTest.getApproximateDateOfNextMoonPhase(
      date,
      0
    );
    expect(actualDate).toBeInstanceOf(Date);
    expect(
      Math.abs(
        actualDate.getTime() - ttToUtcMs(actual.jd + actual.offset, 1977, 2, 18)
      )
    ).toBeLessThan(2000);
  });

  it(`returns the next occurrence of each phase after the date`, () => {
    const date = new Date(Date.UTC(2026, 11, 21));
    const start = ttStart(date);
    for (const phase of [0, 1, 2, 3]) {
      const actual = systemUnderTest.getApproximateDateOfNextMoonPhase(
        start,
        phase
      );
      expect(actual).toBeInstanceOf(JulianDate);
      const total = actual.jd + actual.offset;
      expect(total).toBeGreaterThan(start.jd + start.offset);
      expect(total - (start.jd + start.offset)).toBeLessThan(30);
      expect(Number.isInteger(actual.jd)).toBe(true);
      expect(actual.offset).toBeGreaterThanOrEqual(0);
      expect(actual.offset).toBeLessThan(1);

      const actualDate = systemUnderTest.getApproximateDateOfNextMoonPhase(
        date,
        phase
      );
      expect(actualDate).toBeInstanceOf(Date);
      expect(actualDate.getTime()).toBeGreaterThan(date.getTime());
      expect(actualDate.getTime() - date.getTime()).toBeLessThan(
        30 * 86400 * 1000
      );
    }
  });

  it(`skips to the next lunation when the date is just after a new moon`, () => {
    const afterNewMoon = new Date(Date.UTC(2027, 0, 8));
    const actual = systemUnderTest.getApproximateDateOfNextMoonPhase(
      afterNewMoon,
      0
    );
    expect(actual).toBeInstanceOf(Date);
    expect(
      (actual.getTime() - afterNewMoon.getTime()) / (86400 * 1000)
    ).toBeGreaterThan(20);
  });

  it(`rejects an invalid Date`, () => {
    expect(() =>
      systemUnderTest.getApproximateDateOfNextMoonPhase(
        new Date('not a date'),
        0
      )
    ).toThrow(RangeError);
  });
});

describe(`getDateOfPhase`, () => {
  const systemUnderTest = new Astronomy(ephem);
  const ttStart = (date: Date): JulianDate => {
    const utc = dateToJulianDate(date);
    return utcJulianDateToTt(utc);
  };

  // Meeus, Astronomical Algorithms, chapter 49, example 49.a: New Moon of 1977 February 18
  // at 3h37m42s TD (JDE 2443192.65118).
  it(`matches Meeus's 1977 February new moon example`, async () => {
    const date = new Date(Date.UTC(1977, 1, 1));
    const estimate = systemUnderTest.getApproximateDateOfNextMoonPhase(
      ttStart(date),
      0
    );
    const actual = await systemUnderTest.getDateOfPhase(
      Ephem.Moon,
      0,
      estimate
    );
    expect(actual).toBeInstanceOf(JulianDate);
    expect(actual.jd + actual.offset).toBeCloseTo(2443192.65118, 4);

    const estimateDate = systemUnderTest.getApproximateDateOfNextMoonPhase(
      date,
      0
    );
    const actualDate = await systemUnderTest.getDateOfPhase(
      Ephem.Moon,
      0,
      estimateDate
    );
    expect(actualDate).toBeInstanceOf(Date);
    const expectedUtcMs =
      (actual.jd + actual.offset - unixEpochJulianDate) * TSOFA.DAYSEC * 1000 -
      (TSOFA.jauDat(1977, 2, 18, 0) + TSOFA.TTMTAI_$LI$()) * 1000;
    expect(Math.abs(actualDate.getTime() - expectedUtcMs)).toBeLessThan(2000);
  });

  // For the next occurrences after 2026 December 21: full moon on December 24, last quarter
  // on December 30, new moon on 2027 January 7, and first quarter on January 15.
  it(`finds the next Moon phases in order with matching illuminated fractions`, async () => {
    const date = new Date(Date.UTC(2026, 11, 21));
    const start = ttStart(date);
    const totals: number[] = [];
    for (const phase of [0, 1, 2, 3]) {
      const estimate = systemUnderTest.getApproximateDateOfNextMoonPhase(
        start,
        phase
      );
      const actual = await systemUnderTest.getDateOfPhase(
        Ephem.Moon,
        phase,
        estimate
      );
      expect(actual).toBeInstanceOf(JulianDate);
      totals.push(actual.jd + actual.offset);
      const fraction = await systemUnderTest.getIlluminatedFraction(
        Ephem.Moon,
        actual
      );
      if (phase === 0) expect(fraction).toBeLessThan(0.01);
      if (phase === 1) expect(fraction).toBeCloseTo(0.5, 2);
      if (phase === 2) expect(fraction).toBeGreaterThan(0.99);
      if (phase === 3) expect(fraction).toBeCloseTo(0.5, 2);
    }
    expect(totals[2]).toBeLessThan(totals[3]);
    expect(totals[3]).toBeLessThan(totals[0]);
    expect(totals[0]).toBeLessThan(totals[1]);

    const estimateDate = systemUnderTest.getApproximateDateOfNextMoonPhase(
      date,
      0
    );
    const actualDate = await systemUnderTest.getDateOfPhase(
      Ephem.Moon,
      0,
      estimateDate
    );
    expect(actualDate).toBeInstanceOf(Date);
    expect(actualDate.getTime()).toBeGreaterThan(date.getTime());
  });

  it(`rejects an invalid Date`, async () => {
    await expect(
      systemUnderTest.getDateOfPhase(Ephem.Moon, 0, new Date('not a date'))
    ).rejects.toThrow(RangeError);
  });
});

describe(`getIlluminatedFraction`, () => {
  const systemUnderTest = new Astronomy(ephem);

  // NASA/JPL Horizons observer table (QUANTITIES=10) at 1992-Dec-20 00:00 UTC:
  // Illu% = 64.66139, S-T-O = 72.9528 degrees.
  it(`matches Horizons for Venus on December 20, 1992`, async () => {
    const actual = await systemUnderTest.getIlluminatedFraction(
      Ephem.Venus,
      utcJulianDateToTt(new JulianDate(2448976, 0.5))
    );
    expect(Math.abs(actual * 100 - 64.66139)).toBeLessThan(0.01);

    const actualDate = await systemUnderTest.getIlluminatedFraction(
      Ephem.Venus,
      new Date(Date.UTC(1992, 11, 20))
    );
    expect(Math.abs(actualDate * 100 - 64.66139)).toBeLessThan(0.01);
  });

  it(`is one for the Sun`, async () => {
    const actual = await systemUnderTest.getIlluminatedFraction(
      Ephem.Sun,
      utcJulianDateToTt(new JulianDate(2448976, 0.5))
    );
    expect(actual).toBeCloseTo(1, 12);

    const actualDate = await systemUnderTest.getIlluminatedFraction(
      Ephem.Sun,
      new Date(Date.UTC(1992, 11, 20))
    );
    expect(actualDate).toBeCloseTo(1, 12);
  });

  it(`rejects an invalid Date`, async () => {
    await expect(
      systemUnderTest.getIlluminatedFraction(
        Ephem.Venus,
        new Date('not a date')
      )
    ).rejects.toThrow(RangeError);
  });
});

describe(`AstronomicalModel selection`, () => {
  it(`uses the configured model's deflecting bodies`, async () => {
    const model = AstronomicalModelFactory.iau2006a([]);
    const julianDate = new JulianDate(2463232, 0.820833);
    const actual = await new Astronomy(ephem, model).getApparentPlace(
      Ephem.Jupiter,
      julianDate
    );
    const expected = await new Astronomy(ephem).getApparentPlace(
      Ephem.Jupiter,
      julianDate,
      []
    );
    expect(actual.position).toEqual(expected.position);
    expect(actual.velocity).toEqual(expected.velocity);
  });

  it(`uses the configured model for getApparentPlace's default matrix`, async () => {
    const base = AstronomicalModelFactory.iau2006a();
    const identityModel: AstronomicalModel = {
      ...base,
      getPrecessionNutation: () => identityMatrix,
    };
    const julianDate = new JulianDate(2448976, 0.5);
    const configured = new Astronomy(ephem, identityModel);
    const actual = await configured.getApparentPlace(Ephem.Venus, julianDate);
    const expected = await new Astronomy(ephem).getApparentPlace(
      Ephem.Venus,
      julianDate,
      undefined,
      identityMatrix
    );
    expect(actual.position).toEqual(expected.position);
    expect(actual.velocity).toEqual(expected.velocity);
  });
});
