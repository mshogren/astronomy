import { expect } from 'vitest';
import { EquatorialCoordinates } from './EquatorialCoordinates';

const DEFAULT_TOLERANCE_RADIANS = 5e-9;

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
  actual: number,
  expected: number,
  tolerance: number
): string {
  const difference = Math.abs(actual - expected);
  const resolution = ulp(expected);
  const inUlp =
    difference === 0 ? '0' : (difference / resolution).toPrecision(3);
  return (
    `  ${name}: expected ${expected}, received ${actual}\n` +
    `    difference ${difference.toExponential(3)} rad ` +
    `(${inUlp} ulp), tolerance ${tolerance.toExponential(3)} rad`
  );
}

expect.extend({
  toBeCloseToEquatorialCoordinates(
    received: EquatorialCoordinates,
    expected: EquatorialCoordinates,
    tolerance: number = DEFAULT_TOLERANCE_RADIANS
  ): { message: () => string; pass: boolean } {
    if (
      !(received instanceof EquatorialCoordinates) ||
      !(expected instanceof EquatorialCoordinates)
    ) {
      return {
        message: () =>
          'toBeCloseToEquatorialCoordinates expects two EquatorialCoordinates ' +
          `instances, received ${received?.constructor?.name ?? typeof received} ` +
          `and ${expected?.constructor?.name ?? typeof expected}`,
        pass: false,
      };
    }

    const failures: string[] = [];
    // Compare right ascension as a circular angle so values on either side of 0/2π match.
    const raDifference = Math.abs(
      Math.atan2(
        Math.sin(received.ra - expected.ra),
        Math.cos(received.ra - expected.ra)
      )
    );
    if (!(raDifference <= tolerance)) {
      failures.push(
        describeComponent('ra', received.ra, expected.ra, tolerance).replace(
          /difference .* rad /,
          `difference ${raDifference.toExponential(3)} rad `
        )
      );
    }
    const decDifference = Math.abs(received.dec - expected.dec);
    if (!(decDifference <= tolerance)) {
      failures.push(
        describeComponent('dec', received.dec, expected.dec, tolerance)
      );
    }

    const pass = failures.length === 0;
    return {
      message: () =>
        pass
          ? 'expected EquatorialCoordinates not to be within tolerance, but it is:\n' +
            `  tolerance ${tolerance.toExponential(3)} rad`
          : `EquatorialCoordinates is outside the tolerance:\n${failures.join('\n')}`,
      pass,
    };
  },
});

declare module 'vitest' {
  interface Matchers<R> {
    /**
     * Asserts that two {@link EquatorialCoordinates} agree in right ascension and declination.
     * Right ascension is compared circularly. The tolerance is in radians for each component,
     * defaulting to 5e-9 rad (about 1 mas). See ADR-0010.
     */
    toBeCloseToEquatorialCoordinates(
      expected: EquatorialCoordinates,
      tolerance?: number
    ): R;
  }
}
