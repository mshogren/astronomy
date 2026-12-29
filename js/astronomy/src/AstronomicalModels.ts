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

function cacheKey(
  model: string,
  field: string,
  ...dates: JulianDate[]
): string {
  return `${model}:${field}:${dates.map(dateKey).join('|')}`;
}

function cloneMatrix(matrix: number[][]): number[][] {
  return matrix.map((row) => [...row]);
}

/**
 * Caches model calculations. Implementations receive a key and a computation
 * to run on a cache miss.
 */
export interface AstronomicalModelCache {
  /**
   * Return the cached value for a key, or compute and cache it.
   * @param key - Identifies the value to look up.
   * @param compute - Computes the value when the key is not cached.
   * @returns The cached or newly computed value.
   */
  get<T>(key: string, compute: () => T): T;
}

/**
 * A cache that never caches or looks up values; it always runs the computation
 * directly.
 */
export class PassThroughModelCache implements AstronomicalModelCache {
  /**
   * Run the computation without caching.
   * @param key - Ignored cache key.
   * @param compute - Computes the value.
   * @returns The newly computed value.
   */
  get<T>(key: string, compute: () => T): T {
    void key;
    return compute();
  }
}

/**
 * Caches model calculations by exact Julian dates, with a bounded FIFO cache.
 */
export class ExactDateModelCache implements AstronomicalModelCache {
  private readonly cache = new Map<string, unknown>();

  /**
   * Return a cached value or compute and store it, evicting the oldest entry
   * when the cache is full.
   * @param key - Identifies the value to look up.
   * @param compute - Computes the value when the key is not cached.
   * @returns The cached or newly computed value.
   */
  get<T>(key: string, compute: () => T): T {
    if (this.cache.has(key)) return this.cache.get(key) as T;
    const value = compute();
    if (this.cache.size >= CACHE_MAX_ENTRIES) {
      const oldest = this.cache.keys().next().value;
      if (oldest !== undefined) this.cache.delete(oldest);
    }
    this.cache.set(key, value);
    return value;
  }
}

const passThroughModelCache = new PassThroughModelCache();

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
   * @param cache - Optional cache for repeated exact-date calculations; defaults to no caching. Pass an {@link ExactDateModelCache} to enable memoization.
   * @returns A model using IAU 1976 precession, IAU 1980 nutation and `jauGst94`.
   */
  static iau1980(
    deflectingBodies?: readonly Ephem[],
    cache: AstronomicalModelCache = passThroughModelCache
  ): AstronomicalModel {
    const bodies = Object.freeze([
      ...(deflectingBodies ?? defaultDeflectingBodies),
    ]);
    return {
      getDeflectingBodies: () => [...bodies],
      getObliquity: (julianDate) =>
        cache.get(
          cacheKey('iau1980', 'obliquity', julianDate),
          () =>
            TSOFA.jauObl80(julianDate.jd, julianDate.offset) +
            TSOFA.jauNut80(julianDate.jd, julianDate.offset).deps
        ),
      getPrecessionNutation: (julianDate) =>
        cloneMatrix(
          cache.get(cacheKey('iau1980', 'precessionNutation', julianDate), () =>
            TSOFA.jauPnm80(julianDate.jd, julianDate.offset)
          )
        ),
      getSiderealTime: (julianDateUT) =>
        cache.get(cacheKey('iau1980', 'siderealTime', julianDateUT), () =>
          TSOFA.jauGst94(julianDateUT.jd, julianDateUT.offset)
        ),
    };
  }

  /**
   * Create the IAU 2000A model: `jauPnm00a` precession-nutation, `jauNut00a`
   * nutation and obliquity (`jauObl80` with the `jauPr00` precession correction
   * plus the `jauNut00a` obliquity nutation), and `jauGst00a` sidereal time.
   * @param deflectingBodies - The solar system bodies to consider for the purposes of gravitational deflection.  Defaults to Sun, Jupiter, Saturn.
   * @param cache - Optional cache for repeated exact-date calculations; defaults to no caching. Pass an {@link ExactDateModelCache} to enable memoization.
   * @returns A model using the IAU 2000A precession-nutation model.
   */
  static iau2000a(
    deflectingBodies?: readonly Ephem[],
    cache: AstronomicalModelCache = passThroughModelCache
  ): AstronomicalModel {
    const bodies = Object.freeze([
      ...(deflectingBodies ?? defaultDeflectingBodies),
    ]);
    return {
      getDeflectingBodies: () => [...bodies],
      getObliquity: (julianDate) =>
        cache.get(
          cacheKey('iau2000a', 'obliquity', julianDate),
          () =>
            TSOFA.jauObl80(julianDate.jd, julianDate.offset) +
            TSOFA.jauPr00(julianDate.jd, julianDate.offset).depspr +
            TSOFA.jauNut00a(julianDate.jd, julianDate.offset).deps
        ),
      getPrecessionNutation: (julianDate) =>
        cloneMatrix(
          cache.get(
            cacheKey('iau2000a', 'precessionNutation', julianDate),
            () => TSOFA.jauPnm00a(julianDate.jd, julianDate.offset)
          )
        ),
      getSiderealTime: (julianDateUT, julianDateTT) =>
        cache.get(
          cacheKey('iau2000a', 'siderealTime', julianDateUT, julianDateTT),
          () =>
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
   * @param cache - Optional cache for repeated exact-date calculations; defaults to no caching. Pass an {@link ExactDateModelCache} to enable memoization.
   * @returns A model using the IAU 2000B precession-nutation model.
   */
  static iau2000b(
    deflectingBodies?: readonly Ephem[],
    cache: AstronomicalModelCache = passThroughModelCache
  ): AstronomicalModel {
    const bodies = Object.freeze([
      ...(deflectingBodies ?? defaultDeflectingBodies),
    ]);
    return {
      getDeflectingBodies: () => [...bodies],
      getObliquity: (julianDate) =>
        cache.get(
          cacheKey('iau2000b', 'obliquity', julianDate),
          () =>
            TSOFA.jauObl80(julianDate.jd, julianDate.offset) +
            TSOFA.jauPr00(julianDate.jd, julianDate.offset).depspr +
            TSOFA.jauNut00b(julianDate.jd, julianDate.offset).deps
        ),
      getPrecessionNutation: (julianDate) =>
        cloneMatrix(
          cache.get(
            cacheKey('iau2000b', 'precessionNutation', julianDate),
            () => TSOFA.jauPnm00b(julianDate.jd, julianDate.offset)
          )
        ),
      getSiderealTime: (julianDateUT) =>
        cache.get(cacheKey('iau2000b', 'siderealTime', julianDateUT), () =>
          TSOFA.jauGst00b(julianDateUT.jd, julianDateUT.offset)
        ),
    };
  }

  /**
   * Create the IAU 2006/2000A model (the default): `jauPnm06a`
   * precession-nutation, `jauObl06` with `jauNut06a` nutation, and
   * `jauGst06a` sidereal time.
   * @param deflectingBodies - The solar system bodies to consider for the purposes of gravitational deflection.  Defaults to Sun, Jupiter, Saturn.
   * @param cache - Optional cache for repeated exact-date calculations; defaults to no caching. Pass an {@link ExactDateModelCache} to enable memoization.
   * @returns A model using the IAU 2006/2000A precession-nutation model.
   */
  static iau2006a(
    deflectingBodies?: readonly Ephem[],
    cache: AstronomicalModelCache = passThroughModelCache
  ): AstronomicalModel {
    const bodies = Object.freeze([
      ...(deflectingBodies ?? defaultDeflectingBodies),
    ]);
    return {
      getDeflectingBodies: () => [...bodies],
      getObliquity: (julianDate) =>
        cache.get(
          cacheKey('iau2006a', 'obliquity', julianDate),
          () =>
            TSOFA.jauObl06(julianDate.jd, julianDate.offset) +
            TSOFA.jauNut06a(julianDate.jd, julianDate.offset).deps
        ),
      getPrecessionNutation: (julianDate) =>
        cloneMatrix(
          cache.get(
            cacheKey('iau2006a', 'precessionNutation', julianDate),
            () => TSOFA.jauPnm06a(julianDate.jd, julianDate.offset)
          )
        ),
      getSiderealTime: (julianDateUT, julianDateTT) =>
        cache.get(
          cacheKey('iau2006a', 'siderealTime', julianDateUT, julianDateTT),
          () =>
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
