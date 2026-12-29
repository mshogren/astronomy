import { TSOFA } from '@tsastro/tsofa';
import { JulianDate } from '@tsastronomy/ephemerides';

/**
 * Julian Date at the Unix epoch (1970-01-01T00:00:00Z).
 */
export const unixEpochJulianDate = 2440587.5;

/**
 * Calculates the UTC Julian Date from a given `Date` object. A `Date` is an absolute
 * UTC instant; this conversion applies no TT or ΔT adjustment. Use
 * {@link utcJulianDateToTt} before passing the result to a method that takes TT/TDB
 * Julian dates.
 * @param date - The UTC date to convert.
 * @returns A `JulianDate` in UTC.
 */
export function dateToJulianDate(date: Date): JulianDate {
  const jd = date.getTime() / (TSOFA.DAYSEC * 1000) + unixEpochJulianDate;
  const integer = Math.floor(jd);
  return new JulianDate(integer, jd - integer);
}

/**
 * Calculates the UTC `Date` from a given `JulianDate` in UTC. This conversion applies no
 * TT or ΔT adjustment; use it for UTC Julian dates (such as rise/transit/set results).
 * @param julianDate - The UTC `JulianDate` to convert.
 * @returns A UTC `Date`.
 */
export function julianDateToDate(julianDate: JulianDate): Date {
  return new Date(
    (julianDate.jd - unixEpochJulianDate + julianDate.offset) *
      TSOFA.DAYSEC *
      1000
  );
}

/**
 * Convert a UTC Julian Date to Terrestrial Time (within a few ms of TDB), for methods
 * that take TT/TDB Julian dates such as {@link Astronomy.getApparentPlace}. The Date overloads of
 * those methods perform the UTC/TT conversion themselves.
 * @param julianDate - The UTC JulianDate to convert.
 * @returns The Julian Date in Terrestrial Time.
 */
export function utcJulianDateToTt(julianDate: JulianDate): JulianDate {
  const tai = TSOFA.jauUtctai(julianDate.jd, julianDate.offset);
  return new JulianDate(tai.djm0, tai.djm1 + TSOFA.TTMTAI / TSOFA.DAYSEC);
}

/**
 * Converts a JavaScript `Date` (an absolute UTC instant) to a Terrestrial Time (TT/TDB)
 * Julian Date, for methods that take TT/TDB Julian dates. An invalid date throws a
 * `RangeError`.
 * @param date - The UTC date to convert.
 * @returns The Julian Date in Terrestrial Time.
 */
export function dateToTtJulianDate(date: Date): JulianDate {
  if (Number.isNaN(date.getTime())) {
    throw new RangeError('Invalid date');
  }
  return utcJulianDateToTt(dateToJulianDate(date));
}

/**
 * Converts a Terrestrial Time (TT/TDB) Julian Date to a JavaScript `Date` (an absolute
 * UTC instant).
 * @param julianDate - The TT/TDB Julian Date to convert.
 * @returns The corresponding UTC `Date`.
 */
export function ttJulianDateToDate(julianDate: JulianDate): Date {
  const tai = TSOFA.jauTttai(julianDate.jd, julianDate.offset);
  const utc = TSOFA.jauTaiutc(tai.djm0, tai.djm1);
  return julianDateToDate(new JulianDate(utc.djm0, utc.djm1));
}
