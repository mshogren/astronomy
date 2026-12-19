import { describe, expect, it } from 'vitest';
import { Ephem, Ephemerides, JulianDate } from '@tsastronomy/ephemerides';
import { Astronomy } from './astronomy';
import { Place } from './Place';
import './placeMatchers';

const ephem = new Ephemerides('test', '../../content/');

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
      []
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
      new JulianDate(2448976, 0.5)
    );
    expect(actual).toBeCloseToPlace(
      new Place([
        93182043.565129623, -89147836.17791909, -44055364.40836174,
        14.695226565872, 27.517580925071, 13.376275071027,
      ]),
      2e-7
    );
  });
});

describe(`getRiseTransitSet`, () => {
  const systemUnderTest = new Astronomy(ephem);

  // Meeus, Astronomical Algorithms, chapter 15, example 15.a:
  // Venus on 1988 March 20 at Boston (longitude 71°05' W, latitude 42°20' N).
  it(`matches Meeus's worked example for Venus at Boston`, async () => {
    const start = new JulianDate(2447240, 0.5);
    const actual = await systemUnderTest.getRiseTransitSet(
      Ephem.Venus,
      start,
      42 + 20 / 60,
      -(71 + 5 / 60)
    );
    expect(actual.rise).not.toBeNull();
    expect(actual.set).not.toBeNull();
    expect(actual.rise!.jd + actual.rise!.offset).toBeCloseTo(
      2447241.01765833,
      4
    );
    expect(actual.transit.jd + actual.transit.offset).toBeCloseTo(
      2447241.31979167,
      4
    );
    expect(actual.set!.jd + actual.set!.offset).toBeCloseTo(
      2447240.62129167,
      4
    );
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
