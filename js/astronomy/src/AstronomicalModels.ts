import { TSOFA } from '@tsastro/tsofa';
import { Ephem, JulianDate } from '@tsastronomy/ephemerides';

const defaultDeflectingBodies: readonly Ephem[] = Object.freeze([
  Ephem.Sun,
  Ephem.Jupiter,
  Ephem.Saturn,
]);

const CACHE_MAX_ENTRIES = 512;

function dateKey(julianDate: JulianDate): string {
  return `${julianDate.jd},${julianDate.offset}`;
}

function cacheSet<T>(cache: Map<string, T>, key: string, value: T): void {
  if (cache.size >= CACHE_MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, value);
}

function cachedByDate<T>(
  compute: (julianDate: JulianDate) => T,
  copy?: (value: T) => T
): (julianDate: JulianDate) => T {
  const cache = new Map<string, T>();
  return (julianDate) => {
    const key = dateKey(julianDate);
    if (cache.has(key)) {
      const value = cache.get(key) as T;
      return copy ? copy(value) : value;
    }
    const value = compute(julianDate);
    cacheSet(cache, key, value);
    return copy ? copy(value) : value;
  };
}

function cachedByPair<T>(
  compute: (julianDateUT: JulianDate, julianDateTT: JulianDate) => T
): (julianDateUT: JulianDate, julianDateTT: JulianDate) => T {
  const cache = new Map<string, T>();
  return (julianDateUT, julianDateTT) => {
    const key = `${dateKey(julianDateUT)}|${dateKey(julianDateTT)}`;
    if (cache.has(key)) return cache.get(key) as T;
    const value = compute(julianDateUT, julianDateTT);
    cacheSet(cache, key, value);
    return value;
  };
}

function cloneMatrix(matrix: number[][]): number[][] {
  return matrix.map((row) => [...row]);
}

/**
 * The precession-nutation, obliquity and sidereal-time models used by the
 * astronomical calculations. Use {@link AstronomicalModelFactory} to obtain
 * an implementation.
 */
export interface AstronomicalModel {
  /**
   * Gets the bodies to be used for calculating gravitational deflection.
   * @returns The array of solar system bodies to consider for the purposes of gravitational deflection.
   */
  getDeflectingBodies(): Ephem[];
  /**
   * Calculate the true obliquity of the ecliptic for a Terrestrial Time (TT/TDB)
   * date: the mean obliquity plus the nutation in obliquity.
   * @param julianDate - The TT/TDB Julian date to calculate the obliquity for.
   * @returns The true obliquity of the ecliptic in radians.
   */
  getObliquity(julianDate: JulianDate): number;
  /**
   * Form the precession-nutation matrix that rotates vectors from the GCRS to the
   * true equator and equinox of date.
   * @param julianDate - The TT/TDB Julian date to calculate the matrix for.
   * @returns The 3x3 precession-nutation matrix.
   */
  getPrecessionNutation(julianDate: JulianDate): number[][];
  /**
   * Calculate Greenwich apparent sidereal time.
   * @param julianDateUT - The UT/UTC Julian date used for Earth's rotation.
   * @param julianDateTT - The TT/TDB Julian date used for precession and nutation.
   * @returns Greenwich apparent sidereal time in radians.
   */
  getSiderealTime(julianDateUT: JulianDate, julianDateTT: JulianDate): number;
}

/**
 * Creates {@link AstronomicalModel} implementations for the supported IAU
 * precession-nutation, obliquity and sidereal-time models.
 */
export class AstronomicalModelFactory {
  /**
   * Create the legacy IAU model: IAU 1976 precession and IAU 1980 nutation
   * (`jauPnm80`, `jauNut80`), obliquity from IAU 1980 mean obliquity plus the
   * `jauNut80` nutation (`jauObl80` + `jauNut80`), and apparent sidereal time
   * from `jauGst94`.
   * @param deflectingBodies - The solar system bodies to consider for the purposes of gravitational deflection.  Defaults to Sun, Jupiter, Saturn.
   * @returns A model using IAU 1976 precession, IAU 1980 nutation and `jauGst94`.
   */
  static iau1980(deflectingBodies?: readonly Ephem[]): AstronomicalModel {
    const bodies = Object.freeze([
      ...(deflectingBodies ?? defaultDeflectingBodies),
    ]);
    return {
      getDeflectingBodies: () => [...bodies],
      getObliquity: cachedByDate(
        (julianDate) =>
          TSOFA.jauObl80(julianDate.jd, julianDate.offset) +
          TSOFA.jauNut80(julianDate.jd, julianDate.offset).deps
      ),
      getPrecessionNutation: cachedByDate(
        (julianDate) => TSOFA.jauPnm80(julianDate.jd, julianDate.offset),
        cloneMatrix
      ),
      getSiderealTime: cachedByDate((julianDateUT) =>
        TSOFA.jauGst94(julianDateUT.jd, julianDateUT.offset)
      ),
    };
  }
  /**
   * Create the IAU 2000A model: `jauPnm00a` precession-nutation, `jauNut00a`
   * nutation and obliquity (`jauObl80` with the `jauPr00` precession correction
   * plus the `jauNut00a` obliquity nutation), and `jauGst00a` sidereal time.
   * @param deflectingBodies - The solar system bodies to consider for the purposes of gravitational deflection.  Defaults to Sun, Jupiter, Saturn.
   * @returns A model using the IAU 2000A precession-nutation model.
   */
  static iau2000a(deflectingBodies?: readonly Ephem[]): AstronomicalModel {
    const bodies = Object.freeze([
      ...(deflectingBodies ?? defaultDeflectingBodies),
    ]);
    return {
      getDeflectingBodies: () => [...bodies],
      getObliquity: cachedByDate(
        (julianDate) =>
          TSOFA.jauObl80(julianDate.jd, julianDate.offset) +
          TSOFA.jauPr00(julianDate.jd, julianDate.offset).depspr +
          TSOFA.jauNut00a(julianDate.jd, julianDate.offset).deps
      ),
      getPrecessionNutation: cachedByDate(
        (julianDate) => TSOFA.jauPnm00a(julianDate.jd, julianDate.offset),
        cloneMatrix
      ),
      getSiderealTime: cachedByPair((julianDateUT, julianDateTT) =>
        TSOFA.jauGst00a(
          julianDateUT.jd,
          julianDateUT.offset,
          julianDateTT.jd,
          julianDateTT.offset
        )
      ),
    };
  }
  /**
   * Create the IAU 2000B model: `jauPnm00b` precession-nutation, `jauNut00b`
   * nutation and obliquity (`jauObl80` with the `jauPr00` precession correction
   * plus the `jauNut00b` obliquity nutation), and `jauGst00b` sidereal time.
   * @param deflectingBodies - The solar system bodies to consider for the purposes of gravitational deflection.  Defaults to Sun, Jupiter, Saturn.
   * @returns A model using the IAU 2000B precession-nutation model.
   */
  static iau2000b(deflectingBodies?: readonly Ephem[]): AstronomicalModel {
    const bodies = Object.freeze([
      ...(deflectingBodies ?? defaultDeflectingBodies),
    ]);
    return {
      getDeflectingBodies: () => [...bodies],
      getObliquity: cachedByDate(
        (julianDate) =>
          TSOFA.jauObl80(julianDate.jd, julianDate.offset) +
          TSOFA.jauPr00(julianDate.jd, julianDate.offset).depspr +
          TSOFA.jauNut00b(julianDate.jd, julianDate.offset).deps
      ),
      getPrecessionNutation: cachedByDate(
        (julianDate) => TSOFA.jauPnm00b(julianDate.jd, julianDate.offset),
        cloneMatrix
      ),
      getSiderealTime: cachedByDate((julianDateUT) =>
        TSOFA.jauGst00b(julianDateUT.jd, julianDateUT.offset)
      ),
    };
  }
  /**
   * Create the IAU 2006/2000A model (the default): `jauPnm06a`
   * precession-nutation, `jauObl06` with `jauNut06a` nutation, and
   * `jauGst06a` sidereal time.
   * @param deflectingBodies - The solar system bodies to consider for the purposes of gravitational deflection.  Defaults to Sun, Jupiter, Saturn.
   * @returns A model using the IAU 2006/2000A precession-nutation model.
   */
  static iau2006a(deflectingBodies?: readonly Ephem[]): AstronomicalModel {
    const bodies = Object.freeze([
      ...(deflectingBodies ?? defaultDeflectingBodies),
    ]);
    return {
      getDeflectingBodies: () => [...bodies],
      getObliquity: cachedByDate(
        (julianDate) =>
          TSOFA.jauObl06(julianDate.jd, julianDate.offset) +
          TSOFA.jauNut06a(julianDate.jd, julianDate.offset).deps
      ),
      getPrecessionNutation: cachedByDate(
        (julianDate) => TSOFA.jauPnm06a(julianDate.jd, julianDate.offset),
        cloneMatrix
      ),
      getSiderealTime: cachedByPair((julianDateUT, julianDateTT) =>
        TSOFA.jauGst06a(
          julianDateUT.jd,
          julianDateUT.offset,
          julianDateTT.jd,
          julianDateTT.offset
        )
      ),
    };
  }
}
