/**
 * The cases of the parcel simulator (`data/synthetic/<year>/simulator_cases.json`).
 *
 * The simulator does not run the engine in the browser (session 9, maintainer decision): it reads
 * this file, which the engine writes next to the expected results. For each synthetic parcel it
 * carries what the student sees (the location as the exercise declares it, never the answer) and,
 * per step, the published records to choose from and the engine's answer. Step 1 («ubicar») is the
 * only one so far.
 *
 * Like casos-sinteticos.ts it composes and does not calculate: the records are copied from the
 * published tables through the port (`opcionesDeUbicacion`) and the answer is read from the expected
 * result the engine already wrote.
 */

import { join } from 'node:path';

import {
  numeric,
  type FormaDelPredio,
  type PosicionEnManzana,
  opcionesDeUbicacion,
  toText,
  type Numeric,
  type TablasDeValores,
  type UbicacionEsperada,
} from '../src/index.ts';
import type { FuenteRegistro } from '../src/puertos/publicacion.ts';
import type {
  ArchivoDeCasos,
  ArchivoDeResultados,
  CasoSintetico,
  EdicionDeLosCasos,
  ResultadoCaso,
  ResultadoOk,
} from './casos-sinteticos.ts';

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
  };
  readonly locate: {
    readonly area: RegistroAreaCaso | null;
    readonly bands: readonly RegistroBandaCaso[];
    readonly expected: UbicacionEsperada;
  };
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

function casoDelSimulador(caso: CasoSintetico, resultado: ResultadoCaso, tablas: TablasDeValores, ejercicio: number): CasoSimulador {
  const u = caso.location;
  const registros = opcionesDeUbicacion(
    tablas,
    { municipio: u.municipality_code, ejercicio, zona: u.zone, manzana: u.block },
    u.new_block_containing_area ?? undefined,
  );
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
    sketch: { position: caso.land.position, shape: caso.land.shape },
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
