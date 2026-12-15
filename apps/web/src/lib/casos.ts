/**
 * The cases of the parcel simulator, as the engine writes them in
 * data/synthetic/2027/simulator_cases.json (packages/motor-valuacion/scripts/casos-simulador.ts).
 * The site reads the file at build time; nothing here computes a figure.
 */

import type { SueloEsperado } from '../../../../packages/motor-valuacion/src/ejercicio-suelo.ts';
import type { MedidasEsperadas } from '../../../../packages/motor-valuacion/src/ejercicio-medir.ts';
import type { UbicacionEsperada } from '../../../../packages/motor-valuacion/src/ejercicio-ubicar.ts';
import type { FormaDelPredio, PosicionEnManzana } from '../../../../packages/motor-valuacion/src/terreno.ts';
import archivo from '../../../../data/synthetic/2027/simulator_cases.json' with { type: 'json' };

export interface Fuente {
  readonly page: number;
  readonly line?: number;
}

export interface RegistroArea {
  readonly code: string;
  readonly kind: string;
  readonly unit_value: string;
  readonly source?: Fuente;
}

export interface RegistroBanda {
  readonly code: string;
  readonly street: string;
  readonly unit_value: string;
  readonly source?: Fuente;
}

/** Step 2, as the engine writes it: the measures, their references and the answer. */
export interface MedirCaso {
  readonly parcel: {
    /** Null for an interior parcel, which by rule has no frontage. */
    readonly frontage_m: string | null;
    readonly depth_m: string;
    readonly area_m2: string;
  };
  readonly minimum_frontage_m: string;
  readonly lot_base: {
    readonly area_code: string;
    readonly depth_m: string;
    readonly area_m2: string;
    readonly from_band: boolean;
    readonly source?: Fuente;
  };
  readonly compared_depth_m: string;
  readonly expected: MedidasEsperadas;
}

export interface CasoSimulador {
  readonly synthetic_key: string;
  readonly recipe: string;
  readonly difficulty: number;
  readonly educational_note: string;
  readonly location: {
    readonly municipality_code: string;
    readonly municipality_name: string;
    readonly zone: string;
    readonly block: string;
    readonly main_access_street: string | null;
    readonly band_code: string | null;
    readonly new_block_containing_area: string | null;
  };
  /** Where the parcel sits in its block, for the sketch. No measurement: those are step 2. */
  readonly sketch: {
    readonly position: PosicionEnManzana;
    readonly shape: FormaDelPredio;
    /** Other published blocks of the same area and zone; the table does not say which ones adjoin. */
    readonly surrounding_blocks: readonly string[];
  };
  readonly locate: {
    readonly area: RegistroArea | null;
    readonly bands: readonly RegistroBanda[];
    readonly expected: UbicacionEsperada;
  };
  /** Null when step 1 ends without a VUS: the case stops there. */
  readonly measure: MedirCaso | null;
  /** Step 3, as the engine writes it (ejercicio-suelo.ts); null when the case stops at step 1. */
  readonly land: SueloCaso | null;
}

/** Step 3: the engine's answer, with the figures of the preview of each position. */
export interface SueloCaso {
  readonly expected: SueloEsperado;
}

export interface ArchivoDelSimulador {
  readonly fiscal_year: number;
  readonly engine_version: string;
  readonly edition_state: 'draft' | 'validated' | 'in_force';
  readonly practice_mode: boolean;
  readonly cases: readonly CasoSimulador[];
}

export const SIMULADOR = archivo as unknown as ArchivoDelSimulador;

/** The chip of a published record (DESIGN.md section 5, `chip-fuente`). */
export function textoFuente(fuente: Fuente | undefined, ejercicio: number): string {
  if (fuente === undefined) return `Decreto 386 · ${ejercicio}`;
  const renglon = fuente.line === undefined ? '' : `, renglón ${fuente.line}`;
  return `Decreto 386 · ${ejercicio} · pág. ${fuente.page}${renglon}`;
}

/** The cases before and after one, in the order of the list; null at either end. */
export function vecinosDelCaso(clave: string): { anterior: string | null; siguiente: string | null } {
  const claves = SIMULADOR.cases.map((c) => c.synthetic_key);
  const i = claves.indexOf(clave);
  if (i === -1) throw new Error(`no simulator case ${clave}`);
  return { anterior: claves[i - 1] ?? null, siguiente: claves[i + 1] ?? null };
}

/** The positions of the case filter, in the order of the Manual (IV.4.1.1 num. 6). */
export const ORDEN_POSICIONES: readonly PosicionEnManzana[] = ['intermedio', 'esquinero', 'cabecero', 'manzanero', 'frentes-no-contiguos', 'interior'];

/** Only the positions that have cases: the filter shows these and the walk crosses these. */
export const POSICIONES_CON_CASOS: readonly PosicionEnManzana[] = ORDEN_POSICIONES.filter((p) =>
  SIMULADOR.cases.some((c) => c.sketch.position === p),
);

/** How many cases each position of the filter has, for the filter and the case menu. */
export const CONTEO_POR_POSICION: readonly { readonly posicion: PosicionEnManzana; readonly casos: number }[] = POSICIONES_CON_CASOS.map(
  (posicion) => ({ posicion, casos: SIMULADOR.cases.filter((c) => c.sketch.position === posicion).length }),
);

export interface CasoVecino {
  readonly clave: string;
  readonly posicion: PosicionEnManzana;
}

export interface VecinosConFiltro {
  readonly posicion: PosicionEnManzana;
  /** Place of the case within its position, from 1, and how many cases the position has. */
  readonly numero: number;
  readonly total: number;
  readonly anterior: CasoVecino | null;
  readonly siguiente: CasoVecino | null;
}

/**
 * The neighbours of a case when the list is filtered by its own position: the cases of that position
 * in the order of the list; past either end, the nearest case of the next (or previous) position with
 * cases. Null only at the very first and very last case of the whole walk.
 */
export function vecinosConFiltro(clave: string): VecinosConFiltro {
  const caso = SIMULADOR.cases.find((c) => c.synthetic_key === clave);
  if (caso === undefined) throw new Error(`no simulator case ${clave}`);
  const recorrido: CasoVecino[] = POSICIONES_CON_CASOS.flatMap((posicion) =>
    SIMULADOR.cases.filter((c) => c.sketch.position === posicion).map((c) => ({ clave: c.synthetic_key, posicion })),
  );
  const i = recorrido.findIndex((v) => v.clave === clave);
  const posicion = caso.sketch.position;
  const dePosicion = recorrido.filter((v) => v.posicion === posicion);
  return {
    posicion,
    numero: dePosicion.findIndex((v) => v.clave === clave) + 1,
    total: dePosicion.length,
    anterior: recorrido[i - 1] ?? null,
    siguiente: recorrido[i + 1] ?? null,
  };
}

/** The educational note of a case, cut at its first colon: a title and, if there is one, a detail. */
export interface PartesDeLaNota {
  readonly titulo: string;
  readonly detalle: string | null;
}

/**
 * Splits the note the engine writes for each case («Predio en esquina: factor de posición 1.10.») into
 * the title of the case in the list and the sentence that follows. Only the text is cut: no word is
 * added and no figure is touched. A note without a colon is all title.
 */
export function partesDeLaNota(nota: string): PartesDeLaNota {
  const sinPunto = (t: string) => t.trim().replace(/\.$/, '');
  const i = nota.indexOf(': ');
  if (i === -1) return { titulo: sinPunto(nota), detalle: null };
  const resto = nota.slice(i + 2).trim();
  return { titulo: sinPunto(nota.slice(0, i)), detalle: resto.charAt(0).toLocaleUpperCase('es-MX') + resto.slice(1) };
}

/** The title of a case by its key, for the list and its previous / next links. */
export function tituloDelCaso(clave: string): string {
  const caso = SIMULADOR.cases.find((c) => c.synthetic_key === clave);
  if (caso === undefined) throw new Error(`no simulator case ${clave}`);
  return partesDeLaNota(caso.educational_note).titulo;
}
