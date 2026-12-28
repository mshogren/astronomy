import { Ephem, JulianDate } from '@tsastronomy/ephemerides';
import { TSOFA } from '@tsastro/tsofa';
import { positionToEquatorialCoordinates } from './coordinates';
import { EquatorialCoordinates } from './EquatorialCoordinates';
import { Place } from './Place';
import { RiseTransitSet } from './RiseTransitSet';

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

/**
 * Constants and lookups used by the rise/transit/set calculations.
 */
export interface RiseTransitSetOptions {
  /** Seconds per day. */
  dayseconds: number;
  /** Default cap on refinement passes if the caller does not set one. */
  defaultMaxIterations: number;
  /** Degrees to radians. */
  degToRad: number;
  /** Earth equatorial radius in kilometers. */
  getEarthRadius: () => number;
  /** Refinement stops when every correction is at most this many days (~0.86 s). */
  riseTransitSetTolerance: number;
  /** One full turn in radians. */
  twoPi: number;
}

/**
 * Computes rise, transit and set times following Meeus, Astronomical Algorithms chapter 15.
 */
export class RiseTransitSetSolver {
  private dayseconds: number;

  private defaultMaxIterations: number;

  private degToRad: number;

  private getEarthRadius: () => number;

  private provider: ApparentPlaceProvider;

  private riseTransitSetTolerance: number;

  private twoPi: number;

  /**
   * Initializes a new instance of the RiseTransitSetSolver class.
   * @param provider - Source of apparent places for the local apparent positions.
   * @param options - Constants for the calculations.
   */
  constructor(provider: ApparentPlaceProvider, options: RiseTransitSetOptions) {
    this.dayseconds = options.dayseconds;
    this.defaultMaxIterations = options.defaultMaxIterations;
    this.degToRad = options.degToRad;
    this.getEarthRadius = options.getEarthRadius;
    this.provider = provider;
    this.riseTransitSetTolerance = options.riseTransitSetTolerance;
    this.twoPi = options.twoPi;
  }

  /**
   * Calculate the times at which a solar system body rises, transits and sets at an observer's
   * location in the 24 hours starting at the given Julian date. The Julian date is in UT/UTC,
   * matching Meeus's method (see {@link Astronomy.getRiseTransitSet}).
   * @param body - A target to calculate the rise, transit and set times for.
   * @param julianDate - The UT/UTC Julian date at the start of the 24-hour window.
   * @param latitude - The observer's geodetic latitude in degrees, north positive.
   * @param longitude - The observer's geodetic longitude in degrees, east positive.
   * @param standardAltitude - The altitude above which the body is considered to rise and below
   *   which it sets, in degrees. Defaults to -0.8333 for the Sun, a distance-dependent Meeus
   *   parallax altitude for the Moon, and -0.5667 for other bodies.
   * @param maxIterations - The maximum number of refinement passes (default 10). A
   *   non-negative integer; 0 returns the initial estimates without refining them.
   * @returns A promise that resolves to a RiseTransitSet of UT/UTC JulianDates.
   */
  async compute(
    body: Ephem,
    julianDate: JulianDate,
    latitude: number,
    longitude: number,
    standardAltitude?: number,
    maxIterations = this.defaultMaxIterations
  ): Promise<RiseTransitSet<JulianDate>> {
    if (!Number.isInteger(maxIterations) || maxIterations < 0) {
      throw new RangeError('maxIterations must be a non-negative integer');
    }
    const phi = latitude * this.degToRad;
    const lambda = longitude * this.degToRad;

    // Apparent right ascension and declination, in the true equator and equinox of date,
    // at the previous, current and next day (Meeus's interpolation data).
    const previous = (
      await this.apparentEquatorial(
        body,
        new JulianDate(julianDate.jd, julianDate.offset - 1)
      )
    ).coordinates;
    const currentPlace = await this.apparentEquatorial(body, julianDate);
    const current = currentPlace.coordinates;
    const next = (
      await this.apparentEquatorial(
        body,
        new JulianDate(julianDate.jd, julianDate.offset + 1)
      )
    ).coordinates;
    const h0 =
      (standardAltitude ??
        this.defaultStandardAltitude(body, currentPlace.distance)) *
      this.degToRad;

    // Meeus interpolates the 0h TD positions at the TT day fraction n = m + ΔT/86400, where
    // m is the UT fraction of the day and ΔT = TT - UT1. The same julianDate is used for the
    // Earth's rotation (UT) and the positions (TD), so any difference in the TT epochs only
    // enters through this offset.
    const cal = TSOFA.jauJd2cal(julianDate.jd, julianDate.offset);
    const deltaTDays =
      TSOFA.jauDat(cal.iy, cal.im, cal.id, cal.fd) / this.dayseconds;
    const theta0 = TSOFA.jauGst06a(
      julianDate.jd,
      julianDate.offset,
      julianDate.jd,
      julianDate.offset
    );
    const thetaNext = TSOFA.jauGst06a(
      julianDate.jd,
      julianDate.offset + 1,
      julianDate.jd,
      julianDate.offset + 1
    );
    // Rate of increase of apparent sidereal time over the day: one full turn plus the part
    // not wrapped by the angle normalisation.
    const omega = this.twoPi + TSOFA.jauAnp(thetaNext - theta0);

    // Interpolate RA (unwrapped) and dec for a fraction n of the day (Meeus eq. 3.3).
    const interpolate = (
      first: number,
      second: number,
      third: number,
      n: number
    ): number => {
      const a = TSOFA.jauAnpm(second - first);
      const b = TSOFA.jauAnpm(third - second);
      return second + (n * (a + b + n * (b - a))) / 2;
    };

    const cosH0 =
      (Math.sin(h0) - Math.sin(phi) * Math.sin(current.dec)) /
      (Math.cos(phi) * Math.cos(current.dec));
    const crossesHorizon = Math.abs(cosH0) <= 1;
    const H0 = crossesHorizon ? Math.acos(cosH0) : 0;

    // Initial estimates in days after the start of the window (Meeus's m0, m1, m2).
    const m0 = this.normalizeDay((current.ra - theta0 - lambda) / this.twoPi);
    let transitTime = m0;
    let riseTime = this.normalizeDay(m0 - H0 / this.twoPi);
    let setTime = this.normalizeDay(m0 + H0 / this.twoPi);

    // Repeat Meeus's correction procedure until every correction is below the
    // tolerance, capped at maxIterations passes.
    for (let pass = 0; pass < maxIterations; pass++) {
      let largestCorrection = 0;

      const transitRa = interpolate(
        previous.ra,
        current.ra,
        next.ra,
        transitTime + deltaTDays
      );
      const transitH = TSOFA.jauAnpm(
        theta0 + omega * transitTime + lambda - transitRa
      );
      const transitCorrection = -transitH / this.twoPi;
      transitTime += transitCorrection;
      largestCorrection = Math.max(
        largestCorrection,
        Math.abs(transitCorrection)
      );

      if (crossesHorizon) {
        for (const kind of ['rise', 'set'] as const) {
          const m = kind === 'rise' ? riseTime : setTime;
          const n = m + deltaTDays;
          const ra = interpolate(previous.ra, current.ra, next.ra, n);
          const dec = interpolate(previous.dec, current.dec, next.dec, n);
          const H = TSOFA.jauAnpm(theta0 + omega * m + lambda - ra);
          const altitude = Math.asin(
            Math.sin(phi) * Math.sin(dec) +
              Math.cos(phi) * Math.cos(dec) * Math.cos(H)
          );
          const correction =
            (altitude - h0) /
            (this.twoPi * Math.cos(dec) * Math.cos(phi) * Math.sin(H));
          if (kind === 'rise') riseTime += correction;
          else setTime += correction;
          largestCorrection = Math.max(largestCorrection, Math.abs(correction));
        }
      }

      if (largestCorrection <= this.riseTransitSetTolerance) break;
    }

    const timeAt = (m: number): JulianDate =>
      new JulianDate(julianDate.jd, julianDate.offset + m);
    return new RiseTransitSet<JulianDate>(
      crossesHorizon ? timeAt(riseTime) : null,
      timeAt(transitTime),
      crossesHorizon ? timeAt(setTime) : null
    );
  }

  /**
   * The apparent right ascension and declination of a body referred to the true equator and
   * equinox of date, with its apparent distance from the geocenter.
   * @param body - A target to calculate the coordinates for.
   * @param julianDate - A julian date to calculate the coordinates for.
   * @returns The right ascension and declination in radians, and distance in km.
   */
  private async apparentEquatorial(
    body: Ephem,
    julianDate: JulianDate
  ): Promise<{ coordinates: EquatorialCoordinates; distance: number }> {
    const place = await this.provider.getApparentPlace(body, julianDate);
    return {
      coordinates: positionToEquatorialCoordinates(place.position),
      distance: TSOFA.jauPm(place.position),
    };
  }

  private defaultStandardAltitude(body: Ephem, distanceKm: number): number {
    if (body === Ephem.Sun) return -0.8333;
    if (body === Ephem.Moon) {
      // Meeus ch. 15: h0 = 0.7275π - 0.5667°, where π is the horizontal parallax in degrees.
      // Using the day's distance gives the parallax-dependent lunar standard altitude instead
      // of a fixed mean value.
      const parallaxDegrees =
        Math.asin(Math.min(1, this.getEarthRadius() / distanceKm)) /
        this.degToRad;
      return 0.7275 * parallaxDegrees - 0.5667;
    }
    return -0.5667;
  }

  private normalizeDay(fraction: number): number {
    return TSOFA.jauAnp(fraction * this.twoPi) / this.twoPi;
  }
}
