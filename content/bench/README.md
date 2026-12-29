# Benchmark fixture: trimmed DE440

This directory contains a small subset of the JPL DE440 ASCII ephemeris for the
browser benchmark (`js/astronomy/src/browser.bench.test.ts`).

- `header.440` is the unmodified JPL DE440 header.
- `ascp01950.440` contains only two adjacent 32-day coefficient blocks from the
  original file (original blocks 882 and 883, relabelled 1 and 2), covering
  2027-02-20 through 2027-04-25 (JED 2461456.5–2461520.5), enough for March
  2027 with the ±1-day RTS window.
- Downloaded from https://ssd.jpl.nasa.gov/ftp/eph/planets/ascii/de440/.
