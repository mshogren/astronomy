import { Ephem, JulianDate } from '@tsastronomy/ephemerides';
import { TSOFA } from '@tsastro/tsofa';
import { EquatorialCoordinates } from './EquatorialCoordinates';
import { ApparentPlaceProvider } from './ApparentPlaceProvider';
import {
  AstronomicalModel,
  AstronomicalModelFactory,
} from './AstronomicalModels';

/**
 * The times of rising, transit and setting of a solar-system body at an observer's location.
 * The time type is `JulianDate` by default, or `Date` when requested from the `Date` overload
 * of {@link Astronomy.getRiseTransitSet}.
 */
export class RiseTransitSet<T = JulianDate> {
  /** The time the body rises above the standard altitude, or null if it does not do so within the day. */
  rise: T | null;

  /** The time the body sets below the standard altitude, or null if it does not do so within the day. */
  set: T | null;

  /** The time the body transits the local meridian (upper culmination). */
  transit: T;

  /**
   * Initializes a new instance of the RiseTransitSet class.
   * @param rise - The time of rising, or null.
   * @param transit - The time of transit.
   * @param set - The time of setting, or null.
   */
  constructor(rise: T | null, transit: T, set: T | null) {
    this.rise = rise;
    this.transit = transit;
    this.set = set;
  }
}

/**
 * Computes rise, transit and set times following Meeus, Astronomical Algorithms chapter 15.
 */
export class RiseTransitSetSolver {
  private defaultMaxIterations: number;

  private earthRadius: number;

  private model: AstronomicalModel;

  private provider: ApparentPlaceProvider;

  private riseTransitSetTolerance: number;

  /**
   * Initializes a new instance of the RiseTransitSetSolver class.
   * @param provider - Source of apparent places for the local apparent positions.
   * @param earthRadius - The Earth's radius in kilometres.
   * @param model - The precession-nutation and sidereal-time model to use; defaults to the IAU 2006/2000A model.
   */
  constructor(
    provider: ApparentPlaceProvider,
    earthRadius: number,
    model?: AstronomicalModel
  ) {
    this.defaultMaxIterations = 10;
    this.earthRadius = earthRadius;
    this.provider = provider;
    this.riseTransitSetTolerance = 1e-6;
    this.model = model ?? AstronomicalModelFactory.iau2006a();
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
    const phi = latitude * TSOFA.DD2R;
    const lambda = longitude * TSOFA.DD2R;

    // Apparent right ascension and declination, in the true equator and equinox of date,
    // at the previous, current and next day (Meeus's interpolation data).
    const [previousPlace, currentPlace, nextPlace] = await Promise.all([
      this.apparentEquatorial(
        body,
        new JulianDate(julianDate.jd, julianDate.offset - 1)
      ),
      this.apparentEquatorial(body, julianDate),
      this.apparentEquatorial(
        body,
        new JulianDate(julianDate.jd, julianDate.offset + 1)
      ),
    ]);
    const previous = previousPlace.coordinates;
    const current = currentPlace.coordinates;
    const next = nextPlace.coordinates;
    const h0 =
      (standardAltitude ??
        this.defaultStandardAltitude(body, currentPlace.distance)) * TSOFA.DD2R;

    // Meeus interpolates the 0h TD positions at the TT day fraction n = m + ΔT/86400, where
    // m is the UT fraction of the day and ΔT = TT - UT1. The same julianDate is used for the
    // Earth's rotation (UT) and the positions (TD), so any difference in the TT epochs only
    // enters through this offset.
    const cal = TSOFA.jauJd2cal(julianDate.jd, julianDate.offset);
    const deltaTDays =
      TSOFA.jauDat(cal.iy, cal.im, cal.id, cal.fd) / TSOFA.DAYSEC;
    const theta0 = this.model.getSiderealTime(julianDate, julianDate);
    const julianDateNext = new JulianDate(julianDate.jd, julianDate.offset + 1);
    const thetaNext = this.model.getSiderealTime(
      julianDateNext,
      julianDateNext
    );
    // Rate of increase of apparent sidereal time over the day: one full turn plus the part
    // not wrapped by the angle normalisation.
    const omega = TSOFA.D2PI + TSOFA.jauAnp(thetaNext - theta0);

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
    const m0 = this.normalizeDay((current.ra - theta0 - lambda) / TSOFA.D2PI);
    let transitTime = m0;
    let riseTime = this.normalizeDay(m0 - H0 / TSOFA.D2PI);
    let setTime = this.normalizeDay(m0 + H0 / TSOFA.D2PI);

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
      const transitCorrection = -transitH / TSOFA.D2PI;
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
            (TSOFA.D2PI * Math.cos(dec) * Math.cos(phi) * Math.sin(H));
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
    const place = await this.provider.getApparentPlace(
      body,
      julianDate,
      this.model.getDeflectingBodies(),
      this.model.getPrecessionNutation(julianDate)
    );
    return {
      coordinates: EquatorialCoordinates.fromPosition(place.position),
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
        Math.asin(Math.min(1, this.earthRadius / distanceKm)) / TSOFA.DD2R;
      return 0.7275 * parallaxDegrees - 0.5667;
    }
    return -0.5667;
  }

  private normalizeDay(fraction: number): number {
    return TSOFA.jauAnp(fraction * TSOFA.D2PI) / TSOFA.D2PI;
  }
}
