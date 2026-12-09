/**
 * The only Node surface the tests use, declared here instead of depending on `@types/node`.
 *
 * The engine is an environment-free package: `tsconfig.json` sets `"types": []` so that nothing in
 * `src/` can reach a file, a network or a clock even by accident (ADR-03, and the port in
 * `src/puertos/`). Two tests and `scripts/` read `data/` as callers of the adapters, and this
 * declaration gives them exactly what they need and nothing else.
 */

declare module 'node:fs' {
  export function existsSync(path: string): boolean;
  export function readFileSync(path: string, encoding: 'utf8'): string;
  export function readdirSync(
    path: string,
    options: { readonly withFileTypes: true },
  ): readonly { readonly name: string; isDirectory(): boolean }[];
}

declare module 'node:path' {
  export function join(...segmentos: readonly string[]): string;
}

declare module 'node:fs' {
  export function writeFileSync(path: string, data: string): void;
}

/** Only what `scripts/resultados-esperados.ts` reads: its flags, and where it reports failure. */
declare const process: {
  readonly argv: readonly string[];
  exitCode: number | undefined;
};
