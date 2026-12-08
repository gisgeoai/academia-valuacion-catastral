/**
 * Locating the VUC: which published construction unit value applies to a typology, and in which
 * unit of measurement its quantity is measured.
 *
 * Rules: docs/reglas-valuacion.md sections 4.1 (paso PRIMERO and SEGUNDO), 5 and 9 num. 1 and 9,
 * which cite CFEM art. 200 and Manual IV.4.2. One table for the whole state, so the key is the
 * fiscal year and the typology.
 *
 * Like `ubicarVus`, this module reads nothing: it asks the port (ADR-03). Not finding a value is a
 * normal outcome of a lesson, not a programming error, so the result is a discriminated union and
 * nothing is thrown.
 *
 * What it does **not** do is say how old a construction is or how long its typology lasts: the table
 * of useful lives is in RCAT art. 48 fr. I, and the list of which typology has which life is still
 * pending a documentary check against the Gaceta (pending num. 18 of section 10).
 */

import type { UnidadDeMedida } from './construccion.ts';
import { isPositive, numeric, type Decimal } from './decimal.ts';
import {
  edicionAplicable,
  type AvisoEdicionEnPractica,
  type ErrorEdicion,
  type OpcionesEdicion,
} from './edicion.ts';
import type { FuenteRegistro } from './puertos/publicacion.ts';
import type { ClaveTipologia, TablasConstruccion } from './puertos/tablas-construccion.ts';

/** What is asked of the table: a typology of a fiscal year. */
export type ConsultaVuc = ClaveTipologia;

/** Something a lesson has to say about the value it just got. None of these changes a figure. */
export type AvisoVuc = AvisoEdicionEnPractica;

/** Where the VUC of a constructive unit comes from. */
export interface UbicacionVuc {
  /**
   * VUC in pesos per unit of measurement, exactly as published: no rounding happens here, because
   * the Manual fixes the rounding at the applicable unit value and at the value of the unit.
   */
  readonly valorUnitarioConstruccion: Decimal;
  /** Typology as published. */
  readonly tipologia: string;
  /** Category as published, with the notes it carries. */
  readonly categoria: string;
  /** The unit the quantity has to be measured in, which the caller should use rather than declare. */
  readonly unidad: UnidadDeMedida;
  readonly fuente?: FuenteRegistro;
  readonly avisos: readonly AvisoVuc[];
}

/** Why the table gives no VUC for the typology. Every one of these is a teachable outcome. */
export type ErrorVuc =
  | ErrorEdicion
  | {
      readonly codigo: 'tipologia-fuera-de-tabla';
      readonly tipologia: string;
      readonly mensaje: string;
    }
  | {
      readonly codigo: 'sin-valor-publicado';
      readonly tipologia: string;
      readonly mensaje: string;
    };

export type ResultadoVuc =
  | { readonly ok: true; readonly ubicacion: UbicacionVuc }
  | { readonly ok: false; readonly error: ErrorVuc };

/**
 * The typology code ready to compare: without surrounding spaces and in upper case.
 *
 * The decree prints the codes in upper case (`HB3`). Case and spacing are how a code is written, not
 * what it says, so normalizing them invents nothing; nothing else is touched.
 */
export function normalizaTipologia(tipologia: string): string {
  return tipologia.trim().toUpperCase();
}

/**
 * The VUC that applies to a typology, with the unit its quantity is measured in.
 *
 * It appraises only with an edition `in_force`, or with a `validated` one in explicit practice mode
 * (section 9 num. 1), and it refuses a typology published without a value.
 */
export function ubicarVuc(
  consulta: ConsultaVuc,
  tablas: TablasConstruccion,
  opciones: OpcionesEdicion = {},
): ResultadoVuc {
  const edicion = edicionAplicable(tablas, consulta.ejercicio, opciones);
  if (!edicion.ok) return { ok: false, error: edicion.error };

  const tipologia = normalizaTipologia(consulta.tipologia);
  const publicado = tablas.valorUnitarioConstruccion({ ejercicio: consulta.ejercicio, tipologia });
  if (publicado === undefined) {
    return {
      ok: false,
      error: {
        codigo: 'tipologia-fuera-de-tabla',
        tipologia,
        mensaje: `the ${consulta.ejercicio} table of construction values does not list typology ${tipologia}`,
      },
    };
  }

  const valorUnitarioConstruccion = numeric(publicado.valorUnitario);
  if (!isPositive(valorUnitarioConstruccion)) {
    return {
      ok: false,
      error: {
        codigo: 'sin-valor-publicado',
        tipologia: publicado.tipologia,
        mensaje: `typology ${publicado.tipologia} has no published value: it is not valued`,
      },
    };
  }

  return {
    ok: true,
    ubicacion: {
      valorUnitarioConstruccion,
      tipologia: publicado.tipologia,
      categoria: publicado.categoria,
      unidad: publicado.unidad,
      ...(publicado.fuente === undefined ? {} : { fuente: publicado.fuente }),
      avisos: edicion.avisos,
    },
  };
}
