#!/usr/bin/env python3
"""Check the astronomy package's Venus test case against SuperNOVAS.

The test in js/astronomy/src/astronomy.test.ts asserts the apparent place of Venus at
JD 2448976.5 (1992-12-20 0h TT). Its expected value comes from SuperNOVAS, which applies
gravitational deflection of light by the Sun and then stellar aberration (NOVAS app_pos).

This script computes the same two steps with SuperNOVAS's own functions, through its
shared library (ctypes is in the Python standard library). If SuperNOVAS is built with
`make shared` (or CMake BUILD_SHARED_LIBS=ON), there is nothing to pip install and no C
to write:

    python3 scripts/supernovas_check.py --lib /path/to/libsupernovas.so

Point --lib at the library, or put its directory on the linker path, or set SUPERNOVAS_LIB.
The three-vector inputs (in AU and AU/day, barycentric ICRF) are the ones the test's JPL
Horizons query returns; they are embedded here so the script is self-contained.
"""

import argparse
import ctypes
import ctypes.util
import math
import os
import sys

AU_KM = 149597870.7

# JPL Horizons, JD 2448976.5 (TDB), ICRF, AU and AU/day.
VENUS_GEOCENTRIC_LT = (0.6229313792309358, -0.595876291376994, -0.2944719385382388)
EARTH_BARYCENTRIC_POS = (0.02880933113911089, 0.9062975606690544, 0.39286514856423)
EARTH_BARYCENTRIC_VEL = (-0.01748427887069074, 0.0003771236283601791, 0.00016303082332823937)
SUN_BARYCENTRIC_POS = (0.002287139666961027, 0.003991923458499707, 0.0016477078831646213)

# The values asserted in js/astronomy/src/astronomy.test.ts, in km.
PACKAGE_APPARENT_KM = (93182043.5651297, -89147836.17791899, -44055364.4083617)


def find_library(explicit):
    if explicit:
        return explicit
    env = os.environ.get("SUPERNOVAS_LIB")
    if env:
        return env
    found = ctypes.util.find_library("supernovas")
    if found:
        return found
    sys.exit(
        "libsupernovas not found: pass --lib /path/to/libsupernovas.so, "
        "set SUPERNOVAS_LIB, or put it on the linker path."
    )


def load(path):
    lib = ctypes.CDLL(path)
    d = ctypes.c_double
    vec = ctypes.POINTER(d)
    lib.grav_vec.argtypes = [vec, vec, vec, d, vec]
    lib.grav_vec.restype = ctypes.c_int
    lib.aberration.argtypes = [vec, vec, d, vec]
    lib.aberration.restype = ctypes.c_int
    return lib


def vector(values):
    return (ctypes.c_double * 3)(*values)


def angle_arcsec(a, b):
    """Angle between two vectors, via atan2 of |a x b| over a.b (no acos noise floor)."""
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(x * x for x in b))
    ua = [x / na for x in a]
    ub = [x / nb for x in b]
    cross = (
        ua[1] * ub[2] - ua[2] * ub[1],
        ua[2] * ub[0] - ua[0] * ub[2],
        ua[0] * ub[1] - ua[1] * ub[0],
    )
    cn = math.sqrt(sum(x * x for x in cross))
    dot = sum(x * y for x, y in zip(ua, ub))
    return math.atan2(cn, dot) * 206264.806247


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--lib", help="path to libsupernovas.so (default: SUPERNOVAS_LIB or the linker path)")
    args = parser.parse_args()

    lib = load(find_library(args.lib))

    src = vector(VENUS_GEOCENTRIC_LT)
    epos = vector(EARTH_BARYCENTRIC_POS)
    evel = vector(EARTH_BARYCENTRIC_VEL)
    sun = vector(SUN_BARYCENTRIC_POS)

    def call(fn, *a):
        out = (ctypes.c_double * 3)()
        rc = fn(*a, out)
        if rc != 0:
            sys.exit("%s returned %d" % (fn.__name__, rc))
        return out

    aberrated = call(lib.aberration, src, evel, 0.0)   # no deflection: aberration only
    deflected = call(lib.grav_vec, src, epos, sun, 1.0)  # deflection by the Sun
    apparent = call(lib.aberration, deflected, evel, 0.0)

    apparent = tuple(apparent)
    aberrated = tuple(aberrated)
    expected_au = tuple(x / AU_KM for x in PACKAGE_APPARENT_KM)
    diff_km = [abs((a - b) * AU_KM) for a, b in zip(apparent, expected_au)]
    arcsec = angle_arcsec(apparent, expected_au)

    print("SuperNOVAS (grav_vec + aberration), AU:")
    print("  apparent          ", "  ".join("%.12f" % x for x in apparent))
    print("  aberration only   ", "  ".join("%.12f" % x for x in aberrated))
    print("  deflection shift  ", "  %.3f km" % (math.sqrt(sum((a - b) ** 2 for a, b in zip(apparent, aberrated))) * AU_KM))
    print()
    print("astronomy test expectation, AU:")
    print("  apparent          ", "  ".join("%.12f" % x for x in expected_au))
    print()
    print("difference: %.6f arcsec, max %.9f km per component" % (arcsec, max(diff_km)))


if __name__ == "__main__":
    main()
