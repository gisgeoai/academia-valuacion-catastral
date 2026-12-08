/**
 * Port of the published table of construction values (hexagonal architecture, ADR-03).
 *
 * The decree publishes **one table for the whole state**, unlike land values, which are published
 * per municipality, zone and block: a typology is worth the same in the 125 municipalities
 * (Decreto 386, págs. 722–724; CFEM art. 200). So the key is just the fiscal year and the typology.
 *
 * Today an adapter builds it from `data/catalogs/<year>/construction_unit_values.csv`; tomorrow
 * another one reads `catalog.construction_unit_value`. Neither belongs here.
 */

import type { Numeric } from '../decimal.ts';
import type { UnidadDeMedida } from '../construccion.ts';
import type { EdicionesPublicadas, FuenteRegistro } from './publicacion.ts';
import type { TablasSuelo } from './tablas-suelo.ts';

/** A construction unit value as the decree publishes it. */
export interface ValorUnitarioConstruccion {
  readonly ejercicio: number;
  /**
   * Typology: use letter (H, C, I, Q, E), class letter and category digit 1–4, e.g. 'HB3'
   * (Manual Catastral 2024, cuadro de tipologías).
   */
  readonly tipologia: string;
  /** Category as published, with the notes it carries, e.g. 'BAJA (Malla o similar)'. */
  readonly categoria: string;
  /** Unit the quantity of this typology is measured in. */
  readonly unidad: UnidadDeMedida;
  /** VUC, in pesos per unit of measurement. */
  readonly valorUnitario: Numeric;
  readonly fuente?: FuenteRegistro;
}

/** A typology of a fiscal year. */
export interface ClaveTipologia {
  readonly ejercicio: number;
  readonly tipologia: string;
}

/** The published construction values, as the engine needs to read them. */
export interface TablasConstruccion extends EdicionesPublicadas {
  /** The published value of a typology, or undefined when the table does not list it. */
  valorUnitarioConstruccion(clave: ClaveTipologia): ValorUnitarioConstruccion | undefined;
  /**
   * Every typology of the edition, in published order, so a lesson can offer them instead of asking
   * the student to type a code.
   */
  tipologiasPublicadas(ejercicio: number): readonly ValorUnitarioConstruccion[];
}

/** The whole table of values of an edition: land and construction, which share their edition. */
export type TablasDeValores = TablasSuelo & TablasConstruccion;
