#!/usr/bin/env python3
"""Check the astronomy package's positions against SuperNOVAS.

Two modes:

1. The Venus test case (default) -- no ephemeris file needed. The three-vector inputs are
   the ones the test's JPL Horizons query returns (AU and AU/day, barycentric ICRF) and
   SuperNOVAS's grav_vec() + aberration() reproduce the test's expected apparent place.

       python3 scripts/supernovas_check.py --libdir /path/to/dir/with/libsupernovas

2. Bodies from a SPICE .bsp, through SuperNOVAS's ephemeris plugin (CALCEPH or CSPICE).
   Geometric is the target's barycentric state minus Earth's; astrometric is the same after
   iterating light-time; apparent adds gravitational deflection by the Sun (grav_vec) and
   then stellar aberration -- the same sequence NOVAS's app_pos applies.

       python3 scripts/supernovas_check.py --bsp /path/to/de441.bsp
       python3 scripts/supernovas_check.py --bsp de440s.bsp --jd 2460316.5 --bodies Venus,Mars

On Debian trixie or later:

       sudo apt install libsupernovas1 libsolsys-calceph1    # pulls libcalceph2, libgfortran5
       curl -O https://ssd.jpl.nasa.gov/ftp/eph/planets/bsp/de441.bsp   # 3.1 GB
       python3 scripts/supernovas_check.py --bsp de441.bsp

   (de440s.bsp, 32 MB, from https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/
   is enough for a quick try; DE441 is what JPL Horizons uses.)

The calceph plugin (libsolsys-calceph.so.1) is used when found, otherwise the CSPICE
plugin (libsolsys-cspice.so, built with -DENABLE_CSPICE / CSPICE_SUPPORT=1). Use --plugin
and --libdir to choose. ctypes is in the Python standard library: nothing to pip install.
"""

import argparse
import ctypes
import ctypes.util
import math
import os
import sys

AU_KM = 149597870.7
C_AU_DAY = 173.14463267424034  # speed of light, AU per day

# NOVAS planet numbers (enum novas_planet in novas.h)
BODIES = {
    "Mercury": 1, "Venus": 2, "Earth": 3, "Mars": 4, "Jupiter": 5, "Saturn": 6,
    "Uranus": 7, "Neptune": 8, "Pluto": 9, "Sun": 10, "Moon": 11,
}
DEFAULT_BODIES = ["Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Moon", "Sun"]
EARTH, SUN = BODIES["Earth"], BODIES["Sun"]

# The Venus test case (JD 2448976.5, 1992-12-20 0h TT), from the Horizons query
# quoted in js/astronomy/src/astronomy.test.ts: geocentric Venus at light-time (LT), and the
# barycentric Earth and Sun states. AU and AU/day, ICRF.
VENUS_GEOCENTRIC_LT = (0.6229313792309358, -0.595876291376994, -0.2944719385382388)
EARTH_BARYCENTRIC_POS = (0.02880933113911089, 0.9062975606690544, 0.39286514856423)
EARTH_BARYCENTRIC_VEL = (-0.01748427887069074, 0.0003771236283601791, 0.00016303082332823937)
SUN_BARYCENTRIC_POS = (0.002287139666961027, 0.003991923458499707, 0.0016477078831646213)

# The values asserted in js/astronomy/src/astronomy.test.ts, in km (apparent place).
PACKAGE_APPARENT_KM = (93182043.5651297, -89147836.17791899, -44055364.4083617)

D = ctypes.c_double
V3 = D * 3


def find_library(stem, libdir=None):
    """Full path or soname for a shared library, looking in libdir first."""
    if libdir:
        matches = sorted(
            os.path.join(libdir, f)
            for f in os.listdir(libdir)
            if f.startswith(stem) and (".so" in f)
        )
        if matches:
            return matches[0]
    found = ctypes.util.find_library(stem[len("lib"):] if stem.startswith("lib") else stem)
    return found


def load(path):
    if not path:
        return None
    try:
        return ctypes.CDLL(path, mode=ctypes.RTLD_GLOBAL)
    except OSError as e:
        return None


def load_supernovas(libdir):
    path = find_library("libsupernovas", libdir)
    if not path:
        sys.exit(
            "libsupernovas not found: pass --libdir /path/to/libdir, set LD_LIBRARY_PATH, "
            "or install it (Debian: apt install libsupernovas1)."
        )
    lib = ctypes.CDLL(path, mode=ctypes.RTLD_GLOBAL)
    lib.make_planet.argtypes = [ctypes.c_int, ctypes.c_void_p]
    lib.make_planet.restype = ctypes.c_int
    lib.ephemeris.argtypes = [
        ctypes.POINTER(D), ctypes.c_void_p, ctypes.c_int, ctypes.c_int,
        ctypes.POINTER(D), ctypes.POINTER(D),
    ]
    lib.ephemeris.restype = ctypes.c_short
    vec = ctypes.POINTER(D)
    lib.grav_vec.argtypes = [vec, vec, vec, D, vec]
    lib.grav_vec.restype = ctypes.c_int
    lib.aberration.argtypes = [vec, vec, D, vec]
    lib.aberration.restype = ctypes.c_int
    return lib


def setup_ephemeris(bsp, plugin, libdir):
    """Point SuperNOVAS at the .bsp through whichever plugin is installed."""
    if plugin in (None, "calceph"):
        cal, plg = load(find_library("libcalceph", libdir)), load(find_library("libsolsys-calceph", libdir))
        if cal is not None and plg is not None:
            cal.calceph_open.argtypes = [ctypes.c_char_p]
            cal.calceph_open.restype = ctypes.c_void_p
            eph = cal.calceph_open(os.fsencode(bsp))
            if not eph:
                sys.exit("calceph_open failed on " + bsp)
            plg.novas_use_calceph_planets.argtypes = [ctypes.c_void_p]
            plg.novas_use_calceph_planets.restype = ctypes.c_int
            rc = plg.novas_use_calceph_planets(eph)
            if rc != 0:
                sys.exit("novas_use_calceph_planets returned %d" % rc)
            return "CALCEPH"
        if plugin == "calceph":
            sys.exit("calceph plugin not found (libcalceph / libsolsys-calceph)")

    if plugin in (None, "cspice"):
        plg = load(find_library("libsolsys-cspice", libdir))
        if plg is not None:
            plg.cspice_add_kernel.argtypes = [ctypes.c_char_p]
            plg.cspice_add_kernel.restype = ctypes.c_int
            rc = plg.cspice_add_kernel(os.fsencode(bsp))
            if rc != 0:
                sys.exit("cspice_add_kernel returned %d on %s" % (rc, bsp))
            plg.novas_use_cspice_planets.restype = ctypes.c_int
            rc = plg.novas_use_cspice_planets()
            if rc != 0:
                sys.exit("novas_use_cspice_planets returned %d" % rc)
            return "CSPICE"
        if plugin == "cspice":
            sys.exit("cspice plugin not found (libsolsys-cspice)")

    sys.exit(
        "no ephemeris plugin found: need libsolsys-calceph (Debian: apt install libsolsys-calceph1) "
        "or libsolsys-cspice, on the linker path or in --libdir"
    )


def body_state(sn, body_id, jd):
    """Barycentric position and velocity (AU, AU/day) from the configured ephemeris."""
    obj = ctypes.create_string_buffer(4096)
    if sn.make_planet(body_id, obj) != 0:
        sys.exit("make_planet(%d) failed" % body_id)
    high = math.floor(jd)
    jd2 = (D * 2)(high, jd - high)
    pos, vel = V3(), V3()
    rc = sn.ephemeris(jd2, obj, 0, 0, pos, vel)  # 0 = NOVAS_BARYCENTER, 0 = full accuracy
    if rc != 0:
        sys.exit("ephemeris(body %d, jd %.6f) returned %d" % (body_id, jd, rc))
    return tuple(pos), tuple(vel)


def sub(a, b):
    return tuple(x - y for x, y in zip(a, b))


def norm(a):
    return math.sqrt(sum(x * x for x in a))


def angle_arcsec(a, b):
    """Angle between two vectors via atan2(|a x b|, a.b); acos has a ~0.003" noise floor."""
    ua = [x / norm(a) for x in a]
    ub = [x / norm(b) for x in b]
    cross = (
        ua[1] * ub[2] - ua[2] * ub[1],
        ua[2] * ub[0] - ua[0] * ub[2],
        ua[0] * ub[1] - ua[1] * ub[0],
    )
    return math.atan2(norm(cross), sum(x * y for x, y in zip(ua, ub))) * 206264.806247


def deflected_and_aberrated(sn, astro, epos, evel, spos):
    """Deflection by the Sun, then stellar aberration. Returns (deflected, apparent)."""
    def call(fn, *a):
        out = V3()
        rc = fn(*a, out)
        if rc != 0:
            sys.exit("%s returned %d" % (fn.__name__, rc))
        return tuple(out)

    # grav_vec(pos_src, pos_obs, pos_body, rmass): deflection by a body, rmass in solar masses
    deflected = call(sn.grav_vec, V3(*astro), V3(*epos), V3(*spos), 1.0)
    return deflected, call(sn.aberration, V3(*deflected), V3(*evel), 0.0)


def venus_case(sn):
    src, epos, evel, sun = (
        V3(*VENUS_GEOCENTRIC_LT), V3(*EARTH_BARYCENTRIC_POS),
        V3(*EARTH_BARYCENTRIC_VEL), V3(*SUN_BARYCENTRIC_POS),
    )
    aberrated = V3()
    if sn.aberration(src, evel, 0.0, aberrated) != 0:
        sys.exit("aberration failed")
    _deflected, apparent = deflected_and_aberrated(sn, tuple(src), tuple(epos), tuple(evel), tuple(sun))
    expected_au = tuple(x / AU_KM for x in PACKAGE_APPARENT_KM)
    diff_km = [abs((a - b) * AU_KM) for a, b in zip(apparent, expected_au)]

    print("SuperNOVAS (grav_vec + aberration), AU:")
    print("  apparent          ", "  ".join("%.12f" % x for x in apparent))
    print("  aberration only   ", "  ".join("%.12f" % x for x in aberrated))
    print("  deflection shift  ", "  %.3f km" % (norm(sub(apparent, tuple(aberrated))) * AU_KM))
    print()
    print("astronomy test expectation (JD 2448976.5, Venus), AU:")
    print("  apparent          ", "  ".join("%.12f" % x for x in expected_au))
    print()
    print("difference: %.6f arcsec, max %.9f km per component" % (angle_arcsec(apparent, expected_au), max(diff_km)))


def bsp_case(sn, bsp, jd, bodies, plugin=None, libdir=None):
    provider = setup_ephemeris(bsp, plugin, libdir)
    print("ephemeris: %s, %s, JD %.6f (TDB)" % (provider, os.path.basename(bsp), jd))
    print()
    epos, evel = body_state(sn, EARTH, jd)
    spos, _ = body_state(sn, SUN, jd)

    header = "  %-8s %-13s %-13s %-13s  %-14s %s" % (
        "body", "geometric", "astrometric", "apparent", "deflection\"", "aberration\"")
    print("barycentric-minus-Earth, AU (last two columns: angle added by each correction):")
    print(header)
    for name in bodies:
        if name not in BODIES:
            sys.exit("unknown body %r (use: %s)" % (name, ", ".join(BODIES)))
        if BODIES[name] in (EARTH, SUN):
            continue
        tpos, _ = body_state(sn, BODIES[name], jd)
        geo = sub(tpos, epos)

        # light-time: iterate the target's position back by |geocentric| / c
        astro = geo
        for _ in range(6):
            lt = norm(astro) / C_AU_DAY
            tp, _ = body_state(sn, BODIES[name], jd - lt)
            nxt = sub(tp, epos)
            if norm(sub(nxt, astro)) < 1e-13:
                astro = nxt
                break
            astro = nxt

        deflected, apparent = deflected_and_aberrated(sn, astro, epos, evel, spos)
        deflection = angle_arcsec(astro, deflected)
        aberration = angle_arcsec(deflected, apparent)
        print("  %-8s %13.9f %13.9f %13.9f  %14.5f %8.5f"
              % (name, norm(geo), norm(astro), norm(apparent), deflection, aberration))


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--libdir", help="directory holding libsupernovas and the ephemeris plugin")
    parser.add_argument("--bsp", help="SPICE .bsp ephemeris (switches to the multi-body mode)")
    parser.add_argument("--jd", type=float, default=2448976.5, help="Julian date, TDB (default: the Venus test case)")
    parser.add_argument("--bodies", default=",".join(DEFAULT_BODIES),
                        help="comma-separated names (default: %s)" % ",".join(DEFAULT_BODIES))
    parser.add_argument("--plugin", choices=["calceph", "cspice"], help="ephemeris plugin (default: whichever is found)")
    args = parser.parse_args()

    sn = load_supernovas(args.libdir)
    if args.bsp:
        bsp_case(sn, args.bsp, args.jd, [b.strip() for b in args.bodies.split(",") if b.strip()],
                 args.plugin, args.libdir)
    else:
        venus_case(sn)


if __name__ == "__main__":
    main()
