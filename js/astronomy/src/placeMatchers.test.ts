import { describe, expect, it } from 'vitest';
import { Place } from './Place';
import './placeMatchers';

const base = new Place([
  93182043.5651297, -89147836.17791899, -44055364.4083617, 14.695226565872332,
  27.517580925071492, 13.37627507102714,
]);

describe(`toBeCloseToPlace`, () => {
  it(`passes for an identical Place`, () => {
    expect(base).toBeCloseToPlace(base);
  });

  it(`passes inside the position tolerance and fails outside it`, () => {
    const within = new Place([
      base.position[0] + 1e-4,
      base.position[1],
      base.position[2],
      ...base.velocity,
    ]);
    expect(within).toBeCloseToPlace(base, { position: 1e-3 });

    const outside = new Place([
      base.position[0] + 1e-2,
      base.position[1],
      base.position[2],
      ...base.velocity,
    ]);
    expect(() =>
      expect(outside).toBeCloseToPlace(base, { position: 1e-3 })
    ).toThrow(/position\[0\].*difference/s);
  });

  it(`leaves velocity unchecked unless a tolerance is given`, () => {
    const drifted = new Place([
      ...base.position,
      base.velocity[0] + 1,
      base.velocity[1],
      base.velocity[2],
    ]);
    expect(drifted).toBeCloseToPlace(base, { position: 1e-3 });
    expect(() =>
      expect(drifted).toBeCloseToPlace(base, { position: 1e-3, velocity: 1e-6 })
    ).toThrow(/velocity\[0\]/);
  });

  it(`reports the difference in ulp`, () => {
    const oneUlpOff = new Place([
      base.position[0] + 2 ** (26 - 52),
      base.position[1],
      base.position[2],
      ...base.velocity,
    ]);
    expect(() =>
      expect(oneUlpOff).toBeCloseToPlace(base, { position: 0 })
    ).toThrow(/\(1\.00 ulp\)/);
  });

  it(`rejects anything that is not a Place`, () => {
    // deliberately not a Place, to check the guard
    expect(() => expect({ position: [] }).toBeCloseToPlace(base)).toThrow(
      /expects two Place instances/
    );
  });
});
