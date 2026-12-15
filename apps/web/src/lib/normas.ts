/**
 * The official texts the site cites, with the link to the official PDF and a plain sentence for
 * readers who are not appraisers.
 *
 * Links checked on 9-dic-2026 against the copies the Academia cotejó: the Reglamento and the
 * Decreto 386 are byte for byte the same file; the Código Financiero online carries the reform of
 * POGG 1-oct-2026, whose articles 168 to 200 (Título Quinto, del catastro) have the same text as the
 * version of 19-dic-2025; the Manual is in the Gaceta of 29-may-2024, sección segunda.
 */

import type { Cita } from '../../../../packages/motor-valuacion/src/ejercicio-ubicar.ts';
import indice from '../../../../data/sources/citation_pages.json' with { type: 'json' };

const LEGISLACION = 'https://legislacion.edomex.gob.mx/sites/legislacion.edomex.gob.mx/files/files/pdf';

export type ClaveNorma = 'CFEM' | 'RCAT' | 'Manual' | 'Decreto386';

export interface Norma {
  readonly corto: string;
  readonly nombre: string;
  readonly publicacion: string;
  /** What it is, in one sentence anyone can follow. */
  readonly queEs: string;
  readonly url: string;
}

export const NORMAS: Readonly<Record<ClaveNorma, Norma>> = {
  CFEM: {
    corto: 'CFEM',
    nombre: 'Código Financiero del Estado de México y Municipios, Título Quinto «Del Catastro»',
    publicacion: 'Gaceta del Gobierno, 9-mar-1999; última reforma 1-oct-2026',
    queEs: 'La ley estatal que dice qué es el valor catastral, de qué se compone y cómo se aprueban las tablas de valores.',
    url: `${LEGISLACION}/cod/vig/codvig007.pdf`,
  },
  RCAT: {
    corto: 'Reglamento',
    nombre: 'Reglamento del Título Quinto del Código Financiero del Estado de México y Municipios',
    publicacion: 'Gaceta del Gobierno, 1-ene-2009; última reforma 17-mar-2023',
    queEs: 'Desarrolla la ley: cómo se delimitan las áreas y bandas, y las reglas de construcciones y condominios.',
    url: `${LEGISLACION}/rgl/vig/rglvig117.pdf`,
  },
  Manual: {
    corto: 'Manual Catastral',
    nombre: 'Manual Catastral del Estado de México',
    publicacion: 'Gaceta del Gobierno, 29-may-2024, sección segunda',
    queEs: 'El procedimiento paso a paso que siguen los valuadores, con fórmulas y ejemplos resueltos.',
    url: `${LEGISLACION}/gct/2024/may292.pdf`,
  },
  Decreto386: {
    corto: 'Decreto 386',
    nombre: 'Tablas de valores unitarios de suelo y construcciones 2027 (Decreto 386)',
    publicacion: 'Gaceta del Gobierno, 2-dic-2026, sección segunda',
    queEs: 'Las tablas con el valor por metro cuadrado del suelo de cada zona y manzana de los 125 municipios.',
    url: `${LEGISLACION}/gct/2026/dic022.pdf`,
  },
};

/**
 * The page where each citation starts, in the PDF the official URL serves (data/sources/
 * citation_pages.json, verified against the text layer of each file; a backup that is an extract has
 * other page numbers, so they are never used here). Keyed «norma | referencia».
 */
const PAGINAS: ReadonlyMap<string, number> = new Map(
  (indice.citations as readonly { norma: string; referencia: string; page: number | null }[])
    .filter((c) => typeof c.page === 'number')
    .map((c) => [`${c.norma} | ${c.referencia}`, c.page as number]),
);

/** The page of the official PDF where a citation starts; undefined when the index has none. */
export function paginaDeCita(norma: ClaveNorma, referencia: string): number | undefined {
  return PAGINAS.get(`${norma} | ${referencia}`);
}

/** The official PDF opened at the page of a citation, or at its start if the index has no page. */
export function enlaceANorma(norma: ClaveNorma, referencia: string): string {
  const pagina = paginaDeCita(norma, referencia);
  return pagina === undefined ? NORMAS[norma].url : `${NORMAS[norma].url}#page=${pagina}`;
}

/** The official link of a citation of the engine; a "criterio" has none: the page says who confirms it. */
export function enlaceDeCita(c: Cita): string | null {
  if (c.fuente === 'criterio') return null;
  return enlaceANorma(c.fuente, c.referencia);
}

/** The decree opened at the page of a published record (its page numbers are the PDF's). */
export function enlaceAlDecreto(pagina: number | undefined): string {
  return pagina === undefined ? NORMAS.Decreto386.url : `${NORMAS.Decreto386.url}#page=${pagina}`;
}
