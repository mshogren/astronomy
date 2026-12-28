import { TSOFA } from '@tsastro/tsofa';
import { EquatorialCoordinates } from './EquatorialCoordinates';

/**
 * Convert an equatorial position vector to right ascension and declination. No precession or
 * nutation is applied here; the frame of the result is the frame of the supplied vector.
 * @param position - The three-component position vector to convert.
 * @returns The right ascension (normalized to [0, 2π)) and declination, in radians.
 */
export function positionToEquatorialCoordinates(
  position: number[]
): EquatorialCoordinates {
  const { alpha, delta } = TSOFA.jauC2s(position);
  return new EquatorialCoordinates(TSOFA.jauAnp(alpha), delta);
}
