/**
 * Presentation helpers of step 3 «suelo». They read what the engine wrote (simulator_cases.json) and
 * what `evaluarSuelo` said; none of them computes, rounds or compares a figure.
 */

import type { CampoSuelo, EvaluacionSuelo, VistaPreviaPosicion } from '../../../../../packages/motor-valuacion/src/ejercicio-suelo.ts';
import type { FactorDelTerreno } from '../../../../../packages/motor-valuacion/src/terreno.ts';
import { GUIAS, type Formula } from '../../content/simulador/guias.ts';
import { NOMBRE_FACTOR } from '../../content/simulador/suelo.ts';
import { medida } from '../../lib/formato.ts';

/** U+202F, a thin space that does not break: «−41 %» stays on one line. */
const ESPACIO_FINO = ' ';

/**
 * The percent change the engine wrote («+10», «0», «-41»), with the typographic minus and «%» after a
 * thin space: «+10 %», «0 %», «−41 %». Null stays null: the row has no base to compare with.
 */
export function textoCambio(cambio: string | null): string | null {
  if (cambio === null) return null;
  if (!/^[+-]?\d+$/.test(cambio)) throw new Error(`not a percent change: ${JSON.stringify(cambio)}`);
  return `${cambio.replace(/^-/, '−')}${ESPACIO_FINO}%`;
}

/** Which notes the preview of FP needs, from the rows the engine wrote. */
export interface NotasVistaPrevia {
  /** No row has a percent: an interior parcel has no base to compare with. */
  readonly sinCifras: boolean;
  /** The interior row changes by other than −50 %: the other six factors are excluded there. */
  readonly interiorDistinto: boolean;
  /** Two or more rows end at the floor of 0.50000, so they give the same value. */
  readonly igualPorPiso: boolean;
}

export function notasVistaPrevia(filas: readonly VistaPreviaPosicion[]): NotasVistaPrevia {
  const interior = filas.find((f) => f.posicion === 'interior');
  return {
    sinCifras: filas.every((f) => f.cambioPorcentual === null),
    interiorDistinto: interior !== undefined && interior.cambioPorcentual !== null && interior.cambioPorcentual !== '-50',
    igualPorPiso: filas.filter((f) => f.cifras?.pisoAplicado === true).length >= 2,
  };
}

export type MarcaDeCampo = 'correcta' | 'incorrecta' | 'con-tus-valores' | 'aviso';

/**
 * What the last check said about a field: nothing while its current answer has not been checked;
 * a notice when it could not be read; wrong with an error; right with the student's own previous
 * figures; otherwise right.
 */
export function marcaDeCampo(evaluacion: EvaluacionSuelo | null, comprobados: readonly CampoSuelo[], campo: CampoSuelo): MarcaDeCampo | undefined {
  if (evaluacion === null) return undefined;
  if (evaluacion.avisos.some((a) => a.campo === campo)) return 'aviso';
  if (!comprobados.includes(campo)) return undefined;
  if (evaluacion.errores.some((e) => e.campo === campo)) return 'incorrecta';
  if (evaluacion.conTusValores.includes(campo)) return 'con-tus-valores';
  return 'correcta';
}

const UNIDAD: Readonly<Record<string, string>> = { Fe: 'm', Fo: 'm', FoB: 'm', H: 'm', AI: 'm²', SP: 'm²', AB: 'm²', AA: 'm²' };

/** The data of a formula, by its letters, with the unit of each one: «FoB = 30.00 m». */
export function datosDeLaFormula(entradas: Readonly<Record<string, string>>): readonly { readonly letra: string; readonly texto: string }[] {
  return Object.entries(entradas).map(([letra, valor]) => {
    const unidad = UNIDAD[letra];
    if (unidad === undefined) throw new Error(`no unit for ${letra}`);
    return { letra, texto: medida(valor, unidad) };
  });
}

/** The formula of a factor in letters, as the guide of step 3 writes it. */
export function formulaDelFactor(factor: FactorDelTerreno): Formula {
  const formula = GUIAS[3].etapas.flatMap((e) => e.formulas).find((f) => f.nombre === NOMBRE_FACTOR[factor]);
  if (formula === undefined) throw new Error(`no formula for ${factor}`);
  return formula;
}

/**
 * What the last check left to do, for the one live summary of the step: the fields to fix (a broken
 * rule or a figure that could not be read) and the fields left empty.
 */
export function conteoDeRevision(evaluacion: EvaluacionSuelo | null): { readonly porRevisar: number; readonly porLlenar: number } {
  if (evaluacion === null) return { porRevisar: 0, porLlenar: 0 };
  const revisar = new Set<CampoSuelo>([
    ...evaluacion.errores.map((e) => e.campo),
    ...evaluacion.avisos.filter((a) => a.codigo !== 'vacio').map((a) => a.campo),
  ]);
  return { porRevisar: revisar.size, porLlenar: evaluacion.avisos.filter((a) => a.codigo === 'vacio').length };
}
