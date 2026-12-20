#!/usr/bin/env python3
"""Print a body's astrometric and apparent RA/Dec from a SPICE .bsp, using SuperNOVAS.

    python3 scripts/supernovas_equatorial_positions.py <file.bsp> <body> <jd>

    python3 scripts/supernovas_equatorial_positions.py de441.bsp Venus 2448976.5

`body` is a NOVAS planet name (Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune,
Pluto, Sun, Moon) or number. `jd` is the julian date in TDB.

Two rows are printed, matching `Astronomy.getAstrometricPlace` and
`Astronomy.getApparentPlace` converted with `Astronomy.convertToEquatorialCoordinates`:

  astrometric (ICRS)  place_icrs()  -- ICRS/J2000 right ascension and declination, antedated
                       for light-time, no aberration or gravitational deflection
  apparent (TOD)      place_tod()   -- true equator and equinox of date (precession and
                       nutation), with light-time, aberration, and gravitational deflection
                       by the Sun, Jupiter and Saturn (full accuracy)

Both right ascension and declination are printed in radians (matching
`EquatorialCoordinates`) and in degrees (for direct comparison with Horizons and the
TypeScript tests); right ascension is also printed in hours. The input JD is TDB;
SuperNOVAS's place functions take TT, converted with novas_set_split_time()/
novas_get_time() as in supernovas_positions.py.

Requires the same libraries and ephemeris as supernovas_positions.py (libsupernovas1 and
libsolsys-calceph1 on Debian, or the workspace build of SuperNOVAS). The shared ctypes
helpers are imported from supernovas_positions.py in this directory.
"""

import ctypes
import math
import sys

from supernovas_positions import (
    NOVAS_FULL_ACCURACY,
    SkyPos,
    constants_from_bsp,
    jd_tt,
    load_supernovas,
    open_ephemeris,
    parse_body,
    planet_object,
)

D = ctypes.c_double


def load_place_tod(sn):
    sn.place_tod.argtypes = [D, ctypes.c_void_p, ctypes.c_int, ctypes.POINTER(SkyPos)]
    sn.place_tod.restype = ctypes.c_short
    return sn


def radec(sn, place_fn, tt, obj):
    sky = SkyPos()
    if place_fn(tt, obj, NOVAS_FULL_ACCURACY, ctypes.byref(sky)) != 0:
        sys.exit("%s failed" % place_fn.__name__)
    # sky.ra is in hours; sky.dec is in degrees.
    ra_deg = sky.ra * 15.0
    dec_deg = sky.dec
    return math.radians(ra_deg), math.radians(dec_deg), ra_deg, dec_deg


def main():
    if len(sys.argv) != 4 or sys.argv[1] in ("-h", "--help"):
        sys.exit("usage: %s <file.bsp> <body> <jd>" % sys.argv[0])
    bsp, body_text, jd_text = sys.argv[1], sys.argv[2], sys.argv[3]
    try:
        jd = float(jd_text)
    except ValueError:
        sys.exit("jd must be a number: %r" % jd_text)

    body_name, body_id = parse_body(body_text)
    sn = load_place_tod(load_supernovas())
    open_ephemeris(bsp)
    au, clight = constants_from_bsp(bsp)
    obj = planet_object(sn, body_id)
    tt = jd_tt(sn, jd)

    astrometric = radec(sn, sn.place_icrs, tt, obj)
    apparent = radec(sn, sn.place_tod, tt, obj)

    print("ephemeris %s   AU = %.6f km   CLIGHT = %.3f km/s (from the file)   %s   JD %.6f TDB"
          % (bsp, au, clight, body_name, jd))
    print()
    print("%-22s %19s %19s %18s %18s %16s"
          % ("", "RA (rad)", "Dec (rad)", "RA (deg)", "Dec (deg)", "RA (h)"))
    for label, (ra_rad, dec_rad, ra_deg, dec_deg) in (
            ("astrometric (ICRS)", astrometric),
            ("apparent (TOD)", apparent)):
        print("%-22s %19.12f %19.12f %18.9f %18.9f %16.9f"
              % (label, ra_rad, dec_rad, ra_deg, dec_deg, ra_deg / 15.0))


if __name__ == "__main__":
    main()
