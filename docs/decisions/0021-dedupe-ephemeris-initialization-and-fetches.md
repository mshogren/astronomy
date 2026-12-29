# Deduplicate ephemeris initialization and coefficient fetches

## Context and Problem Statement

When independent apparent-place calls start concurrently, they all call `Ephemerides`
before the series is initialized. `getSeries()` had no in-flight promise, so concurrent
first calls could each run `Series.initialize`. Similarly, concurrent
`FileHelper.getCachedCoefficientsForInterval` calls for the same interval all saw an empty
cache and each started its own read/fetch (in the browser, duplicate HTTP Range requests; the
deflector count made this visibly worse). `FileHelper.getFileForDate` was also `async`
despite only scanning an in-memory map.

## Decision Drivers

* Make parallel first calls safe and efficient without changing public APIs or results.
* Avoid duplicate I/O/fetches in browser and Node.
* Keep changes internal to the ephemerides package.

## Decision Outcome

Chosen option: **dedupe in-flight work inside the ephemerides package:**

* `Ephemerides.getSeries()` caches the in-flight initialization promise (cleared on
  rejection) so all concurrent callers share one `Series.initialize`.
* `FileHelper.getCachedCoefficientsForInterval` tracks an in-flight promise per
  `fileName#interval` and shares it among concurrent callers; the cache remains bounded.
* `FileHelper.getFileForDate` is synchronous (it only scans the in-memory `files` map) and
  `Series.getCoefficientsForDate` no longer awaits it.

Public APIs are unchanged. The changes shipped as ephemerides 1.3.1 and are internal to
astronomy's peer dependency (`^1.3.0` resolves to latest 1.3.1).

### Consequences

* Good: fixed the browser parallel slowdown (215–794 ms scaling with deflectors → 85–137 ms
  typical, same as/better than serial).
* Good: no correctness change; 732 JPL test cases and all astronomy tests pass; checksums
  unchanged.
* Bad: small extra bookkeeping state; no observable API impact.
* Validation: [benchmark](../benchmarks/2026-12-29-astronomy-performance.md).
