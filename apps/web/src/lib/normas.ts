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

const LEGISLACION = 'https://legislacion.edomex.gob.mx/sites/legislacion.edomex.gob.mx/files/files/pdf';
const REPOSITORIO = 'https://github.com/gisgeoai/academia-valuacion-catastral/blob/main';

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

/** The official link of a citation of the engine; a "criterio" goes to the open question it belongs to. */
export function enlaceDeCita(c: Cita): string {
  if (c.fuente === 'criterio') return `${REPOSITORIO}/docs/reglas-valuacion.md#10-pendientes-de-confirmación`;
  return NORMAS[c.fuente].url;
}

/** The decree opened at the page of a published record (its page numbers are the PDF's). */
export function enlaceAlDecreto(pagina: number | undefined): string {
  return pagina === undefined ? NORMAS.Decreto386.url : `${NORMAS.Decreto386.url}#page=${pagina}`;
}
