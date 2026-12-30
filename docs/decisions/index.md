# Decisions

This directory contains decision records for mshogren/astronomy.

For new ADRs, please use [adr-template.md](adr-template.md) as basis.
More information on MADR is available at <https://adr.github.io/madr/>.
General information about architectural decision records is available at <https://adr.github.io/>.

<!-- adrlog -->

* [ADR-0000](0000-use-markdown-architectural-decision-records.md) - Use Markdown Architectural Decision Records
* [ADR-0001](0001-use-commitlint.md) - Use commitlint
* [ADR-0002](0002-use-renovate-to-automate-dependency-updates.md) - Use renovate to automate dependency updates
* [ADR-0003](0003-use-github-actions-for-ci-cd.md) - Use Github Actions for CI/CD
* [ADR-0004](0004-use-an-automated-software-release-pipeline.md) - Use an automated software release pipeline
* [ADR-0005](0005-use-typescript-for-libraries.md) - Use TypeScript for libraries
* [ADR-0006](0006-use-vite-as-bundler-for-libraries.md) - Use Vite as bundler for libraries
* [ADR-0007](0007-use-vitest-as-test-framework-for-libraries.md) - Use Vitest as test framework for libraries
* [ADR-0008](0008-use-coverage-and-mutation-testing.md) - Use coverage and mutation testing
* [ADR-0009](0009-use-novas-for-apparent-positions.md) - Use NOVAS for apparent positions
* [ADR-0010](0010-compare-floating-point-results-with-an-ulp-budget.md) - Compare floating-point results with an ulp budget
* [ADR-0011](0011-apply-delta-t-in-rise-transit-set.md) - Apply ΔT in rise, transit and set calculations
* [ADR-0012](0012-use-a-distance-dependent-moon-standard-altitude.md) - Use a distance-dependent standard altitude for the Moon in rise/transit/set
* [ADR-0013](0013-use-a-capped-convergence-loop.md) - Use a capped convergence loop in rise/transit/set
* [ADR-0014](0014-circumpolar-and-day-normalisation.md) - Circumpolar handling and day normalisation in rise/transit/set
* [ADR-0015](0015-evaluate-sidereal-time-once-per-day.md) - Evaluate sidereal time once per day and interpolate it linearly
* [ADR-0016](0016-use-tt-julian-dates-except-rise-transit-set.md) - Use TT/TDB Julian dates except in rise/transit/set
* [ADR-0017](0017-make-gravitational-deflection-configurable.md) - Make gravitational deflection configurable per astronomical model
* [ADR-0018](0018-selectable-astronomical-models.md) - Selectable precession-nutation, obliquity and sidereal-time models
* [ADR-0019](0019-parallelize-apparent-place-calls.md) - Parallelize independent apparent-place calls
* [ADR-0020](0020-cache-model-calculations-by-exact-date.md) - Cache model calculations by exact Julian date
* [ADR-0021](0021-dedupe-ephemeris-initialization-and-fetches.md) - Deduplicate ephemeris initialization and coefficient fetches

<!-- adrlogstop -->
























