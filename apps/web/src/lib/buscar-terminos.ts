/**
 * The glossary search: which terms to suggest for what the reader has typed so far. Pure, so it is
 * tested without a browser; the page script (components/glosario/buscador.ts) only draws the list.
 * Rules of the approved mockup (Figma, «Glosario · maquetación», notes on the search box):
 * - accents, case, extra spaces and invisible characters are ignored; at most 40 characters count;
 * - with 1 or 2 characters only the term's name is compared; from 3, also its plain definition;
 * - order: the name starts with it, a word of the name starts with it, the name contains it, then
 *   only the definition contains it; ties keep alphabetical order.
 * The typed text is never turned into a RegExp, HTML or a URL.
 */

export interface TerminoBuscable {
  readonly id: string;
  readonly termino: string;
  readonly tema: string;
  readonly sencillo: string;
}

export const LARGO_MAXIMO = 40;

/** The first letter of a term, without its accent: «Área común» → «A» (the A–Z index). */
export function letraDe(termino: string): string {
  return termino.normalize('NFD').charAt(0).toUpperCase();
}

/** Lower case, without accents, control or format characters, or extra spaces: «Área  Común» → «area comun». */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\p{M}\p{C}]/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function rango(t: TerminoBuscable, consulta: string): number | null {
  const nombre = normalizar(t.termino);
  if (nombre.startsWith(consulta)) return 0;
  if (nombre.split(/[\s-]+/).some((palabra) => palabra.startsWith(consulta))) return 1;
  if (nombre.includes(consulta)) return 2;
  if (consulta.length >= 3 && normalizar(t.sencillo).includes(consulta)) return 3;
  return null;
}

/** Every term that matches, best match first. Empty for an empty query. */
export function buscar(terminos: readonly TerminoBuscable[], texto: string): readonly TerminoBuscable[] {
  const consulta = normalizar(texto.slice(0, LARGO_MAXIMO));
  if (consulta === '') return [];
  const orden = new Intl.Collator('es-MX', { sensitivity: 'base' });
  return terminos
    .map((t) => ({ t, r: rango(t, consulta) }))
    .filter((x): x is { t: TerminoBuscable; r: number } => x.r !== null)
    .sort((a, b) => a.r - b.r || orden.compare(a.t.termino, b.t.termino))
    .map((x) => x.t);
}

/** Up to `maximo` suggestions, best match first. */
export function sugerir(terminos: readonly TerminoBuscable[], texto: string, maximo = 8): readonly TerminoBuscable[] {
  return buscar(terminos, texto).slice(0, maximo);
}

/**
 * Where the query appears in the term's name, as [start, end) in the original text, to highlight it;
 * null when only the definition matched.
 */
export function tramoCoincidente(termino: string, texto: string): readonly [number, number] | null {
  const consulta = normalizar(texto.slice(0, LARGO_MAXIMO));
  if (consulta === '') return null;
  let plano = '';
  const origen: number[] = [];
  for (let i = 0; i < termino.length; i++) {
    const c = normalizar(termino[i]!) || (/\s/.test(termino[i]!) ? ' ' : '');
    for (const _ of c) origen.push(i);
    plano += c;
  }
  const inicio = plano.indexOf(consulta);
  if (inicio < 0) return null;
  return [origen[inicio]!, origen[inicio + consulta.length - 1]! + 1];
}

/** The count line above the list: «22 términos coinciden; se muestran 5.» */
export function textoConteo(total: number, mostrados: number): string {
  if (total === 0) return 'Ningún término coincide.';
  const base = total === 1 ? '1 término coincide' : `${total} términos coinciden`;
  return mostrados < total ? `${base}; se muestran ${mostrados}.` : `${base}.`;
}
