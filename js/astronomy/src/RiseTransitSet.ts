import { JulianDate } from '@tsastronomy/ephemerides';

/**
 * The times of rising, transit and setting of a solar-system body at an observer's location.
 */
export class RiseTransitSet {
  /** The time the body rises above the standard altitude, or null if it does not do so within the day. */
  rise: JulianDate | null;

  /** The time the body sets below the standard altitude, or null if it does not do so within the day. */
  set: JulianDate | null;

  /** The time the body transits the local meridian (upper culmination). */
  transit: JulianDate;

  /**
   * Initializes a new instance of the RiseTransitSet class.
   * @param rise - The time of rising, or null.
   * @param transit - The time of transit.
   * @param set - The time of setting, or null.
   */
  constructor(
    rise: JulianDate | null,
    transit: JulianDate,
    set: JulianDate | null
  ) {
    this.rise = rise;
    this.transit = transit;
    this.set = set;
  }
}
