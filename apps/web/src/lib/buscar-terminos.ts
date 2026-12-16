/**
 * The glossary search: which terms to suggest for what the reader has typed so far. Pure, so it is
 * tested without a browser; the page script (components/glosario/buscador.ts) only draws the list.
 * Accents and case are ignored, so «area» finds «Área homogénea».
 */

export interface TerminoBuscable {
  readonly id: string;
  readonly termino: string;
  readonly tema: string;
  readonly sencillo: string;
}

/** Lower case, without accents or extra spaces: «Área  Común» → «area comun». */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * How well a term matches: 0 its name starts with the query, 1 a word of its name does, 2 its name
 * contains it, 3 only its plain definition does; null when nothing matches.
 */
function rango(t: TerminoBuscable, consulta: string): number | null {
  const nombre = normalizar(t.termino);
  if (nombre.startsWith(consulta)) return 0;
  if (nombre.split(/[\s-]+/).some((palabra) => palabra.startsWith(consulta))) return 1;
  if (nombre.includes(consulta)) return 2;
  if (normalizar(t.sencillo).includes(consulta)) return 3;
  return null;
}

/** Up to `maximo` suggestions, best match first; ties keep alphabetical order. From the first letter. */
export function sugerir(
  terminos: readonly TerminoBuscable[],
  texto: string,
  maximo = 8,
): readonly TerminoBuscable[] {
  const consulta = normalizar(texto);
  if (consulta === '') return [];
  const orden = new Intl.Collator('es-MX', { sensitivity: 'base' });
  return terminos
    .map((t) => ({ t, r: rango(t, consulta) }))
    .filter((x): x is { t: TerminoBuscable; r: number } => x.r !== null)
    .sort((a, b) => a.r - b.r || orden.compare(a.t.termino, b.t.termino))
    .slice(0, maximo)
    .map((x) => x.t);
}
