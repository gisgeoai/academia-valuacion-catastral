/**
 * The construction typologies of the 2027 table as glossary entries: code, plain name, an icon, and the
 * «Estructura» and «Techumbre» of its sheet in RCAT art. 48, verbatim (data/catalogs/2027/
 * typology_names.csv, built by data-pipeline/build_typology_names.py). Takes the CSV text, so the page
 * imports it at build time and the tests read it from disk.
 */

import { leerCsv } from './csv.ts';
import type { NombreIcono } from './iconos.ts';
import { NORMAS } from './normas.ts';

export interface TipologiaGlosario {
  readonly id: string;
  readonly codigo: string;
  /** «HD2 · Habitacional regular media». */
  readonly termino: string;
  readonly uso: string;
  readonly sencillo: string;
  readonly estructura: string;
  readonly techumbre: string;
  readonly pagina: number;
  readonly icono: NombreIcono;
}

/** The anchor of a typology in the glossary: /glosario/#tipologia-hd2. */
export const idDeTipologia = (codigo: string) => `tipologia-${codigo.toLowerCase()}`;
export const enlaceAlGlosario = (codigo: string) => `/glosario/#${idDeTipologia(codigo)}`;
export const enlaceAFicha = (pagina: number) => `${NORMAS.RCAT.url}#page=${pagina}`;

const ESPECIALES: readonly [RegExp, NombreIcono][] = [
  [/^alberca/i, 'tipo-alberca'],
  [/^barda/i, 'tipo-barda'],
  [/^cancha/i, 'tipo-cancha'],
  [/^elevador/i, 'tipo-elevador'],
  [/^antena/i, 'tipo-antena'],
  [/^pavimento/i, 'tipo-pavimento'],
  [/^cobertizo/i, 'tipo-cobertizo'],
];

const POR_USO: Readonly<Record<string, NombreIcono>> = {
  H: 'tipo-habitacional',
  C: 'tipo-comercial',
  I: 'tipo-industrial',
  Q: 'tipo-equipamiento',
  E: 'tipo-especial',
};

/** The icon of a typology: its special class where it has one, else its use. */
export function iconoDeTipologia(codigo: string, clase: string): NombreIcono {
  if (codigo.startsWith('E')) {
    const especial = ESPECIALES.find(([patron]) => patron.test(clase));
    if (especial !== undefined) return especial[1];
  }
  return POR_USO[codigo[0] ?? ''] ?? 'tipo-especial';
}

/** The first sentence of an official text, for a one-line description; the whole text stays cited. */
export function primeraOracion(texto: string): string {
  const fin = texto.search(/\.\s/);
  return fin < 0 ? texto : texto.slice(0, fin + 1);
}

export function tipologiasDelCsv(texto: string): TipologiaGlosario[] {
  return leerCsv(texto).map((r) => {
    const codigo = r['code']!;
    const uso = r['use_name']!;
    const clase = r['class_name']!;
    const categoria = r['category']!;
    return {
      id: idDeTipologia(codigo),
      codigo,
      termino: `${codigo} · ${uso} ${clase.toLowerCase()} ${categoria.toLowerCase()}`,
      uso,
      sencillo: `Construcción de uso ${uso.toLowerCase()}, clase ${clase.toLowerCase()} y categoría ${categoria.toLowerCase()}.`,
      estructura: r['structure']!,
      techumbre: r['roof']!,
      pagina: Number(r['rcat_page']),
      icono: iconoDeTipologia(codigo, clase),
    };
  });
}
