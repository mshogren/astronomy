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
}
