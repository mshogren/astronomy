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
import { Place } from './Place';

export { Place };

/**
 * This class implements miscellaneous methods to calculate planetary and solar system phenomena.
 */
export class Astronomy {
  private clight: number;

  private clightkmday: number;

  private dayseconds: number;

  /**
   * Factor for the deflection formula: turns a gravitational parameter in AU^3/day^2 and a
   * separation in km into the dimensionless factor used for calculating deflection.
   */
  private deflectionFactor: number;

  private ephem: Ephemerides;

  /** Below this separation (1e-6 AU) no deflection is applied. */
  private minDeflectDistance: number;

  /**
   * Initializes a new instance of the Ephemerides class.
   * @param ephem - The implementation of JPL Development Ephemerides to use.
   */
  constructor(ephem: Ephemerides) {
    this.dayseconds = 86400;
    this.ephem = ephem;
    this.clight = ephem.clight / 1000;
    this.clightkmday = this.dayseconds * this.clight;
    this.deflectionFactor =
      (2.0 * ephem.au ** 3) / (this.dayseconds ** 2 * this.clight ** 2);
    this.minDeflectDistance = ephem.au * 1e-6;
  }

  /**
   * Calculate the apparent right ascension and declination of a solar system body referred to the
   * true equator and equinox of date. The position from {@link getApparentPlace} is converted to
   * spherical coordinates; the precession-nutation matrix it carries places it in the true
   * equator and equinox of date.
   * @param body - A target to calculate the position for.
   * @param julianDate - A julian date to calculate the position for.
   * @param deflectingBodies - The solar system bodies to consider for the purposes of gravitational deflection.  Defaults to Sun, Jupiter, Saturn.
   * @param precessionNutationMatrix - The precession-nutation matrix to rotate the position by; defaults to the IAU 2006/2000A matrix (`jauPnm06a`).
   * @returns A promise that resolves to the apparent right ascension and declination, in radians.
   */
  async getApparentEquatorialCoordinates(
    body: Ephem,
    julianDate: JulianDate,
    deflectingBodies?: Ephem[],
    precessionNutationMatrix?: number[][]
  ): Promise<{ dec: number; ra: number }> {
    const place = await this.getApparentPlace(
      body,
      julianDate,
      deflectingBodies,
      precessionNutationMatrix
    );
    const { alpha, delta } = TSOFA.jauC2s(place.position);
    return { dec: delta, ra: TSOFA.jauAnp(alpha) };
  }

  /**
   * Calculate the geocentric apparent position and velocity of a solar system body, corrected for
   * light-time, gravitational deflection and aberration, and rotated by a precession-nutation
   * matrix. By default the result is referred to the true equator and equinox of date using the
   * IAU 2006/2000A matrix (`jauPnm06a`); pass the identity matrix as `precessionNutationMatrix`
   * for the unrotated ICRF/GCRS axes. The velocity is the astrometric relative velocity rotated
   * by the same matrix; the frame rotation-rate term is not added.
   * @param body - A target to calculate the position for.
   * @param julianDate - A julian date to calculate the position for.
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
   * Calculate the astrometric right ascension and declination of a solar system body. The
   * astrometric position from {@link getAstrometricPlace} is already in the International
   * Celestial Reference Frame; it is converted to spherical coordinates without a
   * precession-nutation rotation, so the result is referred to the ICRS/J2000 equator and
   * equinox, not the true equator and equinox of date.
   * @param body - A target to calculate the position for.
   * @param julianDate - A julian date to calculate the position for.
   * @returns A promise that resolves to the astrometric right ascension and declination, in radians.
   */
  async getAstrometricEquatorialCoordinates(
    body: Ephem,
    julianDate: JulianDate
  ): Promise<{ dec: number; ra: number }> {
    const place = await this.getAstrometricPlace(body, julianDate);
    const { alpha, delta } = TSOFA.jauC2s(place.position);
    return { dec: delta, ra: TSOFA.jauAnp(alpha) };
  }

  /**
   * Calculate the astrometric position of a solar system body corrected for light-time by interpolating.
   * @param body - A target to calculate the position for.
   * @param julianDate - A julian date to calculate the position for in order to interpolate.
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
   * Calculate ephemeris for planetary and solar system phenomena.
   * @param body - A target to calculate ephemeris for.
   * @param julianDate - A julian date to calculate the ephemeris for.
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
   * Calculate the geometric geocentric position of a solar system body.
   * @param body - A target to calculate the position for.
   * @param julianDate - A julian date to calculate the position for.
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
}
