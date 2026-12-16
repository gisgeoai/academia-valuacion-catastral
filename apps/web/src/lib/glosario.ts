/**
 * The glossary: each term in plain words for any reader, and the legal text it rests on, quoted
 * verbatim. The quotes were checked word by word on 9-dic-2026 against the official texts (CFEM with
 * the reform of 1-oct-2026; Reglamento with the reform of 17-mar-2023).
 */

import datos from '../content/glosario/terminos.json' with { type: 'json' };
import { letraDe } from './buscar-terminos.ts';
import type { NombreIcono } from './iconos.ts';
import type { ClaveNorma } from './normas.ts';

export interface CitaGlosario {
  readonly norma: ClaveNorma | 'criterio';
  readonly referencia: string;
  /** The words of the law, verbatim; null when the law does not define the term in one sentence. */
  readonly texto: string | null;
  readonly nota?: string;
}

export interface Termino {
  readonly id: string;
  readonly termino: string;
  readonly sencillo: string;
  readonly cita: CitaGlosario;
}

export interface GrupoGlosario {
  readonly titulo: string;
  /** One line in plain words: what the topic holds (up to 36 characters, one line at 375 px). */
  readonly resumen: string;
  readonly icono: NombreIcono;
  readonly terminos: readonly Termino[];
}

const fuente = datos as { readonly status: string; readonly grupos: readonly GrupoGlosario[] };

/** Spanish alphabetical order: accents and case do not change the order («Área» goes with «A»). */
const ALFABETICO = new Intl.Collator('es-MX', { sensitivity: 'base' });

/** Topics and the terms inside each topic are both in Spanish alphabetical order, to find them fast. */
export const GLOSARIO: { readonly status: string; readonly grupos: readonly GrupoGlosario[] } = {
  status: fuente.status,
  grupos: [...fuente.grupos]
    .sort((a, b) => ALFABETICO.compare(a.titulo, b.titulo))
    .map((g) => ({
      titulo: g.titulo,
      resumen: g.resumen,
      icono: g.icono,
      terminos: [...g.terminos].sort((a, b) => ALFABETICO.compare(a.termino, b.termino)),
    })),
};

export const TERMINOS: readonly Termino[] = GLOSARIO.grupos.flatMap((g) => g.terminos);

/** The anchor of a term on /glosario/, to link a word from any page. */
export function enlaceAlTermino(id: string): string {
  if (!TERMINOS.some((t) => t.id === id)) throw new Error(`unknown glossary term ${id}`);
  return `/glosario/#${id}`;
}

/** The A–Z index: only the letters that start a term, each with its terms in alphabetical order. */
export const INDICE_AZ: readonly { readonly letra: string; readonly terminos: readonly Termino[] }[] = (() => {
  const porLetra = new Map<string, Termino[]>();
  for (const t of [...TERMINOS].sort((a, b) => ALFABETICO.compare(a.termino, b.termino))) {
    const letra = letraDe(t.termino);
    porLetra.set(letra, [...(porLetra.get(letra) ?? []), t]);
  }
  return [...porLetra].map(([letra, terminos]) => ({ letra, terminos }));
})();

export { letraDe };
