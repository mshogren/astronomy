import { Ephem, JulianDate } from '@tsastronomy/ephemerides';
import { TSOFA } from '@tsastro/tsofa';
import { ApparentPlaceProvider } from './ApparentPlaceProvider';
import { Place } from './Place';
import {
  AstronomicalModel,
  AstronomicalModelFactory,
} from './AstronomicalModels';

/**
 * Computes Moon phases and illuminated fractions in Terrestrial Time (TT/TDB),
 * following Meeus, Astronomical Algorithms chapters 41 and 49.
 */
export class MoonPhaseSolver {
  private model: AstronomicalModel;

  private provider: ApparentPlaceProvider;

  /**
   * Initializes a new instance of the MoonPhaseSolver class.
   * @param provider - Source of apparent places for the Sun and target body.
   * @param model - The precession-nutation and obliquity model to use; defaults to the IAU 2006/2000A model.
   */
  constructor(provider: ApparentPlaceProvider, model?: AstronomicalModel) {
    this.provider = provider;
    this.model = model ?? AstronomicalModelFactory.iau2006a();
  }

  /**
   * Approximate the next occurrence of a Moon phase after the given TT/TDB Julian date,
   * using the Meeus chapter 49 mean-phase polynomial (constant terms only).
   * @param julianDate - The TT/TDB Julian date after which to find the phase.
   * @param phase - 0 for new moon, 1 for first quarter, 2 for full moon, 3 for last quarter.
   * @returns A Julian Date in Terrestrial Time, to within about a day.
   */
  approximateNextMoonPhase(julianDate: JulianDate, phase: number): JulianDate {
    const start = julianDate.jd + julianDate.offset;
    const k =
      Math.ceil((start - 2451550.09765) / 29.530588853 - phase / 4) + phase / 4;
    const t = k / 1236.85;
    const jd =
      2451550.09765 +
      29.530588853 * k +
      0.0001337 * t * t -
      0.00000015 * t * t * t +
      0.00000000073 * t * t * t * t;
    const integer = Math.floor(jd);
    return new JulianDate(integer, jd - integer);
  }

  /**
   * Calculate the TT/TDB Julian date at which a body reaches a phase (elongation from the
   * Sun of phase * 90°), refining the estimate by quadratic interpolation and Newton steps
   * until the wrapped longitude difference is within 1e-6 radians.
   * @param body - A target body to calculate the phase date for.
   * @param phase - 0 for new, 1 for first quarter, 2 for full, 3 for last quarter.
   * @param julianDate - An estimate of the phase date in TT/TDB.
   * @returns A promise that resolves to the TT/TDB Julian Date of the phase.
   */
  async dateOfPhase(
    body: Ephem,
    phase: number,
    julianDate: JulianDate
  ): Promise<JulianDate> {
    const target = (phase * TSOFA.DPI) / 2;
    let result = julianDate;
    for (let iteration = 0; iteration < 50; iteration += 1) {
      const d = TSOFA.jauAnpm(
        (await this.longitudeDifferenceFromSun(body, result)) - target
      );
      if (Math.abs(d) <= 1e-6) return result;

      // Bracket the root with a half-width chosen from the size of the current residual
      // (in days): powers of ten, at most 10 days.
      const exponent = Math.min(Math.ceil(Math.log10(Math.abs(d))) + 1, 1);
      const tolerance = 10 ** exponent;
      const difference = async (offset: number): Promise<number> =>
        TSOFA.jauAnpm(
          (await this.longitudeDifferenceFromSun(
            body,
            new JulianDate(result.jd, result.offset + offset)
          )) - target
        );
      const [x1, x3] = await Promise.all([
        difference(-tolerance),
        difference(tolerance),
      ]);
      const x2 = d;

      // Newton's method on the quadratic through (-1, x1), (0, x2), (1, x3).
      let n = 0;
      for (let i = 0; i < 20; i += 1) {
        const quadratic = x1 + x3 - 2 * x2;
        const delta =
          -(2 * x2 + n * (x3 - x1 + n * quadratic)) /
          (x3 - x1 + 2 * n * quadratic);
        n += delta;
        if (Math.abs(delta) <= 1e-13) break;
      }
      result = new JulianDate(result.jd, result.offset + n * tolerance);
    }
    return result;
  }

  /**
   * Calculate the illuminated fraction of a body's disc (0 new, 0.5 quarter, 1 full)
   * from the geocentric elongation of the body from the Sun (Meeus chapter 41).
   * @param body - The solar system body to calculate the illuminated fraction for.
   * @param julianDate - A TT/TDB Julian date to calculate the fraction for.
   * @returns A promise that resolves to the illuminated fraction in the range 0 to 1.
   */
  async illuminatedFraction(
    body: Ephem,
    julianDate: JulianDate
  ): Promise<number> {
    const [sunPlace, bodyPlace] = await Promise.all([
      this.getApparentPlace(Ephem.Sun, julianDate),
      this.getApparentPlace(body, julianDate),
    ]);
    const sunDistance = TSOFA.jauPm(sunPlace.position);
    const bodyDistance = TSOFA.jauPm(bodyPlace.position);
    const cosElongation = Math.min(
      1,
      Math.max(
        -1,
        TSOFA.jauPdp(sunPlace.position, bodyPlace.position) /
          (sunDistance * bodyDistance)
      )
    );
    const elongation = Math.acos(cosElongation);
    const phaseAngle = Math.atan2(
      sunDistance * Math.sin(elongation),
      bodyDistance - sunDistance * Math.cos(elongation)
    );
    return (1 + Math.cos(phaseAngle)) / 2;
  }

  private eclipticLongitude(position: number[], obliquity: number): number {
    const [x, y, z] = position;
    return Math.atan2(y * Math.cos(obliquity) + z * Math.sin(obliquity), x);
  }

  private async getApparentPlace(
    body: Ephem,
    julianDate: JulianDate
  ): Promise<Place> {
    return this.provider.getApparentPlace(
      body,
      julianDate,
      this.model.getDeflectingBodies(),
      this.model.getPrecessionNutation(julianDate)
    );
  }

  private async longitudeDifferenceFromSun(
    body: Ephem,
    julianDate: JulianDate
  ): Promise<number> {
    const [sunPlace, bodyPlace] = await Promise.all([
      this.getApparentPlace(Ephem.Sun, julianDate),
      this.getApparentPlace(body, julianDate),
    ]);
    const obliquity = this.model.getObliquity(julianDate);
    return (
      this.eclipticLongitude(bodyPlace.position, obliquity) -
      this.eclipticLongitude(sunPlace.position, obliquity)
    );
  }
}
