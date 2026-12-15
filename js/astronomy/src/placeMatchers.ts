import { expect } from 'vitest';
import { Place } from './Place';

/**
 * How close two {@link Place} values must be for `toBeCloseToPlace` to pass.
 * Both tolerances are absolute and carry the unit of the quantity they apply to.
 */
export interface PlaceTolerance {
  /** Allowed difference in each position component, in km. */
  position?: number;
  /** Allowed difference in each velocity component, in km/s. Omit to leave velocity unchecked. */
  velocity?: number;
}

const DEFAULT_POSITION_TOLERANCE_KM = 1e-3;

/**
 * The gap between two consecutive doubles at the magnitude of a value — the resolution of the
 * number itself. Reporting a difference in ulp says how much of the result is arithmetic and how
 * much is a real disagreement, which a bare difference cannot. See ADR-0010.
 * @param value - The number whose resolution is wanted.
 * @returns The size of one unit in the last place at that magnitude.
 */
function ulp(value: number): number {
  const magnitude = Math.abs(value);
  if (magnitude === 0) return Number.MIN_VALUE;
  const exponent = Math.floor(Math.log2(magnitude));
  return 2 ** (exponent - 52);
}

function describeComponent(
  name: string,
  index: number,
  actual: number,
  expected: number,
  tolerance: number,
  unit: string
): string {
  const difference = Math.abs(actual - expected);
  const resolution = ulp(expected);
  const inUlp =
    difference === 0 ? '0' : (difference / resolution).toPrecision(3);
  return (
    `  ${name}[${index}]: expected ${expected}, received ${actual}\n` +
    `    difference ${difference.toExponential(3)} ${unit} ` +
    `(${inUlp} ulp), tolerance ${tolerance.toExponential(3)} ${unit}`
  );
}

expect.extend({
  toBeCloseToPlace(
    received: Place,
    expected: Place,
    tolerance: number | PlaceTolerance = {}
  ): { message: () => string; pass: boolean } {
    const options: PlaceTolerance =
      typeof tolerance === 'number' ? { position: tolerance } : tolerance;
    const positionTolerance = options.position ?? DEFAULT_POSITION_TOLERANCE_KM;

    if (!(received instanceof Place) || !(expected instanceof Place)) {
      return {
        message: () =>
          'toBeCloseToPlace expects two Place instances, received ' +
          `${received?.constructor?.name ?? typeof received} and ` +
          `${expected?.constructor?.name ?? typeof expected}`,
        pass: false,
      };
    }

    const failures: string[] = [];
    const check = (
      name: 'position' | 'velocity',
      unit: string,
      allowed: number | undefined
    ): void => {
      if (allowed === undefined) return;
      const actual = received[name];
      const wanted = expected[name];
      if (actual.length !== wanted.length) {
        failures.push(
          `  ${name}: expected ${wanted.length} components, received ${actual.length}`
        );
        return;
      }
      for (let i = 0; i < wanted.length; i++) {
        if (!(Math.abs(actual[i] - wanted[i]) <= allowed)) {
          failures.push(
            describeComponent(name, i, actual[i], wanted[i], allowed, unit)
          );
        }
      }
    };

    check('position', 'km', positionTolerance);
    check('velocity', 'km/s', options.velocity);

    const pass = failures.length === 0;
    return {
      message: () =>
        pass
          ? `expected Place not to be within tolerance, but it is:\n` +
            `  position tolerance ${positionTolerance.toExponential(3)} km` +
            (options.velocity !== undefined
              ? `, velocity tolerance ${options.velocity.toExponential(3)} km/s`
              : '')
          : `Place is outside the tolerance:\n${failures.join('\n')}`,
      pass,
    };
  },
});

declare module 'vitest' {
  interface Assertion {
    /**
     * Asserts that a {@link Place} matches another within an absolute tolerance, comparing
     * position in km and, when given, velocity in km/s. Differences are reported in km and in
     * ulp, so a failure shows whether it is arithmetic or a real disagreement. See ADR-0010.
     */
    toBeCloseToPlace(
      expected: Place,
      tolerance?: number | PlaceTolerance
    ): void;
  }
  interface AsymmetricMatchersContaining {
    toBeCloseToPlace(
      expected: Place,
      tolerance?: number | PlaceTolerance
    ): void;
  }
}
