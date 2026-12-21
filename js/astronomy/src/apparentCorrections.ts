import { TSOFA } from '@tsastro/tsofa';

/**
 * Applies the relativistic corrections used to turn an astrometric position into an apparent one.
 */
export class ApparentCorrections {
  private clight: number;

  /**
   * Factor for the deflection formula: turns a gravitational parameter in AU^3/day^2 and a
   * separation in km into the dimensionless factor used for calculating deflection.
   */
  private deflectionFactor: number;

  /** Below this separation (1e-6 AU) no deflection is applied. */
  private minDeflectDistance: number;

  /**
   * Initializes a new instance of the ApparentCorrections class.
   * @param clight - Speed of light in km/s.
   * @param deflectionFactor - Factor for the gravitational deflection formula.
   * @param minDeflectDistance - Minimum separation in km below which deflection is skipped.
   */
  constructor(
    clight: number,
    deflectionFactor: number,
    minDeflectDistance: number
  ) {
    this.clight = clight;
    this.deflectionFactor = deflectionFactor;
    this.minDeflectDistance = minDeflectDistance;
  }

  /**
   * Calculate the position of a target corrected for stellar aberration.
   * This implementation follows the method used by the
   * [Naval Observatory Vector Astronomy Software (NOVAS)](https://aa.usno.navy.mil/downloads/novas/NOVAS_C3.1_Guide.pdf).
   * @param targetPosition - The position of the target to find the aberration for.
   * @param earthVelocity - The velocity of earth (the observer).
   * @returns An array of position coordinates.
   */
  correctForAberration(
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
  correctForGravitationalDeflection(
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
