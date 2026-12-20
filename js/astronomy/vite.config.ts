/// <reference types="vitest" />
import { builtinModules } from 'module';
import { resolve } from 'path';
import { defineConfig, UserConfig } from 'vite';
import { webdriverio } from '@vitest/browser-webdriverio';
import checker from 'vite-plugin-checker';
import dts from 'unplugin-dts/vite';

export default defineConfig(({ mode }) => {
  return {
    build: {
      lib: {
        entry: resolve(import.meta.dirname, 'src/astronomy.ts'),
        fileName: 'astronomy',
        name: 'astronomy',
      },
      rollupOptions: {
        external: ['ephemerides', '@tsastro/tsofa', ...builtinModules],
      },
    },
    test: {
      browser: {
        provider: webdriverio(),
        headless: true,
        instances: [
          {
            browser: 'chrome',
          },
        ],
      },
      globals: true,
      // Report only: thresholds are left empty until the baseline is understood (ADR-0008).
      coverage: {
        provider: 'v8',
        // The include list is the denominator: without it, files no test imports are absent
        // rather than uncovered. Matcher files are test helpers, not library code.
        include: ['src/**/*.ts'],
        exclude: [
          'src/**/*.test.ts',
          'src/placeMatchers.ts',
          'src/equatorialCoordinatesMatcher.ts',
        ],
        reporter: ['text-summary', 'html', 'json-summary', 'lcov'],
        thresholds: {},
      },
      // Under GitHub Actions vitest's default reporter adds a job-summary block on every run,
      // which under Stryker's many runs would pile up; use a quiet reporter in CI only.
      ...(process.env.GITHUB_ACTIONS ? { reporters: ['dot'] } : {}),
      threads: {
        singleThread: true,
      },
    },
    plugins: [
      mode !== 'test' &&
        checker({
          typescript: true,
          eslint: {
            lintCommand: 'eslint "./src/**/*.{ts,tsx}"',
          },
        }),
      // The test-only matcher carries a `declare module 'vitest'` augmentation; keep it out of
      // the published declarations (like the ephemerides package's JPLDETests helpers).
      dts({
        bundleTypes: true,
        exclude: [
          'src/placeMatchers.ts',
          'src/equatorialCoordinatesMatcher.ts',
        ],
      }),
    ],
    resolve: {
      alias: {
        ephemerides: resolve(
          import.meta.dirname,
          '../ephemerides/src/ephemerides.ts'
        ),
      },
    },
  } as UserConfig;
});
