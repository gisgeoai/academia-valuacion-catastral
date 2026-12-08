/**
 * Port of the published land-value tables (hexagonal architecture, ADR-03).
 *
 * The engine never reads a file or a database: it asks this port for the records the decree
 * publishes. Today an adapter builds it from the CSV of `data/land_values/<year>/`; tomorrow another
 * one reads `catalog.homogeneous_area` and `catalog.value_band`. Neither belongs here.
 *
 * Keys and rules: docs/reglas-valuacion.md sections 3.2, 3.3, 6.1 and 9 num. 1, 2, 4 and 5.
 * Figures are held as published text and only become exact decimals when a calculation consumes
 * them, so nothing is rounded on the way in.
 */

import type { Numeric } from '../decimal.ts';

/**
 * State of an edition of the tables (docs/reglas-valuacion.md section 6.1, migration 0010).
 *
 * Publishing and entering into force are different moments: the approved unit values start their
 * validity on the first day of January of the following year (CFEM art. 195 fr. III).
 */
export type EstadoEdicion = 'draft' | 'validated' | 'in_force';

/** An edition of the tables of values for one fiscal year. */
export interface EdicionTablas {
  /** Fiscal year the tables are published for, e.g. 2027. */
  readonly ejercicio: number;
  readonly estado: EstadoEdicion;
}

/**
 * Where a record is printed in the official source, so a lesson can cite it and go back to it
 * (data-pipeline/protocolo_validacion.md, traceability).
 */
export interface FuenteRegistro {
  /** Page of the PDF of the decree. */
  readonly pagina: number;
  /** Line inside the page, when the extraction recorded it. */
  readonly linea?: number;
  /** SHA-256 of the PDF the figures were read from. */
  readonly pdfSha256?: string;
}

/**
 * A homogeneous area as the decree publishes it (record type 1 of the protocol).
 *
 * The lot base (frontage, depth and area of the prototype parcel) and the land unit value belong to
 * the area, not to the band: a parcel inside a band uses the lot base of the area that contains its
 * block (docs/reglas-valuacion.md section 3.3, pending num. 2).
 */
export interface AreaHomogenea {
  /** Cadastral code of the municipality, three digits, e.g. '001'. */
  readonly municipio: string;
  readonly ejercicio: number;
  /** Homogeneous zone, two digits. */
  readonly zona: string;
  /** COD of the area, three digits. Never infer the record type from the number (section 9 num. 2). */
  readonly codigo: string;
  /** Land use and hierarchy as published, e.g. 'H3'. */
  readonly tipo: string;
  /** FeB, base frontage in metres. It enters no formula; the factor of frontage uses a fixed 3.50 m. */
  readonly frenteBaseM: Numeric;
  /** FoB, base depth in metres. */
  readonly fondoBaseM: Numeric;
  /** AB, base area in square metres, as published (V2 compares it with FeB × FoB). */
  readonly areaBaseM2: Numeric;
  /** VUS of the area, in pesos per square metre. */
  readonly valorUnitarioM2: Numeric;
  /** Blocks (manzanas) the area covers, three digits each. */
  readonly manzanas: readonly string[];
  readonly fuente?: FuenteRegistro;
}

/**
 * A value band as the decree publishes it (record type 2 of the protocol).
 *
 * A band is a stretch of street inside a single homogeneous area, delimited by whole block frontages
 * (CFEM arts. 189 and 191). Its VUS applies to the whole surface of the parcel, with no strip of
 * depth, and bands are never combined or averaged (section 3.2).
 */
export interface BandaValor {
  readonly municipio: string;
  readonly ejercicio: number;
  readonly zona: string;
  /** COD of the band, three digits (consecutive from 300, RCAT art. 46, but never relied upon). */
  readonly codigo: string;
  /**
   * Street as published. The decree prints this field in a column of 38 bytes, so a long name
   * arrives truncated, and a multi-byte letter cut at the boundary arrives broken. Published data is
   * never corrected (protocol, documented source exceptions): a caller matches what is printed, and
   * a lesson shows the published streets of the block instead of asking the student to type one.
   */
  readonly calle: string;
  /** VUS of the band, in pesos per square metre. */
  readonly valorUnitarioM2: Numeric;
  readonly manzanas: readonly string[];
  readonly fuente?: FuenteRegistro;
}

/** A block of the cadastral key: zone plus block, inside a municipality and a fiscal year. */
export interface ClaveManzana {
  readonly municipio: string;
  readonly ejercicio: number;
  readonly zona: string;
  readonly manzana: string;
}

/** A homogeneous area by its own code (section 9 num. 2). */
export interface ClaveArea {
  readonly municipio: string;
  readonly ejercicio: number;
  readonly codigo: string;
}

/**
 * The published tables, as the engine needs to read them.
 *
 * Areas and bands are separate collections on purpose: both number their COD from the same digits,
 * so the record type is never inferred from the number (V4 warning (j), section 9 num. 2).
 */
export interface TablasSuelo {
  /** The edition of a fiscal year, or undefined when there are no tables for it. */
  edicion(ejercicio: number): EdicionTablas | undefined;
  /** The area that lists the block. V4 guarantees a block belongs to one area of its zone. */
  areaDeManzana(clave: ClaveManzana): AreaHomogenea | undefined;
  /** An area by its COD, for a block created during the year (CFEM art. 198 Bis). */
  areaPorCodigo(clave: ClaveArea): AreaHomogenea | undefined;
  /** Every band that lists the block, in published order. */
  bandasDeManzana(clave: ClaveManzana): readonly BandaValor[];
}
