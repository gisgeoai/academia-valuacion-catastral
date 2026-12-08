/**
 * The only Node surface the tests use, declared here instead of depending on `@types/node`.
 *
 * The engine is an environment-free package: `tsconfig.json` sets `"types": []` so that nothing in
 * `src/` can reach a file, a network or a clock even by accident (ADR-03, and the port in
 * `src/puertos/`). One test does read the published tables of `data/`, as the caller of the
 * adapters, and this declaration gives it exactly what it needs and nothing else.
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
