#!/usr/bin/env python3
"""Print a body's geometric, astrometric and apparent positions from a SPICE .bsp, using
SuperNOVAS (with the CALCEPH ephemeris plugin) as the reference.

    python3 scripts/supernovas_check.py <file.bsp> <body> <jd>

    python3 scripts/supernovas_check.py de441.bsp Venus 2448976.5

`body` is a NOVAS planet name (Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune,
Pluto, Sun, Moon) or number. `jd` is the julian date in TDB.

  geometric            target's barycentric position minus Earth's
  astrometric          the same after iterating light-time (|r|/c)
  apparent (no defl.)  astrometric + stellar aberration
  apparent             astrometric + gravitational deflection by the Sun + aberration

Each position is printed as an ICRF vector in AU and in km. The AU value is read from the
ephemeris file's comment area (1.495978707e8 km for DE440/DE441), not hard-coded.

On Debian trixie or later the libraries come from apt:

    sudo apt install libsupernovas1 libsolsys-calceph1        # pulls libcalceph2, libgfortran5
    curl -O https://ssd.jpl.nasa.gov/ftp/eph/planets/bsp/de441.bsp    # 3.1 GB
    python3 scripts/supernovas_check.py de441.bsp Venus 2448976.5

    # smaller file for a quick try (32 MB):
    # https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de440s.bsp

ctypes is in the Python standard library: nothing to pip install.
"""

import ctypes
import ctypes.util
import math
import re
import sys

C_AU_DAY = 173.14463267424034  # speed of light, AU per day

# NOVAS planet numbers (enum novas_planet in novas.h)
BODIES = {
    "Mercury": 1, "Venus": 2, "Earth": 3, "Mars": 4, "Jupiter": 5, "Saturn": 6,
    "Uranus": 7, "Neptune": 8, "Pluto": 9, "Sun": 10, "Moon": 11,
}
EARTH, SUN = BODIES["Earth"], BODIES["Sun"]

D = ctypes.c_double
V3 = D * 3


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


def au_from_bsp(bsp):
    """The AU constant from the ephemeris file's comment area, in km."""
    with open(bsp, "rb") as f:
        head = f.read(4 * 1024 * 1024).decode("latin-1")
    m = re.search(r"(?:^|[\x00\s])AU\s+([0-9.]+[DEde][+-]?\d+)", head)
    if not m:
        sys.exit("no AU constant found in the comment area of " + bsp)
    return float(m.group(1).replace("D", "E").replace("d", "e"))


def body_state(sn, body_id, jd):
    """Barycentric position (AU) from the ephemeris."""
    obj = ctypes.create_string_buffer(4096)
    if sn.make_planet(body_id, obj) != 0:
        sys.exit("make_planet(%d) failed" % body_id)
    high = math.floor(jd)
    jd2 = (D * 2)(high, jd - high)
    pos, vel = V3(), V3()
    rc = sn.ephemeris(jd2, obj, 0, 0, pos, vel)  # NOVAS_BARYCENTER, full accuracy
    if rc != 0:
        sys.exit("ephemeris(body %d, jd %.6f) returned %d" % (body_id, jd, rc))
    return tuple(pos), tuple(vel)


def sub(a, b):
    return tuple(x - y for x, y in zip(a, b))


def norm(a):
    return math.sqrt(sum(x * x for x in a))


def corrected(sn, fn, *args):
    out = V3()
    if fn(*args, out) != 0:
        sys.exit("%s failed" % fn.__name__)
    return tuple(out)


def positions(sn, body_id, jd):
    epos, evel = body_state(sn, EARTH, jd)
    spos, _ = body_state(sn, SUN, jd)
    tpos, _ = body_state(sn, body_id, jd)

    geometric = sub(tpos, epos)

    # light-time: evaluate the target at jd - |geocentric|/c until it settles
    astrometric = geometric
    for _ in range(6):
        lt = norm(astrometric) / C_AU_DAY
        tp, _ = body_state(sn, body_id, jd - lt)
        nxt = sub(tp, epos)
        if norm(sub(nxt, astrometric)) < 1e-13:
            astrometric = nxt
            break
        astrometric = nxt

    apparent_no_deflection = corrected(sn, sn.aberration, V3(*astrometric), V3(*evel), 0.0)
    # grav_vec(pos_src, pos_obs, pos_body, rmass): deflection by the Sun, rmass in solar masses
    deflected = corrected(sn, sn.grav_vec, V3(*astrometric), V3(*epos), V3(*spos), 1.0)
    apparent = corrected(sn, sn.aberration, V3(*deflected), V3(*evel), 0.0)
    return geometric, astrometric, apparent_no_deflection, apparent


def parse_body(text):
    for name, num in BODIES.items():
        if text.lower() == name.lower():
            return name, num
    if text.isdigit() and int(text) in BODIES.values():
        return str(int(text)), int(text)
    sys.exit("unknown body %r - use one of: %s" % (text, ", ".join(BODIES)))


def main():
    if len(sys.argv) != 4 or sys.argv[1] in ("-h", "--help"):
        sys.exit("usage: %s <file.bsp> <body> <jd>" % sys.argv[0])
    bsp, body_text, jd_text = sys.argv[1], sys.argv[2], sys.argv[3]
    try:
        jd = float(jd_text)
    except ValueError:
        sys.exit("jd must be a number: %r" % jd_text)

    body_name, body_id = parse_body(body_text)
    sn = load_supernovas()
    open_ephemeris(bsp)
    au = au_from_bsp(bsp)

    rows = positions(sn, body_id, jd)

    print("ephemeris %s   AU = %.6f km (from the file)   %s   JD %.6f TDB" % (
        bsp, au, body_name, jd))
    print()
    print("%-22s %15s %15s %15s   %15s %15s %15s" % (
        "", "x (AU)", "y (AU)", "z (AU)", "x (km)", "y (km)", "z (km)"))
    for label, vec in zip(("geometric", "astrometric", "apparent (no defl.)", "apparent"), rows):
        print("%-22s %15.12f %15.12f %15.12f   %15.3f %15.3f %15.3f" % (
            label, vec[0], vec[1], vec[2], vec[0] * au, vec[1] * au, vec[2] * au))


if __name__ == "__main__":
    main()
