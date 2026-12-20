import { describe, expect, it } from 'vitest';
import { Ephem, Ephemerides, JulianDate } from '@tsastronomy/ephemerides';
import { Astronomy } from './astronomy';
import { Place } from './Place';
import './placeMatchers';

describe(`In the browser`, () => {
  const systemUnderTest = new Astronomy(
    new Ephemerides('test', 'http://localhost:8080/')
  );

  it(`gets the apparent place for Venus on December 20, 1992`, async () => {
    const actual = await systemUnderTest.getApparentPlace(
      Ephem.Venus,
      new JulianDate(2448976, 0.5),
      [Ephem.Sun, Ephem.Jupiter, Ephem.Saturn],
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ]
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
