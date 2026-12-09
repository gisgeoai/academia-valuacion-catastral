/**
 * The glossary: each term in plain words for any reader, and the legal text it rests on, quoted
 * verbatim. The quotes were checked word by word on 9-dic-2026 against the official texts (CFEM with
 * the reform of 1-oct-2026; Reglamento with the reform of 17-mar-2023).
 */

import datos from '../content/glosario/terminos.json' with { type: 'json' };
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
  readonly terminos: readonly Termino[];
}

export const GLOSARIO = datos as { readonly status: string; readonly grupos: readonly GrupoGlosario[] };

export const TERMINOS: readonly Termino[] = GLOSARIO.grupos.flatMap((g) => g.terminos);

/** The anchor of a term on /glosario/, to link a word from any page. */
export function enlaceAlTermino(id: string): string {
  if (!TERMINOS.some((t) => t.id === id)) throw new Error(`unknown glossary term ${id}`);
  return `/glosario/#${id}`;
}
