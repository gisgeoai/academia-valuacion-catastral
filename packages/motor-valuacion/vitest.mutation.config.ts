import { defineConfig } from 'vitest/config';

// Vitest configuration for the mutation run only (see stryker.config.json).
//
// Two differences from vitest.config.ts:
//
// 1. `test/tablas-publicadas.test.ts` and `test/precision-tablas.test.ts` are left out. Stryker runs the suite inside a sandbox copy of
//    this package, where the repository's `data/` is not reachable, so that test cannot find the
//    published tables. Its job is to check the **published data** (12,079 records of 125
//    municipalities and the 119 typologies) and the precision of the lookup over all of it, not
//    the logic of the parser, which
//    `test/csv-tablas.test.ts` and `test/tablas-en-memoria.test.ts` cover on their own.
// 2. No coverage: Stryker measures its own per-test coverage, and the line gate would only slow
//    every mutant down.
export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    exclude: ['test/tablas-publicadas.test.ts', 'test/precision-tablas.test.ts', 'test/casos-sinteticos.test.ts', 'test/casos-condominios.test.ts', 'test/casos-simulador.test.ts'],
  },
});
