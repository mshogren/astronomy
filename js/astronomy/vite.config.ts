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
      dts({ bundleTypes: true, exclude: ['src/placeMatchers.ts'] }),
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
