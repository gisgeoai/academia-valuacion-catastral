/**
 * Whether an edition of the tables may appraise at all.
 *
 * One rule for the whole engine (docs/reglas-valuacion.md section 9 num. 1): a value is computed
 * only with an edition **in force**, or with a **validated** one in explicit practice mode, which
 * the result then says out loud. Land values and construction values are published in the same
 * decree under the same edition, so both ask this.
 *
 * Reaching for a year with no tables, or for an edition that is still a draft, is a normal outcome
 * of a lesson and not a programming error, so the answer is data and nothing is thrown.
 */

import type { EdicionesPublicadas, EdicionTablas, EstadoEdicion } from './puertos/publicacion.ts';

export interface OpcionesEdicion {
  /**
   * Appraise with a `validated` edition, which is published but not yet in force: explicit practice
   * mode of the academy. Off by default.
   */
  readonly modoPractica?: boolean;
}

/** The edition is usable, but the value it gives is not yet in force. */
export interface AvisoEdicionEnPractica {
  readonly codigo: 'edicion-en-practica';
  readonly ejercicio: number;
  readonly estado: EstadoEdicion;
}

/** Why no value can be computed for a fiscal year. */
export type ErrorEdicion =
  | { readonly codigo: 'ejercicio-sin-tablas'; readonly ejercicio: number; readonly mensaje: string }
  | {
      readonly codigo: 'edicion-no-vigente';
      readonly ejercicio: number;
      readonly estado: EstadoEdicion;
      readonly mensaje: string;
    };

export type EdicionAplicable =
  | {
      readonly ok: true;
      readonly edicion: EdicionTablas;
      readonly avisos: readonly AvisoEdicionEnPractica[];
    }
  | { readonly ok: false; readonly error: ErrorEdicion };

/**
 * The edition of a fiscal year, if it is in a state that may appraise.
 *
 * @param tablas - Any published table of values: it only has to know its editions.
 * @param ejercicio - Fiscal year being appraised.
 */
export function edicionAplicable(
  tablas: EdicionesPublicadas,
  ejercicio: number,
  opciones: OpcionesEdicion = {},
): EdicionAplicable {
  const edicion = tablas.edicion(ejercicio);
  if (edicion === undefined) {
    return {
      ok: false,
      error: {
        codigo: 'ejercicio-sin-tablas',
        ejercicio,
        mensaje: `there are no tables of values for fiscal year ${ejercicio}`,
      },
    };
  }
  if (edicion.estado === 'in_force') return { ok: true, edicion, avisos: [] };
  if (edicion.estado === 'validated' && opciones.modoPractica === true) {
    return {
      ok: true,
      edicion,
      avisos: [
        { codigo: 'edicion-en-practica', ejercicio: edicion.ejercicio, estado: edicion.estado },
      ],
    };
  }
  return {
    ok: false,
    error: {
      codigo: 'edicion-no-vigente',
      ejercicio: edicion.ejercicio,
      estado: edicion.estado,
      mensaje: `the ${edicion.ejercicio} edition is ${edicion.estado}: only an edition in force appraises, or a validated one in practice mode`,
    },
  };
}
