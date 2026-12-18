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
        entry: resolve(import.meta.dirname, 'src/ephemerides.ts'),
        fileName: 'ephemerides',
        name: 'ephemerides',
      },
      rollupOptions: {
        external: ['jsdom', ...builtinModules],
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
        // rather than uncovered.
        include: ['src/**/*.ts'],
        exclude: ['src/**/*.test.ts', 'src/JPLDETests/**'],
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
      dts({ bundleTypes: true }),
    ],
  } as UserConfig;
});
