/**
 * es-MX formats of DESIGN.md section 5, applied to figures the engine already wrote as text.
 *
 * Presentation only: these functions never parse a figure into a number, never round and never
 * compute. They insert thousands separators and the unit around the digits they receive, so what the
 * student reads is exactly what the engine returned. A string that is not a plain decimal is a
 * programming error (DESIGN.md section 5: a figure without provenance does not render).
 */

const DECIMAL = /^(-?)([0-9]+)(\.[0-9]+)?$/;

function conMiles(texto: string): string {
  const partes = DECIMAL.exec(texto);
  if (partes === null) throw new Error(`not a decimal figure: ${JSON.stringify(texto)}`);
  const [, signo = '', enteros = '', decimales = ''] = partes;
  return `${signo}${enteros.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}${decimales}`;
}

/** Money: `$` and thousands separators. The engine already wrote the two decimals. */
export function dinero(texto: string): string {
  const cifra = conMiles(texto);
  return cifra.startsWith('-') ? `-$${cifra.slice(1)}` : `$${cifra}`;
}

/** Unit value: money per published unit, e.g. `$1,800.00 /m²`. */
export function valorUnitario(texto: string, unidad = 'm²'): string {
  return `${dinero(texto)} /${unidad}`;
}

/** A measurement with its published unit, e.g. `250.00 m²`. */
export function medida(texto: string, unidad: string): string {
  return `${conMiles(texto)} ${unidad}`;
}
