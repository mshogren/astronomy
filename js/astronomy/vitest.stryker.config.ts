import { defineConfig } from 'vitest/config';

// Stryker runs the unit tests only: browser.test.ts fetches data over HTTP and needs Chrome.
export default defineConfig({
  test: {
    include: ['src/astronomy.test.ts', 'src/placeMatchers.test.ts'],
    globals: true,
    reporters: ['dot'],
  },
});
