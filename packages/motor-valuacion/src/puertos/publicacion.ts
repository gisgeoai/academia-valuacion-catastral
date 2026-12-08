/**
 * What every published table of values has in common: the edition it belongs to and where it is
 * printed.
 *
 * Land values and construction values are published in the same decree, under the same edition, so
 * the state of that edition decides whether either of them may appraise. Both ports extend
 * {@link EdicionesPublicadas} and the rule is applied once, in `src/edicion.ts`.
 */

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

/** The editions a table of values knows about. */
export interface EdicionesPublicadas {
  /** The edition of a fiscal year, or undefined when there are no tables for it. */
  edicion(ejercicio: number): EdicionTablas | undefined;
}
