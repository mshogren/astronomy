import { Ephem, JulianDate } from '@tsastronomy/ephemerides';
import { Place } from './Place';

/**
 * Provides apparent places for the solver; implemented by Astronomy.
 */
export interface ApparentPlaceProvider {
  /**
   * Get the apparent place of a body at a Julian date.
   * @param body - The target body.
   * @param julianDate - The Julian date to calculate the place for.
   * @param deflectingBodies - The solar system bodies to consider for the purposes of gravitational deflection; the standard models default to Sun, Jupiter, Saturn.
   * @param precessionNutationMatrix - The precession-nutation matrix to rotate position and velocity by; defaults to the configured model's matrix at `julianDate` (IAU 2006/2000A by default).
   * @returns A promise that resolves to the apparent place.
   */
  getApparentPlace(
    body: Ephem,
    julianDate: JulianDate,
    deflectingBodies: Ephem[],
    precessionNutationMatrix: number[][]
  ): Promise<Place>;
}
