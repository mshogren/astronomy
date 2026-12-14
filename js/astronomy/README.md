# astronomy

This module is for calculating some phenomena related to solar system bodies.
It depends on the [@tsastronomy/ephemerides](https://www.npmjs.com/package/@tsastronomy/ephemerides) package.

## Installing

`@tsastronomy/ephemerides` is a **peer dependency**: astronomy needs an ephemerides data source and
does not ship one, so install both.

```bash
npm install @tsastronomy/astronomy @tsastronomy/ephemerides
```

## Getting the ephemeris data

`@tsastronomy/ephemerides` reads the ASCII files of a JPL Development Ephemeris. Download the series
you want to use — DE441 is the one the JPL Horizons system uses:

```bash
# the DE441 series, into ./data
wget -r -P data -nH --cut-dirs 5 ftp://ssd.jpl.nasa.gov/pub/eph/planets/ascii/de441

# or every series, into ./data
wget -r -P data -nH --cut-dirs 4 ftp://ssd.jpl.nasa.gov/pub/eph/planets/ascii/
```

Point the `Ephemerides` constructor at that directory (a path in Node.js, a URL with CORS in the
browser):

```ts
import { Ephem, Ephemerides, JulianDate } from '@tsastronomy/ephemerides';
import { Astronomy } from '@tsastronomy/astronomy';

const date = new JulianDate(2460316, 0.5);
const ephemerides = new Ephemerides('441', './data');
const astro = new Astronomy(ephemerides);
const place = astro.getGeometricPlace(Ephem.Venus, date);
```

In a browser the second argument must be a URL the page may fetch from, so the data needs to be
served from the same origin or with CORS configured. See the
[ephemerides documentation](../ephemerides/README.md) for the details, including how to run its test
cases against the downloaded data.

The calculations provided should closely agree with the data provided by the
[JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) system.
