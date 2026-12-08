/**
 * Useful life of a construction typology (RCAT art. 48 fr. I).
 *
 * Source: Reglamento del Título Quinto del Código Financiero del Estado de México y Municipios,
 * «Del Catastro», artículo 48 fracción I, cuadro de tipologías de construcción (Gaceta del Gobierno
 * del 01-ene-2009, última reforma del 17-mar-2023). The Manual Catastral does **not** carry this
 * table: it tells the appraiser to look the CDA up «en el cuadro de tipologías de construcción»,
 * which is this one (docs/reglas-valuacion.md section 4.2).
 *
 * This is a norm, not published annual data, so it lives in the engine with its citation, the way
 * the five grades of conservation do. It changes only when the Reglamento is reformed, and the
 * groups below are written exactly as the Reglamento prints its six rows, so the table can be read
 * against the source line by line.
 *
 * **It does not cover every typology that has a price.** The 2027 tables publish 119 typologies and
 * this table assigns a useful life to 110 of them: nine priced typologies have no useful life in the
 * Reglamento, which describes them in its catalogue of typologies but leaves them out of this
 * cuadro. The factor of age cannot be computed for those nine from the norm, so this module answers
 * with an error instead of a number (pending num. 20 of section 10, for the IGECEM).
 */

/** The typologies of each useful life, in the order and grouping the Reglamento prints them. */
export const TIPOLOGIAS_POR_VIDA_UTIL: ReadonlyMap<number, readonly string[]> = new Map([
  [15, ['HA1', 'HA2', 'HA3', 'EB1', 'ED1', 'EG1', 'EL1', 'EM1']],
  [20, ['IA1', 'IA2', 'IA3', 'IF1', 'EC2', 'ED2', 'EG2', 'EE1', 'EF2', 'EL2', 'EN1']],
  [
    40,
    [
      'HB1', 'HB2', 'HB3', 'HC1', 'HC2', 'HC3', 'CA1', 'CA2', 'CA3', 'IB1',
      'IB2', 'IB3', 'IG2', 'II1', 'IJ2', 'IK3', 'QA1', 'QA2', 'QE1', 'EA1',
      'EA2', 'EC3', 'EC4', 'EH3', 'EI1', 'EJ2', 'EL3',
    ],
  ],
  [
    60,
    [
      'HD1', 'HD2', 'HD3', 'CB1', 'CB2', 'CB3', 'IC1', 'IC2', 'IC3', 'IH3',
      'IL1', 'QB3', 'QC1', 'QC2', 'QC3', 'QD1', 'QD2', 'QD3', 'QE2', 'QF1',
      'QF2', 'QG3', 'QH1', 'QH2', 'QH3', 'QJ1', 'QK2', 'EH4', 'EK3', 'EK4',
      'CF1', 'CF2', 'CF3',
    ],
  ],
  [
    70,
    [
      'HE1', 'HE2', 'HE3', 'CC1', 'CC2', 'CC3', 'ID1', 'ID2', 'ID3', 'IH4',
      'IM2', 'QI1', 'QI2', 'QI3', 'CF4', 'QD4',
    ],
  ],
  [
    80,
    [
      'HF1', 'HF2', 'HF3', 'HG1', 'HG2', 'HG3', 'CD1', 'CD2', 'CD3', 'CE1',
      'CE2', 'CE3', 'QL1', 'QL2', 'QL3',
    ],
  ],
]);

const VIDA_UTIL_POR_TIPOLOGIA: ReadonlyMap<string, number> = new Map(
  [...TIPOLOGIAS_POR_VIDA_UTIL].flatMap(([vida, tipologias]) =>
    tipologias.map((tipologia): [string, number] => [tipologia, vida]),
  ),
);

/** The Reglamento assigns this typology no useful life, so its factor of age cannot be computed. */
export interface ErrorVidaUtil {
  readonly codigo: 'tipologia-sin-vida-util';
  readonly tipologia: string;
  readonly mensaje: string;
}

export type ResultadoVidaUtil =
  | { readonly ok: true; readonly tipologia: string; readonly vidaUtilAnios: number }
  | { readonly ok: false; readonly error: ErrorVidaUtil };

/**
 * The useful life in years of a typology, to hand to {@link factorEdad}.
 *
 * The code is matched trimmed and in upper case, which is how a code is written rather than what it
 * says. Not finding it is a normal outcome — nine priced typologies of the 2027 tables are not in
 * the cuadro — so the answer is data and nothing is thrown.
 */
export function vidaUtilDeTipologia(tipologia: string): ResultadoVidaUtil {
  const codigo = tipologia.trim().toUpperCase();
  const vidaUtilAnios = VIDA_UTIL_POR_TIPOLOGIA.get(codigo);
  if (vidaUtilAnios === undefined) {
    return {
      ok: false,
      error: {
        codigo: 'tipologia-sin-vida-util',
        tipologia: codigo,
        mensaje: `RCAT art. 48 fr. I assigns no useful life to typology ${codigo}, so its factor of age cannot be computed`,
      },
    };
  }
  return { ok: true, tipologia: codigo, vidaUtilAnios };
}
