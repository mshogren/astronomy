# Astronomy performance benchmark — 2026-12-29 (March 2027)

## Workload

For each day of 2027-03-01..31 at 00:00 UTC, in Edmonton (53.5304709°, −113.455572°):

* rise, transit and set for 10 bodies (Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn,
  Uranus, Neptune, Pluto);
* Moon illuminated fraction at 00:00 UTC.

That is 310 RTS calls + 31 Moon fraction calls per run.

Configurations: 2 ephemeris series (DE440, DE441) × 4 IAU models (iau1980, iau2000a,
iau2000b, iau2006a) × 3 deflecting-body options (none `[]`, sun `[Sun]`, all
`[Sun, Jupiter, Saturn]`) = 24 configs; 5 repeats each (120 runs), each in a fresh Node
process, in 5 randomized blocks (seed 20261229) plus two discarded warmups. Runs used JPL
ASCII files covering 2027 only (DE440 ~30 MB, DE441 ~293 MB), under `heavy` (nice 19) on the
shared 3-CPU container, Node v24.24.0. Results checksums were identical for all 5 repeats of
every config and across branches (0 mismatches).

Browser runs use the trimmed DE440 fixture in `content/bench/de440` (two 32-day blocks covering
2027-02-20..2027-04-25, ~80 KB), 12 configs (4 models × 3 deflector options; DE440 only) × 5
repeats in one Chrome page with `ExactDateModelCache`. Browser timings are warmer than Node's
fresh-process runs (JIT/engine state is shared across the 5 repeats), so browser vs Node is
not a pure engine comparison.

## Node results (median ms per run; DE440 configs, 24-config model medians below)

| Config | Uncached | Cached | Cached + parallel |
|---|---:|---:|---:|
| iau1980/none | 182 | 144 | 130 |
| iau1980/sun | 209 | 155 | 155 |
| iau1980/all | 230 | 164 | 173 |
| iau2000a/none | 1524 | 251 | 256 |
| iau2000a/sun | 1466 | 245 | 233 |
| iau2000a/all | 1481 | 242 | 254 |
| iau2000b/none | 215 | 129 | 151 |
| iau2000b/sun | 216 | 140 | 138 |
| iau2000b/all | 233 | 175 | 156 |
| iau2006a/none | 1422 | 227 | 235 |
| iau2006a/sun | 1450 | 246 | 247 |
| iau2006a/all | 1462 | 242 | 252 |
| **mean** | **841** | **197** | **198** |

By model across all 24 configs (median ms): uncached iau1980 205, iau2000b 227,
iau2006a 1450, iau2000a 1469; cached 146 / 151 / 246 / 245; cached+parallel
146 / 152 / 251 / 252. Full-matrix totals: uncached 109.9 s, cached 31.8 s,
cached+parallel 32.1 s; uncached+parallel 109.1 s. Peak RSS: fast models ~77 MB,
full models ~160 MB uncached / ~75 MB cached.

DE440 vs DE441: no consistent timing difference (paired median deltas −87…+82 ms noise,
mean −1.4 ms). Deflecting bodies: no reliable cost for full models (0–3% vs none, inside
run noise); fast-model variation (~10–25 ms) overlaps min–max spread.

## Browser results (median ms per run, DE440 configs)

| Config | Browser serial cache avg (2 runs) | Browser parallel run 1 (post-fix) |
|---|---:|---:|
| iau1980/none | 118 | 97 |
| iau1980/sun | 114 | 96 |
| iau1980/all | 140 | 97 |
| iau2000a/none | 254 | 137 |
| iau2000a/sun | 173 | 124 |
| iau2000a/all | 159 | 121 |
| iau2000b/none | 119 | 92 |
| iau2000b/sun | 105 | 85 |
| iau2000b/all | 208 | 97 |
| iau2006a/none | 142 | 111 |
| iau2006a/sun | 128 | 114 |
| iau2006a/all | 131 | 110 |
| **mean** | **149** | **107** |

Browser parallel run 2 was similar (103–194 ms per config) except a transient 490 ms spike on
`iau2006a/all` (110 ms in run 1). Before the `FileHelper` in-flight fetch dedupe, parallel
browser runs took 215–794 ms and scaled with deflector count (none ~210–240, sun ~285–546,
all ~427–794 ms): concurrent apparent-place calls were issuing duplicate HTTP range fetches
for the same ephemeris intervals. With the dedupe, browser medians returned to 85–137 ms
with no deflector penalty. Checksums are identical across the repeats of each browser config and distinct across
configs; browser floating-point results differ from Node only at last-bit precision (sample values match
within tolerance).

## Decisions

* [ADR-0017](../decisions/0017-make-gravitational-deflection-configurable.md): keep full
  deflection as default, make deflecting bodies configurable per model.
* [ADR-0018](../decisions/0018-selectable-astronomical-models.md): expose the four IAU models
  as selectable, default IAU 2006A.
* [ADR-0019](../decisions/0019-parallelize-apparent-place-calls.md): parallelize independent
  calls; keep in-flight ephemeris dedupe (browser win, no Node regression).
* [ADR-0020](../decisions/0020-cache-model-calculations-by-exact-date.md): optional exact-date
  model cache; opt-in via `ExactDateModelCache`.
* [ADR-0021](../decisions/0021-dedupe-ephemeris-initialization-and-fetches.md): ephemerides
  initialization and coefficient fetch dedupe.
