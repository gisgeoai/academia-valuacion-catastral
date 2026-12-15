/**
 * The cases of the parcel simulator (`data/synthetic/<year>/simulator_cases.json`).
 *
 * The simulator does not run the engine in the browser (session 9, maintainer decision): it reads
 * this file, which the engine writes next to the expected results. For each synthetic parcel it
 * carries what the student sees (the location as the exercise declares it, never the answer) and,
 * per step, the published records to choose from and the engine's answer. Steps 1 («ubicar»), 2
 * («medir») and 3 («suelo») so far.
 *
 * Like casos-sinteticos.ts it composes and does not calculate: the records are copied from the
 * published tables through the port (`opcionesDeUbicacion`), the answer of step 1 is read from the
 * expected result the engine already wrote, the one of step 2 comes from `medidasEsperadas` and the one
 * of step 3 from `sueloEsperado`, with the VUS and lot base of that expected result.
 */

import { join } from 'node:path';

import {
  FRENTE_MINIMO,
  medidasEsperadas,
  numeric,
  sueloEsperado,
  type FormaDelPredio,
  type PosicionEnManzana,
  opcionesDeUbicacion,
  toFixed,
  toText,
  type MedidasEsperadas,
  type Numeric,
  type SueloEsperado,
  type TablasDeValores,
  type UbicacionEsperada,
} from '../src/index.ts';
import type { FuenteRegistro } from '../src/puertos/publicacion.ts';
import type { ClaveManzana, TablasSuelo } from '../src/puertos/tablas-suelo.ts';
import type {
  ArchivoDeCasos,
  ArchivoDeResultados,
  CasoSintetico,
  EdicionDeLosCasos,
  ResultadoCaso,
  ResultadoOk,
} from './casos-sinteticos.ts';
import { predioDe } from './casos-sinteticos.ts';

const RAIZ_DATOS = '../../data';

/** A published record as the simulator shows it: figures as text, the page and line it is on. */
export interface FuenteCaso {
  readonly page: number;
  readonly line?: number;
}

export interface RegistroAreaCaso {
  readonly code: string;
  readonly kind: string;
  readonly unit_value: string;
  readonly source?: FuenteCaso;
}

export interface RegistroBandaCaso {
  readonly code: string;
  readonly street: string;
  readonly unit_value: string;
  readonly source?: FuenteCaso;
}

/** Step 2: the measures of the parcel, what each is compared with, and the engine's answer. */
export interface MedirCaso {
  readonly parcel: {
    /** Null for an interior parcel, which by rule has no frontage (Manual IV.4.1.2 num. 2). */
    readonly frontage_m: string | null;
    readonly depth_m: string;
    readonly area_m2: string;
  };
  readonly minimum_frontage_m: string;
  readonly lot_base: {
    readonly area_code: string;
    readonly depth_m: string;
    readonly area_m2: string;
    /** True when the VUS is a band's: taking the lot base of its area is a criterio (section 3.3). */
    readonly from_band: boolean;
    readonly source?: FuenteCaso;
  };
  /** The depth compared with the base depth: half of the measured one in some positions. */
  readonly compared_depth_m: string;
  readonly expected: MedidasEsperadas;
}

export interface CasoSimulador {
  readonly synthetic_key: string;
  readonly recipe: string;
  readonly difficulty: number;
  readonly educational_note: string;
  /** What the exercise declares. The area code of the parcel is the answer of step 1, so it is not here. */
  readonly location: {
    readonly municipality_code: string;
    readonly municipality_name: string;
    readonly zone: string;
    readonly block: string;
    readonly main_access_street: string | null;
    readonly band_code: string | null;
    readonly new_block_containing_area: string | null;
  };
  /**
   * What the block sketch of the case page draws: where the parcel sits in its block and whether it
   * is regular, as the exercise declares them. No measurement: frontage, depth and area are step 2.
   */
  readonly sketch: {
    readonly position: PosicionEnManzana;
    readonly shape: FormaDelPredio;
    /** Other published blocks of the same area and zone. The table does not say which ones adjoin. */
    readonly surrounding_blocks: readonly string[];
  };
  readonly locate: {
    readonly area: RegistroAreaCaso | null;
    readonly bands: readonly RegistroBandaCaso[];
    readonly expected: UbicacionEsperada;
  };
  /** Null when step 1 ends without a VUS: there is nothing to value, so the case stops there. */
  readonly measure: MedirCaso | null;
  /** Step 3: the factors, which ones the rule gives, the results. Null exactly when `measure` is. */
  readonly land: SueloCaso | null;
}

/** Step 3, «suelo»: the engine's answer, which the page compares with through `evaluarSuelo`. */
export interface SueloCaso {
  readonly expected: SueloEsperado;
}

export interface ArchivoDelSimulador {
  readonly schema_version: 1;
  readonly fiscal_year: number;
  readonly engine_version: string;
  readonly edition_state: EdicionDeLosCasos['estado'];
  readonly practice_mode: boolean;
  readonly generated_by: string;
  readonly cases: readonly CasoSimulador[];
}

/** A published figure as text, exactly as the port holds it. */
function texto(valor: Numeric): string {
  return typeof valor === 'string' ? valor : toText(numeric(valor));
}

function fuente(f: FuenteRegistro | undefined): { source?: FuenteCaso } {
  if (f === undefined) return {};
  return { source: f.linea === undefined ? { page: f.pagina } : { page: f.pagina, line: f.linea } };
}

/** The engine's answer to step 1, read from the expected result of the parcel. */
export function ubicacionEsperada(resultado: ResultadoCaso): UbicacionEsperada {
  if (resultado.outcome === 'ok') {
    const suelo = (resultado as ResultadoOk).land;
    return suelo.origin === 'banda'
      ? { tipo: 'banda', codigos: suelo.band_codes }
      : { tipo: 'area', codigo: suelo.area_code };
  }
  if (resultado.outcome === 'banda-ambigua') {
    const candidatos = (resultado.error as { candidatos?: readonly { codigo: string }[] }).candidatos ?? [];
    return { tipo: 'banda-ambigua', codigos: candidatos.map((c) => c.codigo) };
  }
  if (resultado.outcome === 'manzana-fuera-de-tabla') return { tipo: 'manzana-fuera-de-tabla' };
  throw new Error(`${resultado.synthetic_key}: step 1 has no answer for the outcome ${resultado.outcome}`);
}

/** Step 2 of a parcel, with the lot base of the expected result; null when the engine gave no VUS. */
function medirDelCaso(caso: CasoSintetico, resultado: ResultadoCaso, fuenteDelArea: { source?: FuenteCaso }): MedirCaso | null {
  if (resultado.outcome !== 'ok') return null;
  const suelo = (resultado as ResultadoOk).land;
  const t = caso.land;
  const { esperadas, fondoComparadoM } = medidasEsperadas({
    posicion: t.position,
    frenteM: t.frontage_m,
    fondoM: t.depth_m,
    superficieM2: t.area_m2,
    loteBase: { fondoBaseM: suelo.lot_base.depth_m, areaBaseM2: suelo.lot_base.area_m2 },
  });
  return {
    parcel: { frontage_m: t.position === 'interior' ? null : t.frontage_m, depth_m: t.depth_m, area_m2: t.area_m2 },
    minimum_frontage_m: toFixed(FRENTE_MINIMO, 2),
    lot_base: { area_code: suelo.area_code, ...suelo.lot_base, from_band: suelo.origin === 'banda', ...fuenteDelArea },
    compared_depth_m: toFixed(fondoComparadoM, 2),
    expected: esperadas,
  };
}

/** Step 3 of a parcel, with the VUS and lot base of the expected result; null when the engine gave no VUS. */
function sueloDelCaso(caso: CasoSintetico, resultado: ResultadoCaso): SueloCaso | null {
  if (resultado.outcome !== 'ok') return null;
  const suelo = (resultado as ResultadoOk).land;
  const predio = predioDe(caso, { fondoBaseM: suelo.lot_base.depth_m, areaBaseM2: suelo.lot_base.area_m2 });
  return { expected: sueloEsperado(predio, suelo.unit_value) };
}

const MANZANAS_ALREDEDOR = 4;

/**
 * Up to four other blocks of the area record of the case, as published: two before and two after its
 * block, filled from the other side at the ends of the list; the first four when the block is new and
 * not listed yet. An area may have one record per zone: one of another zone gives no blocks.
 */
export function manzanasDeAlrededor(tablas: TablasSuelo, clave: ClaveManzana, areaQueLaContiene: string | null): readonly string[] {
  const area =
    areaQueLaContiene === null
      ? tablas.areaDeManzana(clave)
      : tablas.areaPorCodigo({ municipio: clave.municipio, ejercicio: clave.ejercicio, codigo: areaQueLaContiene });
  if (area === undefined || area.zona !== clave.zona) return [];
  const indice = area.manzanas.indexOf(clave.manzana);
  if (indice === -1) return area.manzanas.slice(0, MANZANAS_ALREDEDOR);
  const ultimoInicio = Math.max(0, area.manzanas.length - MANZANAS_ALREDEDOR - 1);
  const inicio = Math.min(Math.max(0, indice - MANZANAS_ALREDEDOR / 2), ultimoInicio);
  return area.manzanas.slice(inicio, inicio + MANZANAS_ALREDEDOR + 1).filter((m) => m !== clave.manzana);
}

function casoDelSimulador(caso: CasoSintetico, resultado: ResultadoCaso, tablas: TablasDeValores, ejercicio: number): CasoSimulador {
  const u = caso.location;
  const clave: ClaveManzana = { municipio: u.municipality_code, ejercicio, zona: u.zone, manzana: u.block };
  const registros = opcionesDeUbicacion(tablas, clave, u.new_block_containing_area ?? undefined);
  const area = registros.area;
  return {
    synthetic_key: caso.synthetic_key,
    recipe: caso.recipe,
    difficulty: caso.difficulty,
    educational_note: caso.educational_note,
    location: {
      municipality_code: u.municipality_code,
      municipality_name: u.municipality_name,
      zone: u.zone,
      block: u.block,
      main_access_street: u.main_access_street,
      band_code: u.band_code,
      new_block_containing_area: u.new_block_containing_area,
    },
    sketch: {
      position: caso.land.position,
      shape: caso.land.shape,
      surrounding_blocks: manzanasDeAlrededor(tablas, clave, u.new_block_containing_area),
    },
    locate: {
      area:
        area === undefined
          ? null
          : { code: area.codigo, kind: area.tipo, unit_value: texto(area.valorUnitarioM2), ...fuente(area.fuente) },
      bands: registros.bandas.map((b) => ({
        code: b.codigo,
        street: b.calle,
        unit_value: texto(b.valorUnitarioM2),
        ...fuente(b.fuente),
      })),
      expected: ubicacionEsperada(resultado),
    },
    measure: medirDelCaso(caso, resultado, fuente(area?.fuente)),
    land: sueloDelCaso(caso, resultado),
  };
}

/** Every parcel of the file, with what each step of the simulator needs. */
export function casosDelSimulador(
  casos: ArchivoDeCasos,
  resultados: ArchivoDeResultados,
  tablas: TablasDeValores,
): ArchivoDelSimulador {
  const porClave = new Map(resultados.results.map((r) => [r.synthetic_key, r]));
  return {
    schema_version: 1,
    fiscal_year: resultados.fiscal_year,
    engine_version: resultados.engine_version,
    edition_state: resultados.edition_state,
    practice_mode: resultados.practice_mode,
    generated_by: 'packages/motor-valuacion/scripts/resultados-esperados.ts',
    cases: casos.parcels.map((caso) => {
      const resultado = porClave.get(caso.synthetic_key);
      if (resultado === undefined) throw new Error(`${caso.synthetic_key} has no expected result`);
      return casoDelSimulador(caso, resultado, tablas, resultados.fiscal_year);
    }),
  };
}

export function rutaCasosDelSimulador(ejercicio: number, raiz: string = RAIZ_DATOS): string {
  return join(raiz, 'synthetic', String(ejercicio), 'simulator_cases.json');
}
