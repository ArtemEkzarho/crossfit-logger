import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    setupFiles: ['test/setup.ts'],
    // The first run downloads a MongoDB binary
    hookTimeout: 180_000,
  },
});
