# SuperNOVAS + CALCEPH in browser WebAssembly — feasibility, 2026-12-19

Question (Bazeia): how difficult would a client-side web app using WebAssembly that calls the
methods of SuperNOVAS and CALCEPH directly be?

**Verdict: high feasibility, medium-low difficulty.** PoC ~1–2 days (compile, load a .bsp, call
`novas_sky_pos` in a Worker, compare to native); production TS SDK ~1–2 weeks (typed wrappers,
caching, EOP).

- **SuperNOVAS** (github.com/Sigmyne/SuperNOVAS, v1.9.0): C99, only libm, **The Unlicense** (~31k
  LOC). README documents Emscripten (`emmake make WITHOUT_LIBC=1 static`), but `WITHOUT_LIBC=1`
  **forces off ENABLE_CALCEPH/CPP**; with CALCEPH build against Emscripten libc with
  `WITHOUT_CURL=ON ENABLE_CALCEPH=ON`. Provider hooks (`set_planet_provider*`) let JS supply
  positions instead of CALCEPH. No published wasm build.
- **CALCEPH** (calceph.imcce.fr, v5.0.1): pure C (~28k LOC), `double` only (no long double), no
  zlib, triple licence CeCILL-C / **CeCILL-B** (BSD-like) / CeCILL 2.1. Reads SPK .bsp, INPOP and
  other kernels. **Path-based open only** (`calceph_open`; fopen/fseeko/fread). No wasm build.
- Build: `emcmake cmake` CALCEPH (`ENABLE_FORTRAN=OFF ENABLE_THREAD=OFF HAVE_MMAP=0`), SuperNOVAS +
  `solsys-calceph` static libs, plus a thin C shim exporting flat scalar/array functions
  (`MODULARIZE=1 EXPORT_ES6=1 FORCE_FILESYSTEM=1 ALLOW_MEMORY_GROWTH=1`); run in a Web Worker.
  Do not hardcode `novas_frame`/struct layouts in JS (headers say layout is not fixed) — shim or
  C++ Embind.
- Gotchas:
  - `novas_use_calceph()` calls `calceph_prefetch()`, copying the whole file into the WASM heap
    (doubles RAM). wasm32 cap 4 GiB: de440s.bsp 32.7 MB (easy), de440.bsp 120 MB (fine without
    prefetch), de441 ~3 GB (OOM; use WORKERFS/OPFS + seek-reads, patch out prefetch).
  - No libcurl → app fetches/bundles IERS EOP and leap seconds and passes them in.
  - CORS: host the .bsp on your own bucket/CDN or OPFS; NAIF likely no permissive CORS.
  - f64 precision fine; no threads/SIMD/COOP-COEP needed for a Worker.
- Precedents: PaulMRamirez/cspice-wasm (Emscripten CSPICE, 1.38 MB wasm, worker pool),
  NASA-AMMOS/timecraftjs, u-blusky/sweph-wasm, ephetron (Rust→WASM de440s). Expect ~250–450 KB wasm.
