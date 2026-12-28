/* eslint-disable jsdoc/check-tag-names */
/**
 * This module is for calculating some phenomena related to solar system bodies.
 * It depends on the [ephemerides](https://www.npmjs.com/package/ephemerides) package.
 *
 * ```ts
 * import { Ephem, Ephemerides, JulianDate } from './ephemerides';
 *
 * const date = new JulianDate(2460316, 0.5);
 * const ephemerides = new Ephemerides('441', 'https://example.com/data');
 * const astro = new Astronomy(ephemerides);
 * const place = astro.getGeometricPlace(Ephem.Venus, date);
 * ```
 *
 * The calculations provided should closely agree with the data provided by the
 * [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) system.
 * @module
 */
/* eslint-enable jsdoc/check-tag-names */
import { Ephemerides, Ephem, JulianDate } from '@tsastronomy/ephemerides';
import { TSOFA } from '@tsastro/tsofa';
import { EquatorialCoordinates } from './EquatorialCoordinates';
import { Place } from './Place';
import { RiseTransitSet } from './RiseTransitSet';

export { EquatorialCoordinates, Place, RiseTransitSet };

/**
 * This class implements miscellaneous methods to calculate planetary and solar system phenomena.
 */
export class Astronomy {
  /**
   * Seconds per day.
   */
  dayseconds: number;

  /**
   * Degrees to radians.
   */
  degToRad: number;

  /**
   * Julian Date at the Unix epoch (1970-01-01T00:00:00Z).
   */
  unixEpochJulianDate: number;

  private clight: number;

  private clightkmday: number;

  /**
   * Default cap on refinement passes if the caller does not set one.
   */
  private defaultMaxIterations: number;

  /**
   * Factor for the deflection formula: turns a gravitational parameter in AU^3/day^2 and a
   * separation in km into the dimensionless factor used for calculating deflection.
   */
  private deflectionFactor: number;

  private ephem: Ephemerides;

  /** Below this separation (1e-6 AU) no deflection is applied. */
  private minDeflectDistance: number;

  /**
   * Refinement stops when every correction is at most this many days (~0.86 s).
   */
  private riseTransitSetTolerance: number;

  private twoPi: number;

  /**
   * Initializes a new instance of the Ephemerides class.
   * @param ephem - The implementation of JPL Development Ephemerides to use.
   */
  constructor(ephem: Ephemerides) {
    this.degToRad = TSOFA.DD2R_$LI$();
    this.dayseconds = TSOFA.DAYSEC_$LI$();
    this.clight = ephem.clight / 1000;
    this.clightkmday = this.dayseconds * this.clight;
    this.defaultMaxIterations = 10;
    this.deflectionFactor =
      (2.0 * ephem.au ** 3) / (this.dayseconds ** 2 * this.clight ** 2);
    this.ephem = ephem;
    this.minDeflectDistance = ephem.au * 1e-6;
    this.riseTransitSetTolerance = 1e-5;
    this.twoPi = TSOFA.D2PI_$LI$();
    this.unixEpochJulianDate = 2440587.5;
  }

  /**
   * Convert an equatorial position vector to right ascension and declination. No precession or
   * nutation is applied here; the frame of the result is the frame of the supplied vector
   * (for example, the true equator and equinox of date from {@link getApparentPlace}, or the
   * ICRF/J2000 axes from {@link getAstrometricPlace}).
   * @param position - The three-component position vector to convert.
   * @returns The right ascension (normalized to [0, 2π)) and declination, in radians.
   */
  convertToEquatorialCoordinates(position: number[]): EquatorialCoordinates {
    const { alpha, delta } = TSOFA.jauC2s(position);
    return new EquatorialCoordinates(TSOFA.jauAnp(alpha), delta);
  }

  /**
   * Calculates the UTC Julian Date from a given `Date` object. A `Date` is an absolute
   * UTC instant; this conversion applies no TT or ΔT adjustment. Use
   * {@link utcJulianDateToTt} before passing the result to a method that takes TT/TDB
   * Julian dates.
   * @param date - The UTC date to convert.
   * @returns A `JulianDate` in UTC.
   */
  dateToJulianDate(date: Date): JulianDate {
    const jd =
      date.getTime() / (this.dayseconds * 1000) + this.unixEpochJulianDate;
    const integer = Math.floor(jd);
    return new JulianDate(integer, jd - integer);
  }

  /**
   * Calculate the geocentric apparent position and velocity of a solar system body, corrected for
   * light-time, gravitational deflection and aberration, and rotated by a precession-nutation
   * matrix. By default the result is referred to the true equator and equinox of date using the
   * IAU 2006/2000A matrix (`jauPnm06a`); pass the identity matrix as `precessionNutationMatrix`
   * for the unrotated ICRF/GCRS axes. The velocity is the astrometric relative velocity rotated
   * by the same matrix; the frame rotation-rate term is not added. The Julian date is in
   * Terrestrial Time (TT/TDB); convert a UTC Julian date with {@link utcJulianDateToTt}
   * first.
   * @param body - A target to calculate the position for.
   * @param julianDate - A Julian date in Terrestrial Time (TT/TDB) to calculate the position for.
   * @param deflectingBodies - The solar system bodies to consider for the purposes of gravitational deflection.  Defaults to Sun, Jupiter, Saturn.
   * @param precessionNutationMatrix - The precession-nutation matrix to rotate position and velocity by; defaults to the IAU 2006/2000A matrix (`jauPnm06a`) at `julianDate`.
   * @returns A promise that resolves to a Place in the rotated frame (position in km, velocity in km/s).
   */
  async getApparentPlace(
    body: Ephem,
    julianDate: JulianDate,
    deflectingBodies: Ephem[] = [Ephem.Sun, Ephem.Jupiter, Ephem.Saturn],
    precessionNutationMatrix: number[][] = TSOFA.jauPnm06a(
      julianDate.jd,
      julianDate.offset
    )
  ): Promise<Place> {
    const earth = await this.getEphemeris(Ephem.Earth, julianDate);
    const target = await this.getAstrometricPlace(body, julianDate);

    const deflectors = await Promise.all(
      deflectingBodies.map(async (deflector) => {
        const [place, gm] = await Promise.all([
          this.getEphemeris(deflector, julianDate),
          this.ephem.getGravitationalParameter(deflector),
        ]);
        const relative = TSOFA.jauPmp(place.position, earth.position);
        return {
          gm,
          place,
          distance:
            TSOFA.jauPdp(target.position, relative) / TSOFA.jauPm(relative),
        };
      })
    );
    deflectors.sort((a, b) => b.distance - a.distance);

    let deflected = target.position;
    for (const { gm, place } of deflectors) {
      deflected = this.getPositionCorrectedForGravitationalDeflection(
        deflected,
        earth.position,
        place.position,
        gm
      );
    }

    const targetPosition = this.getPositionCorrectedForAberration(
      deflected,
      earth.velocity
    );

    return new Place(
      TSOFA.jauRxp(precessionNutationMatrix, targetPosition).concat(
        TSOFA.jauRxp(precessionNutationMatrix, target.velocity)
      )
    );
  }

  /**
   * Calculate the astrometric position of a solar system body corrected for light-time by interpolating.
   * The Julian dates are in Terrestrial Time (TT/TDB).
   * @param body - A target to calculate the position for.
   * @param julianDate - A Julian date in Terrestrial Time (TT/TDB) to calculate the position for in order to interpolate.
   * @param previousDate - The julian date used in the last interpolation step.
   * @param originalDate - The original julian date to calulate the position for.
   * @returns A promise that resolves to a Place.
   */
  async getAstrometricPlace(
    body: Ephem,
    julianDate: JulianDate,
    previousDate?: JulianDate,
    originalDate: JulianDate = julianDate
  ): Promise<Place> {
    const earth = await this.getEphemeris(Ephem.Earth, originalDate);

    const target = await this.getEphemeris(body, julianDate);

    const geocentric = TSOFA.jauPmp(target.position, earth.position);

    const lt = TSOFA.jauPm(geocentric) / this.clightkmday;

    const newDate = new JulianDate(originalDate.jd, originalDate.offset - lt);

    // Compare the normalized dates, not the raw offsets. JulianDate folds a negative offset into the
    // integer part (jd - 1, offset + 1), so on any date whose offset is smaller than the light-time
    // in days -- every 12h TT epoch, where offset is 0 -- a comparison of raw offsets sees a
    // difference of about 1 on every pass and the recursion never terminates.
    if (
      previousDate &&
      Math.abs(newDate.jd - previousDate.jd) +
        Math.abs(newDate.offset - previousDate.offset) <
        1e-16
    ) {
      return new Place(
        TSOFA.jauPmp(target.position, earth.position).concat(
          TSOFA.jauPmp(target.velocity, earth.velocity)
        )
      );
    }

    return this.getAstrometricPlace(body, newDate, julianDate, originalDate);
  }

  /**
   * Calculate ephemeris for planetary and solar system phenomena. The Julian date is in
   * Terrestrial Time (TT/TDB).
   * @param body - A target to calculate ephemeris for.
   * @param julianDate - A Julian date in Terrestrial Time (TT/TDB) to calculate the ephemeris for.
   * @returns A promise that resolves to a Place.
   */
  async getEphemeris(body: Ephem, julianDate: JulianDate): Promise<Place> {
    const place = await this.ephem.getEphemeris(body, julianDate);
    return new Place(
      place
        .slice(0, 3)
        .concat(TSOFA.jauSxp(1 / this.dayseconds, place.slice(3)))
    );
  }

  /**
   * Calculate the geometric geocentric position of a solar system body. The Julian date is
   * in Terrestrial Time (TT/TDB).
   * @param body - A target to calculate the position for.
   * @param julianDate - A Julian date in Terrestrial Time (TT/TDB) to calculate the position for.
   * @returns A promise that resolves to a Place.
   */
  async getGeometricPlace(body: Ephem, julianDate: JulianDate): Promise<Place> {
    const earth = await this.getEphemeris(Ephem.Earth, julianDate);
    const target = await this.getEphemeris(body, julianDate);

    return new Place(
      TSOFA.jauPmp(target.position, earth.position).concat(
        TSOFA.jauPmp(target.velocity, earth.velocity)
      )
    );
  }

  /**
   * Calculate the position of a target corrected for stellar aberration.
   * This implementation follows the method used by the
   * [Naval Observatory Vector Astronomy Software (NOVAS)](https://aa.usno.navy.mil/downloads/novas/NOVAS_C3.1_Guide.pdf).
   * @param targetPosition - The position of the target to find the aberration for.
   * @param earthVelocity - The velocity of earth (the observer).
   * @returns An array of position coordinates.
   */
  getPositionCorrectedForAberration(
    targetPosition: number[],
    earthVelocity: number[]
  ): number[] {
    const p1mag = TSOFA.jauPm(targetPosition);
    const vemag = TSOFA.jauPm(earthVelocity);
    const beta = vemag / this.clight;
    const dot = TSOFA.jauPdp(targetPosition, earthVelocity);

    const cosd = dot / (p1mag * vemag);
    const gammai = Math.sqrt(1.0 - beta * beta);
    const p = beta * cosd;
    const q = ((1.0 + p / (1.0 + gammai)) * p1mag) / this.clight;
    const r = 1.0 + p;

    return TSOFA.jauSxp(
      1 / r,
      TSOFA.jauPpp(
        TSOFA.jauSxp(gammai, targetPosition),
        TSOFA.jauSxp(q, earthVelocity)
      )
    );
  }

  /**
   * Calculates the corrected position for the gravitational deflection of light by a gravitating body.
   * This is a port of the method used by NOVAS after Murray (1981), MNRAS 195, 639,
   * and the formulae in section B of the Astronomical Almanac.
   * @param targetPosition - The position of the target relative to the observer.
   * @param observerPosition - The barycentric position of the observer.
   * @param bodyPosition - The barycentric position of the gravitating body.
   * @param gm - The gravitational parameter of the gravitating body, in AU^3/day^2.
   * @returns An array of position coordinates.
   */
  getPositionCorrectedForGravitationalDeflection(
    targetPosition: number[],
    observerPosition: number[],
    bodyPosition: number[],
    gm: number
  ): number[] {
    // Vector from the gravitating body to the observer, and from it to the target.
    const pe = TSOFA.jauPmp(observerPosition, bodyPosition);
    const pq = TSOFA.jauPpp(pe, targetPosition);

    const pmag = TSOFA.jauPm(targetPosition);
    const emag = TSOFA.jauPm(pe);
    const qmag = TSOFA.jauPm(pq);

    // The gravitating body is the observer or the target: nothing to deflect.
    if (emag < this.minDeflectDistance || qmag < this.minDeflectDistance) {
      return targetPosition.slice();
    }

    const phat = TSOFA.jauSxp(1 / pmag, targetPosition);
    const ehat = TSOFA.jauSxp(1 / emag, pe);
    const qhat = TSOFA.jauSxp(1 / qmag, pq);

    const edotp = TSOFA.jauPdp(ehat, phat);
    const pdotq = TSOFA.jauPdp(phat, qhat);
    const qdote = TSOFA.jauPdp(qhat, ehat);

    const fac1 = (gm * this.deflectionFactor) / emag;
    const fac2 = 1.0 + qdote;

    return TSOFA.jauPpp(
      targetPosition,
      TSOFA.jauSxp(
        (pmag * fac1) / fac2,
        TSOFA.jauPmp(TSOFA.jauSxp(pdotq, ehat), TSOFA.jauSxp(edotp, qhat))
      )
    );
  }
  /**
   * Calculate the times at which a solar system body rises, transits and sets at an observer's
   * location in the 24 hours starting at the given Julian date. The method follows Meeus,
   * Astronomical Algorithms chapter 15: apparent right ascension and declination are computed
   * for the previous, current and next day, initial times are estimated from the standard
   * altitude and hour angle, and the times are then refined by interpolating those
   * coordinates and correcting for the altitude (or hour angle, for transit) until every
   * correction is at most 1e-5 days (about 0.86 s) or `maxIterations` passes have run.
   * Times of rising and setting are null when the body does not cross the standard altitude
   * during the day (circumpolar or never rising above it); the transit is always returned.
   * <br><br>
   * <strong>UTC/UT Julian-date exception:</strong> unlike the apparent-place and Moon-phase
   * methods, whose JulianDate inputs and outputs are in Terrestrial Time (TT/TDB), this
   * overload takes and returns Julian dates in UT/UTC, following Meeus's convention. The
   * supplied Julian date sets Earth's rotation (UT) and the nominal daily epochs of the
   * positions (TD); ΔT is applied internally to the position interpolation as Meeus does
   * (n = m + ΔT/86400, with ΔT from TSOFA for the date). For the Moon the default standard
   * altitude uses that day's distance to compute the horizontal parallax (0.7275π - 0.5667°).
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
  async getRiseTransitSet(
    body: Ephem,
    julianDate: JulianDate,
    latitude: number,
    longitude: number,
    standardAltitude?: number,
    maxIterations?: number
  ): Promise<RiseTransitSet<JulianDate>>;
  /**
   * Calculate the rise, transit and set times in the 24 hours starting at the given JavaScript
   * `Date`, returning `Date` instances. A `Date` is an absolute UTC instant, so a Date
   * constructed for local midnight starts the window at local midnight and the results are
   * absolute UTC instants that display in local time; no timezone offset parameter is needed.
   * @param body - A target to calculate the rise, transit and set times for.
   * @param date - The instant at the start of the 24-hour window.
   * @param latitude - The observer's geodetic latitude in degrees, north positive.
   * @param longitude - The observer's geodetic longitude in degrees, east positive.
   * @param standardAltitude - The altitude above which the body is considered to rise and below
   *   which it sets, in degrees. Defaults to -0.8333 for the Sun, a distance-dependent Meeus
   *   parallax altitude for the Moon, and -0.5667 for other bodies.
   * @param maxIterations - The maximum number of refinement passes (default 10). A
   *   non-negative integer; 0 returns the initial estimates without refining them.
   * @returns A promise that resolves to a RiseTransitSet of Dates.
   */
  async getRiseTransitSet(
    body: Ephem,
    date: Date,
    latitude: number,
    longitude: number,
    standardAltitude?: number,
    maxIterations?: number
  ): Promise<RiseTransitSet<Date>>;
  async getRiseTransitSet(
    body: Ephem,
    time: JulianDate | Date,
    latitude: number,
    longitude: number,
    standardAltitude?: number,
    maxIterations?: number
  ): Promise<RiseTransitSet<JulianDate | Date>> {
    if (time instanceof Date) {
      if (Number.isNaN(time.getTime())) {
        throw new RangeError('Invalid date');
      }
      const result = await this.computeRiseTransitSet(
        body,
        this.dateToJulianDate(time),
        latitude,
        longitude,
        standardAltitude,
        maxIterations
      );
      return new RiseTransitSet<Date>(
        result.rise === null ? null : this.julianDateToDate(result.rise),
        this.julianDateToDate(result.transit),
        result.set === null ? null : this.julianDateToDate(result.set)
      );
    }
    return this.computeRiseTransitSet(
      body,
      time,
      latitude,
      longitude,
      standardAltitude,
      maxIterations
    );
  }

  /**
   * Calculates the UTC `Date` from a given `JulianDate` in UTC. This conversion applies no
   * TT or ΔT adjustment; use it for UTC Julian dates (such as rise/transit/set results).
   * @param julianDate - The UTC `JulianDate` to convert.
   * @returns A UTC `Date`.
   */
  julianDateToDate(julianDate: JulianDate): Date {
    return new Date(
      (julianDate.jd - this.unixEpochJulianDate + julianDate.offset) *
        this.dayseconds *
        1000
    );
  }

  /**
   * Convert a UTC Julian Date to Terrestrial Time (within a few ms of TDB), for methods
   * that take TT/TDB Julian dates such as {@link getApparentPlace}. The Date overloads of
   * those methods perform the UTC/TT conversion themselves.
   * @param jd - The UTC Julian Date to convert.
   * @returns The Julian Date in Terrestrial Time.
   */
  utcJulianDateToTt(jd: number): JulianDate {
    const tai = TSOFA.jauUtctai(jd, 0);
    return new JulianDate(
      tai.djm0,
      tai.djm1 + TSOFA.TTMTAI_$LI$() / this.dayseconds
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
    const place = await this.getApparentPlace(body, julianDate);
    return {
      coordinates: this.convertToEquatorialCoordinates(place.position),
      distance: TSOFA.jauPm(place.position),
    };
  }

  private async computeRiseTransitSet(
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

  private defaultStandardAltitude(body: Ephem, distanceKm: number): number {
    if (body === Ephem.Sun) return -0.8333;
    if (body === Ephem.Moon) {
      // Meeus ch. 15: h0 = 0.7275π - 0.5667°, where π is the horizontal parallax in degrees.
      // Using the day's distance gives the parallax-dependent lunar standard altitude instead
      // of a fixed mean value.
      const parallaxDegrees =
        Math.asin(Math.min(1, this.ephem.earthRadius / distanceKm)) /
        this.degToRad;
      return 0.7275 * parallaxDegrees - 0.5667;
    }
    return -0.5667;
  }

  private normalizeDay(fraction: number): number {
    return TSOFA.jauAnp(fraction * this.twoPi) / this.twoPi;
  }
}
