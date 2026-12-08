import { defineConfig } from 'vitest/config';

// Quality gate of the engine (docs/PLAN.md, phase 2: coverage >= 90 %). The engine is the only place
// where a cadastral value is computed, so a line that no test exercises does not ship.
export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      reporter: ['text-summary'],
      thresholds: { lines: 90, functions: 90, branches: 90, statements: 90 },
    },
  },
});
