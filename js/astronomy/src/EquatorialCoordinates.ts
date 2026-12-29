import { TSOFA } from '@tsastro/tsofa';

/**
 * This class defines a structure for accessing equatorial coordinates.
 */
export class EquatorialCoordinates {
  /**
   * The declination in radians.
   */
  dec: number;

  /**
   * The right ascension in radians, normalized to [0, 2π).
   */
  ra: number;

  /**
   * Initializes a new instance of the EquatorialCoordinates class.
   * @param ra - The right ascension in radians.
   * @param dec - The declination in radians.
   */
  constructor(ra: number, dec: number) {
    this.ra = ra;
    this.dec = dec;
  }

  /**
   * Convert an equatorial position vector to right ascension and declination. No precession or
   * nutation is applied here; the frame of the result is the frame of the supplied vector.
   * @param position - The three-component position vector to convert.
   * @returns The right ascension (normalized to [0, 2π)) and declination, in radians.
   */
  static fromPosition(position: number[]): EquatorialCoordinates {
    const { alpha, delta } = TSOFA.jauC2s(position);
    return new EquatorialCoordinates(TSOFA.jauAnp(alpha), delta);
  }
}
