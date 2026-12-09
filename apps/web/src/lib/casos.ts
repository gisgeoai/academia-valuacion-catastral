/**
 * The cases of the parcel simulator, as the engine writes them in
 * data/synthetic/2027/simulator_cases.json (packages/motor-valuacion/scripts/casos-simulador.ts).
 * The site reads the file at build time; nothing here computes a figure.
 */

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
  };
  readonly locate: {
    readonly area: RegistroArea | null;
    readonly bands: readonly RegistroBanda[];
    readonly expected: UbicacionEsperada;
  };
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
