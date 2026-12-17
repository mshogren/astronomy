#!/usr/bin/env python3
"""Print a body's rise, transit and set times for a latitude, longitude and date, using
SuperNOVAS (with the CALCEPH ephemeris plugin) as the reference.

    python3 scripts/supernovas_rise_set.py <file.bsp> <body> <date> <lat> <lon> [options]

    python3 scripts/supernovas_rise_set.py de441.bsp Venus 2026-12-17 53.55 -113.47

`body` is a NOVAS planet name (Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune,
Pluto, Sun, Moon) or number. `date` is a UTC date (YYYY-MM-DD, midnight UTC) or an ISO
date-time (YYYY-MM-DDTHH:MM:SS, UTC). `lat` is degrees north-positive, `lon` degrees
east-positive, `height` metres (default 0).

Options:
  --height M        observer height above sea level, metres (default 0)
  --el DEG          elevation threshold for rise and set, degrees (default 0: the centre
                    of the body on the horizon)
  --no-refraction   geometric rise/set; default is optical refraction in a standard
                    atmosphere (SuperNOVAS `novas_standard_refraction`)
  --tz HOURS        also print the times in a whole/half-hour UTC offset (e.g. -7 for
                    Edmonton in summer, -6 in winter); default none

Each event is the first crossing after `date` within 24 hours -- SuperNOVAS's own window
-- returned as a UTC Julian date. `nan` means the body does not cross that elevation
during the 24 hours (circumpolar above, or never rising above the threshold).

On Debian trixie or later the libraries come from apt:

    sudo apt install libsupernovas1 libsolsys-calceph1        # pulls libcalceph2, libgfortran5
    curl -O https://ssd.jpl.nasa.gov/ftp/eph/planets/bsp/de441.bsp    # 3.1 GB
    python3 scripts/supernovas_rise_set.py de441.bsp Venus 2026-12-17 53.55 -113.47

    # the Sun's upper limb: the conventional -0.833 deg already includes refraction, so
    # pair it with --no-refraction (or use --el 0.267 with the default refraction)
    python3 scripts/supernovas_rise_set.py de441.bsp Sun 2026-12-17 53.55 -113.47 --el -0.833 --no-refraction

    # smaller file for a quick try (32 MB):
    # https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de440s.bsp

ctypes is in the Python standard library: nothing to pip install.
"""

import argparse
import ctypes
import ctypes.util
import datetime
import math
import sys

# NOVAS planet numbers (enum novas_planet in novas.h)
BODIES = {
    "Mercury": 1, "Venus": 2, "Earth": 3, "Mars": 4, "Jupiter": 5, "Saturn": 6,
    "Uranus": 7, "Neptune": 8, "Pluto": 9, "Sun": 10, "Moon": 11,
}

# enums in novas.h: novas_timescale, novas_accuracy
NOVAS_UTC = 6
NOVAS_FULL_ACCURACY = 0

# JD of 0001-01-01 00:00 UTC in the proleptic Gregorian calendar
JD_UNIX_EPOCH = 1721425.5

D = ctypes.c_double


class TimeSpec(ctypes.Structure):
    """struct novas_timespec"""
    _fields_ = [("ijd_tt", ctypes.c_long), ("fjd_tt", D), ("tt2tdb", D),
                ("ut1_to_tt", D), ("dut1", D)]


def load_library(*names):
    for name in names:
        if not name:
            continue
        try:
            return ctypes.CDLL(name, mode=ctypes.RTLD_GLOBAL)
        except OSError:
            continue
    return None


def load_supernovas():
    lib = load_library(ctypes.util.find_library("supernovas"), "libsupernovas.so.1", "libsupernovas.so")
    if lib is None:
        sys.exit("libsupernovas not found - on Debian: apt install libsupernovas1")
    lib.make_planet.argtypes = [ctypes.c_int, ctypes.c_void_p]
    lib.make_planet.restype = ctypes.c_int
    lib.make_observer_on_surface.argtypes = [D, D, D, D, D, ctypes.c_void_p]
    lib.make_observer_on_surface.restype = ctypes.c_int
    lib.novas_set_time.argtypes = [ctypes.c_int, D, ctypes.c_int, D, ctypes.c_void_p]
    lib.novas_set_time.restype = ctypes.c_int
    lib.novas_make_frame.argtypes = [
        ctypes.c_int, ctypes.c_void_p, ctypes.c_void_p, D, D, ctypes.c_void_p,
    ]
    lib.novas_make_frame.restype = ctypes.c_int
    # RefractionModel is a function pointer: double (*)(jd_tt, on_surface*, type, el); NULL
    # (no refraction) is passed as None.
    lib.novas_transit_time.argtypes = [ctypes.c_void_p, ctypes.c_void_p]
    lib.novas_transit_time.restype = D
    lib.novas_rises_above.argtypes = [D, ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p]
    lib.novas_rises_above.restype = D
    lib.novas_sets_below.argtypes = [D, ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p]
    lib.novas_sets_below.restype = D
    return lib


def open_ephemeris(bsp):
    cal = load_library(ctypes.util.find_library("calceph"), "libcalceph.so.2", "libcalceph.so")
    solsys = load_library(ctypes.util.find_library("solsys-calceph"), "libsolsys-calceph.so.1", "libsolsys-calceph.so")
    if cal is None or solsys is None:
        sys.exit("CALCEPH plugin not found - on Debian: apt install libsolsys-calceph1")
    cal.calceph_open.argtypes = [ctypes.c_char_p]
    cal.calceph_open.restype = ctypes.c_void_p
    eph = cal.calceph_open(bsp.encode())
    if not eph:
        sys.exit("calceph_open failed on " + bsp)
    solsys.novas_use_calceph_planets.argtypes = [ctypes.c_void_p]
    solsys.novas_use_calceph_planets.restype = ctypes.c_int
    rc = solsys.novas_use_calceph_planets(eph)
    if rc != 0:
        sys.exit("novas_use_calceph_planets returned %d" % rc)
    return eph


def parse_body(text):
    for name, num in BODIES.items():
        if text.lower() == name.lower():
            return name, num
    if text.isdigit() and int(text) in BODIES.values():
        return str(int(text)), int(text)
    sys.exit("unknown body %r - use one of: %s" % (text, ", ".join(BODIES)))


def parse_date(text):
    """UTC Julian date for a YYYY-MM-DD or ISO date-time string (UTC)."""
    for fmt in ("%Y-%m-%d", "%Y-%m-%dT%H:%M:%S", "%Y-%m-%dT%H:%M", "%Y-%m-%d %H:%M:%S"):
        try:
            t = datetime.datetime.strptime(text, fmt)
            break
        except ValueError:
            continue
    else:
        sys.exit("date must be YYYY-MM-DD or YYYY-MM-DDTHH:MM:SS (UTC): %r" % text)
    delta = t - datetime.datetime(1, 1, 1)
    return JD_UNIX_EPOCH + delta.days + delta.seconds / 86400.0


def jd_to_utc(jd):
    """datetime for a UTC-based Julian date."""
    return datetime.datetime(1, 1, 1) + datetime.timedelta(days=jd - JD_UNIX_EPOCH)


def main():
    parser = argparse.ArgumentParser(
        description="Rise, transit and set times of a planet from a SuperNOVAS frame.")
    parser.add_argument("bsp", help="SPICE ephemeris file (DE440/DE441 .bsp)")
    parser.add_argument("body", help="planet: " + ", ".join(BODIES))
    parser.add_argument("date", help="UTC date (YYYY-MM-DD) or date-time (YYYY-MM-DDTHH:MM:SS)")
    parser.add_argument("lat", type=float, help="latitude, degrees north-positive")
    parser.add_argument("lon", type=float, help="longitude, degrees east-positive")
    parser.add_argument("--height", type=float, default=0.0, help="height above sea level, m (default 0)")
    parser.add_argument("--el", type=float, default=0.0,
                        help="elevation threshold for rise/set, deg (default 0; Sun upper limb: "
                             "--el -0.833 --no-refraction, or --el 0.267 with refraction)")
    parser.add_argument("--no-refraction", action="store_true",
                        help="geometric crossing, no atmospheric refraction")
    parser.add_argument("--tz", type=float, default=None,
                        help="UTC offset in hours for the second time column (e.g. -6)")
    args = parser.parse_args()

    if not -90.0 <= args.lat <= 90.0:
        sys.exit("latitude must be between -90 and 90")
    if not -180.0 <= args.lon <= 180.0:
        sys.exit("longitude must be between -180 and 180")

    body_name, body_id = parse_body(args.body)
    jd_utc = parse_date(args.date)

    sn = load_supernovas()
    open_ephemeris(args.bsp)

    # The frame carries the observer (location and weather) and the observing time; the
    # rise/transit/set functions search 24 h forward from it. Weather: 10 C, 1010 mbar.
    obs = ctypes.create_string_buffer(1024)
    if sn.make_observer_on_surface(args.lat, args.lon, args.height, 10.0, 1010.0, obs) != 0:
        sys.exit("make_observer_on_surface failed")

    ts = TimeSpec()
    if sn.novas_set_time(NOVAS_UTC, jd_utc, 0, 0.0, ctypes.byref(ts)) != 0:
        sys.exit("novas_set_time failed")

    frame = ctypes.create_string_buffer(8192)
    if sn.novas_make_frame(NOVAS_FULL_ACCURACY, obs, ctypes.byref(ts), 0.0, 0.0, frame) != 0:
        sys.exit("novas_make_frame failed")

    source = ctypes.create_string_buffer(4096)
    if sn.make_planet(body_id, source) != 0:
        sys.exit("make_planet(%d) failed" % body_id)

    refraction = None if args.no_refraction else ctypes.cast(
        sn.novas_standard_refraction, ctypes.c_void_p)

    times = [
        ("rise", sn.novas_rises_above(args.el, source, frame, refraction)),
        ("transit", sn.novas_transit_time(source, frame)),
        ("set", sn.novas_sets_below(args.el, source, frame, refraction)),
    ]

    where = "%s, %s" % (args.lat, args.lon)
    print("%s   lat %.4f lon %.4f height %.0f m   from %s UTC   el %.3f deg, %s"
          % (body_name, args.lat, args.lon, args.height, args.date, args.el,
             "no refraction" if args.no_refraction else "standard refraction"))
    if args.tz is None:
        print("%-8s %18s   %s" % ("event", "JD (UTC)", "UTC"))
    else:
        print("%-8s %18s   %-20s %s" % ("event", "JD (UTC)", "UTC", "UTC%+g" % args.tz))
    for label, value in times:
        if math.isnan(value):
            print("%-8s %18s   does not occur within the 24 h after %s UTC"
                  % (label, "nan", args.date))
            continue
        t = jd_to_utc(value)
        stamp = t.strftime("%Y-%m-%d %H:%M:%S")
        if args.tz is None:
            print("%-8s %18.6f   %s" % (label, value, stamp))
        else:
            local = t + datetime.timedelta(hours=args.tz)
            print("%-8s %18.6f   %-20s %s" % (label, value, stamp, local.strftime("%Y-%m-%d %H:%M:%S")))


if __name__ == "__main__":
    main()
