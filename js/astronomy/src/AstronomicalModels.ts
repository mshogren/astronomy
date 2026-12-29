import { TSOFA } from '@tsastro/tsofa';
import { JulianDate } from '@tsastronomy/ephemerides';

/**
 *
 */
export interface AstronomicalModel {
  /**
   *
   */
  getObliquity(julianDate: JulianDate): number;
  /**
   *
   */
  getPrecessionNutation(julianDate: JulianDate): number[][];
  /**
   *
   */
  getSiderealTime(julianDateUT: JulianDate, JulianDateTT: JulianDate): number;
}

export class AstronomicalModelFactory {
  static iau1982(): AstronomicalModel {
    return {
      getObliquity: (julianDate) =>
        TSOFA.jauObl80(julianDate.jd, julianDate.offset) +
        TSOFA.jauNut80(julianDate.jd, julianDate.offset).deps,
      getPrecessionNutation: (julianDate) =>
        TSOFA.jauPnm80(julianDate.jd, julianDate.offset),
      getSiderealTime: (julianDateUT) =>
        TSOFA.jauGmst82(julianDateUT.jd, julianDateUT.offset),
    };
  }
  static iau2000a(): AstronomicalModel {
    return {
      getObliquity: (julianDate) =>
        TSOFA.jauObl80(julianDate.jd, julianDate.offset) +
        TSOFA.jauNut00a(julianDate.jd, julianDate.offset).deps,
      getPrecessionNutation: (julianDate) =>
        TSOFA.jauPnm00a(julianDate.jd, julianDate.offset),
      getSiderealTime: (julianDateUT, julianDateTT) =>
        TSOFA.jauGst00a(
          julianDateUT.jd,
          julianDateUT.offset,
          julianDateTT.jd,
          julianDateTT.offset
        ),
    };
  }
  static iau2000b(): AstronomicalModel {
    return {
      getObliquity: (julianDate) =>
        TSOFA.jauObl80(julianDate.jd, julianDate.offset) +
        TSOFA.jauNut00b(julianDate.jd, julianDate.offset).deps,
      getPrecessionNutation: (julianDate) =>
        TSOFA.jauPnm00b(julianDate.jd, julianDate.offset),
      getSiderealTime: (julianDateUT) =>
        TSOFA.jauGst00b(julianDateUT.jd, julianDateUT.offset),
    };
  }
  static iau2006a(): AstronomicalModel {
    return {
      getObliquity: (julianDate) =>
        TSOFA.jauObl06(julianDate.jd, julianDate.offset) +
        TSOFA.jauNut06a(julianDate.jd, julianDate.offset).deps,
      getPrecessionNutation: (julianDate) =>
        TSOFA.jauPnm06a(julianDate.jd, julianDate.offset),
      getSiderealTime: (julianDateUT, julianDateTT) =>
        TSOFA.jauGst06a(
          julianDateUT.jd,
          julianDateUT.offset,
          julianDateTT.jd,
          julianDateTT.offset
        ),
    };
  }
}
