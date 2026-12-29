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
   * @returns A promise that resolves to the apparent place.
   */
  getApparentPlace(body: Ephem, julianDate: JulianDate): Promise<Place>;
}
