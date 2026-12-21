# Compare floating-point results with an ulp budget

## Context and Problem Statement

Every assertion in this repository compares computed positions and velocities against an external
reference: JPL Horizons vectors, or NOVAS through SuperNOVAS. Those numbers are IEEE-754 doubles, which
carry about 15 to 17 significant decimal digits, so "equal" is a choice the tests make rather than a fact
about the computation.

Today the tests state that choice implicitly. `astronomy.test.ts` asserts a position with `toEqual` on
values such as `93182042.36241399`, which is exact equality on a double: it passes only because the
implementation is deterministic, and it fails on any change that reorders floating-point operations,
even when the result is more accurate.

A comparison session against SuperNOVAS made the question concrete. The same geocentric Venus position,
computed two ways, differed by `2.98e-8 km` — and in AU by `2.22e-16`. Both are the same difference, and
both are exactly **2 ulp** at their respective magnitudes. Nothing was wrong with either implementation;
the two simply round once each, in a different order.

How should the tests express "close enough", so that the number they allow is stated, scale-independent
and honest about the reference's own precision?

## Decision Drivers

- **Scale independence.** A tolerance of "1 km" means something different for the Moon and for Neptune,
  and an assertion that is tight for one is meaningless for the other.
- **Tolerance of refactoring.** Reordering operations or switching an internal representation should not
  fail a test whose result is correct to within the arithmetic.
- **Honesty about the oracle.** An external reference is only accurate to a stated precision; a test that
  demands more of the implementation than the oracle provides is measuring noise.
- **Readability.** A reviewer should see the allowed error in the assertion itself, without decoding a
  magic constant.

## Considered Options

- **Exact equality**, as today: `toEqual` on the full double.
- **Absolute tolerance**, in kilometres or AU.
- **Relative tolerance**, in the manner of `math.isclose(rel_tol=...)`.
- **An ulp budget**: agreement to within a stated number of units in the last place.

## Decision Outcome

Chosen option: **an ulp budget for implementation-versus-implementation comparisons, and an absolute
tolerance with a stated budget when comparing against an external oracle.**

- For a computed value compared with another computed value — the same algorithm after a refactor, or two
  implementations of the same specification — assert **agreement within a small number of ulp** (2 to 8,
  chosen per assertion and justified in a comment). This is a statement about the arithmetic and holds at
  every magnitude.
- For a value compared with an external reference — Horizons, NOVAS, SuperNOVAS — assert an **absolute
  difference in the unit a person reads**, because the reference carries its own error. State the budget
  in the test, for example "within 1 m against Horizons `LT`", so the reader sees both the number and its
  source.
- `toEqual` remains correct for values that are exact by construction: integers, indices, counts, string
  identifiers, and flags. It is not the right assertion for a coordinate.
- `toBeCloseTo` is acceptable only where a human reads the value directly and its decimal digits are the
  point; it is not a substitute for a stated budget.

### Consequences

- Good, because a refactor that reorders operations no longer fails a test whose result is correct to
  within the arithmetic.
- Good, because the allowed error is visible and justified at the assertion rather than implied by the
  number of decimal places.
- Good, because the budget is the same statement at every magnitude, so one rule covers positions in km,
  in AU and in radians.
- Bad, because a budget must be chosen and defended for each assertion, which is more work than pasting a
  computed value.
- Bad, because an ulp budget can hide a genuinely wrong result when the two values happen to be close;
  it does not replace a test whose expected value comes from an independent reference.
- Bad, because a very small ulp budget is itself an oracle: agreement to 2 ulp between two implementations
  says they share an order of operations, not that either is right.

## Validation

- Convert the existing position assertions to state a budget, and say in the test whether the expected
  value came from a computed run or from Horizons.
- Keep the external-reference tests as they are in kind — Horizons `NONE`, `LT` and `LT+S` for geometric,
  astrometric and apparent — but make the budget explicit.
- Review new assertions for an unexplained tolerance: a bare `toBeCloseTo(value, 3)` in a coordinate test
  should be questioned in review.

## Pros and Cons of the Options

### Exact equality

- Good, because it is unambiguous and cannot hide a difference.
- Bad, because it fails on any reordering of floating-point operations, which is a change in the code and
  not in the answer.
- Bad, because it silently claims more precision than the reference data has.

### Absolute tolerance

- Good, because it is easy to read and matches the units of the problem.
- Bad, because it does not scale: a budget that is tight for a geocentric Moon is loose for Neptune, and
  the same number cannot serve both.

### Relative tolerance

- Good, because it scales with the value.
- Bad, because it is undefined at zero and awkward near it, and because relative error is not the quantity
  a floating-point implementation controls — the last bit is.

### ulp budget

- Good, because it is the natural unit of floating-point accuracy and is the same statement at every
  magnitude.
- Good, because it makes the difference between "the same computation rounded differently" and "a
  different computation" visible: 2 ulp is the former, 2000 ulp is the latter.
- Bad, because it requires knowing the magnitude to reason about it, and a reader unfamiliar with the
  concept needs the definition below.

## More Information

**Definition.** For a value `x` with `2^e <= |x| < 2^(e+1)` in IEEE-754 binary64, `ulp(x) = 2^(e-52)`. The
relative gap is between `2^-53` and `2^-52`, about `2.2e-16`. Machine epsilon (`2.2e-16`) is the ulp **at
1.0**, not a universal constant: "one epsilon" is meaningless without the magnitude, "two ulp" is not.

**The worked example.** At `93182042.36241399 km`, `e = 26`, so `ulp = 2^-26 = 1.4901161e-08 km`; the
observed `2.98e-8 km` is 2 ulp. At the geocentric distance `0.9109428807 AU`, `e = -1`, so
`ulp = 2^-53 = 1.1102230e-16 AU`; the observed `2.22e-16 AU` is 2 ulp. `Math.nextUp`/`nextafter`
confirms both.

**A measurement trap worth recording.** Comparing two directions by `acos` of their dot product has a
noise floor of about `sqrt(eps)` — roughly `1.5e-8 rad`, or `0.003 arcsec` — which is the same size as a
real residual and was briefly mistaken for one. Use `atan2(|a x b|, a . b)` instead: it is accurate to
the last bit near zero and has no such floor.

**References.**

- Goldberg, _What Every Computer Scientist Should Know About Floating-Point Arithmetic_ —
  <https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html>
- Dawson, _Comparing Floating Point Numbers, 2012 Edition_ —
  <https://randomascii.wordpress.com/2012/02/25/comparing-floating-point-numbers-2012-edition/>
- _Unit in the last place_ — <https://en.wikipedia.org/wiki/Unit_in_the_last_place>
- _What Every Programmer Should Know About Floating-Point Arithmetic_ — <https://floating-point-gui.de/>
- Python `math.isclose`, on relative and absolute tolerance and why it does not use ulp —
  <https://docs.python.org/3/library/math.html#math.isclose>
- JPL Horizons manual, for the precision the reference actually provides —
  <https://ssd.jpl.nasa.gov/horizons/manual.html>
