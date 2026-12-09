/**
 * Useful life of a construction typology (RCAT art. 48 fr. I; Manual IV.4.2.1 num. 1).
 *
 * Two published sources carry the cuadro de tipologías de construcción, and they agree:
 *
 * - **Reglamento** del Título Quinto del Código Financiero del Estado de México y Municipios, «Del
 *   Catastro», artículo 48 fracción I (Gaceta del Gobierno del 01-ene-2009, última reforma del
 *   17-mar-2023): 110 typologies in six rows.
 * - **Manual Catastral** del Estado de México, apartado IV.4.2.1 núm. 1, folio 61 (Gaceta del
 *   Gobierno del 29-may-2024, Sección Segunda, Tomo CCXVII No. 95): the same six rows with **119**
 *   typologies. It is printed as an **image**, which is why a search of the text layer did not find it
 *   when this module was first written. Cotejado on 09-dic-2026: the 110 typologies of the Reglamento
 *   are all there, each with the same useful life, plus the nine below.
 *
 * Together they cover exactly the 119 typologies the 2027 tables price. The nine that only the Manual
 * prints are kept apart, so a lesson can say which source gives each life (docs/reglas-valuacion.md
 * section 4.2; pending num. 20, closed by this cotejo).
 *
 * This is a norm, not published annual data, so it lives in the engine with its citation, the way
 * the five grades of conservation do. The groups below are written exactly as each source prints its
 * rows, so the table can be read against the source line by line.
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

/**
 * The nine typologies the Manual's cuadro adds to the Reglamento's, in the row and the order the
 * Manual prints them (Manual IV.4.2.1 num. 1, folio 61, Gaceta 29-may-2024). The Reglamento describes
 * them in its catalogue of typologies but leaves them out of the cuadro of art. 48 fr. I.
 */
export const TIPOLOGIAS_SOLO_EN_MANUAL: ReadonlyMap<number, readonly string[]> = new Map([
  [15, ['ES1']],
  [20, ['ER1']],
  [40, ['IK4', 'IQ2', 'EQ1', 'EQ2', 'ER2', 'ES2']],
  [60, ['QE3']],
]);

/** Which published cuadro gives the useful life of a typology. */
export type FuenteVidaUtil = 'reglamento-y-manual' | 'solo-manual';

function porTipologia(
  cuadro: ReadonlyMap<number, readonly string[]>,
  fuente: FuenteVidaUtil,
): [string, { readonly vida: number; readonly fuente: FuenteVidaUtil }][] {
  return [...cuadro].flatMap(([vida, tipologias]) =>
    tipologias.map((tipologia): [string, { vida: number; fuente: FuenteVidaUtil }] => [
      tipologia,
      { vida, fuente },
    ]),
  );
}

const VIDA_UTIL_POR_TIPOLOGIA: ReadonlyMap<string, { readonly vida: number; readonly fuente: FuenteVidaUtil }> =
  new Map([
    ...porTipologia(TIPOLOGIAS_POR_VIDA_UTIL, 'reglamento-y-manual'),
    ...porTipologia(TIPOLOGIAS_SOLO_EN_MANUAL, 'solo-manual'),
  ]);

/** No published cuadro assigns this code a useful life, so its factor of age cannot be computed. */
export interface ErrorVidaUtil {
  readonly codigo: 'tipologia-sin-vida-util';
  readonly tipologia: string;
  readonly mensaje: string;
}

export type ResultadoVidaUtil =
  | {
      readonly ok: true;
      readonly tipologia: string;
      readonly vidaUtilAnios: number;
      /** 'solo-manual' for the nine typologies the Reglamento's cuadro leaves out. */
      readonly fuente: FuenteVidaUtil;
    }
  | { readonly ok: false; readonly error: ErrorVidaUtil };

/**
 * The useful life in years of a typology, to hand to {@link factorEdad}.
 *
 * The code is matched trimmed and in upper case, which is how a code is written rather than what it
 * says. Every typology the 2027 tables price has a useful life; a code that is not a published
 * typology is a normal outcome of a lesson, so the answer is data and nothing is thrown.
 */
export function vidaUtilDeTipologia(tipologia: string): ResultadoVidaUtil {
  const codigo = tipologia.trim().toUpperCase();
  const encontrada = VIDA_UTIL_POR_TIPOLOGIA.get(codigo);
  if (encontrada === undefined) {
    return {
      ok: false,
      error: {
        codigo: 'tipologia-sin-vida-util',
        tipologia: codigo,
        mensaje: `neither RCAT art. 48 fr. I nor Manual IV.4.2.1 num. 1 assigns a useful life to ${codigo}, so its factor of age cannot be computed`,
      },
    };
  }
  return { ok: true, tipologia: codigo, vidaUtilAnios: encontrada.vida, fuente: encontrada.fuente };
}
