/**
 * Expected results of the synthetic condominiums (`data/synthetic/<year>/condominiums.json`).
 *
 * The generator in `data-pipeline/generate_synthetic_condominiums.py` writes only the inputs: the
 * modality, TT, each unit with its part, its TP and its private constructions, the common
 * constructions and, when the exercise says so, the indivisos of a memoria descriptiva or of an
 * assembly. This module appraises them with the public surface of the engine, in the order of
 * docs/reglas-valuacion.md section 9 num. 11: locate the VUS of the matrix parcel, locate each VUC
 * and its useful life, then `valorCondominio`. Like casos-sinteticos.ts it composes and does not
 * calculate: every figure is one the engine returned.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  toFixed,
  ubicarVus,
  valorCondominio,
  type Condominio,
  type ErrorCondominio,
  type ModalidadCondominio,
  type OrigenIndiviso,
  type ParteDelCondominio,
  type TablasDeValores,
  type UnidadConstructiva,
  type UnidadPrivativa,
} from '../src/index.ts';
import {
  consultaDeUbicacion,
  dinero,
  origenDelSuelo,
  resultadoConstruccion,
  sinAvisoDeEdicion,
  ubicarConstrucciones,
  type Aviso,
  type ConstruccionCaso,
  type ConstruccionPublicada,
  type EdicionDeLosCasos,
  type OrigenDelSuelo,
  type ResultadoConstruccion,
  type UbicacionCaso,
} from './casos-sinteticos.ts';

const RAIZ_DATOS = '../../data';

// --------------------------------------------------------------------------- inputs (condominiums.json)

export interface UnidadCaso {
  readonly unit_code: string;
  readonly part: ParteDelCondominio;
  readonly private_land_m2: string | null;
  readonly undivided_share_pct: string | null;
  readonly buildings: readonly ConstruccionCaso[];
}

export interface CondominioCaso {
  readonly synthetic_key: string;
  readonly recipe: string;
  readonly difficulty: number;
  readonly educational_note: string;
  readonly expected_outcome: string;
  readonly teaches: readonly string[];
  readonly location: UbicacionCaso;
  readonly modality: ModalidadCondominio;
  readonly land_area_m2: string;
  readonly total_construction_m2: string | null;
  readonly undivided_source: 'memoria-descriptiva' | 'asamblea' | null;
  readonly units: readonly UnidadCaso[];
  readonly common_buildings: readonly ConstruccionCaso[];
}

export interface ArchivoDeCondominios {
  readonly schema_version: number;
  readonly fiscal_year: number;
  readonly condominiums: readonly CondominioCaso[];
}

// --------------------------------------------------------------------------- results

export interface ResultadoCondominioError {
  readonly synthetic_key: string;
  readonly recipe: string;
  readonly outcome: string;
  /** The step that refused: the three of the parcels, or the condominium itself (RCAT art. 63). */
  readonly failed_step: 'land-unit-value' | 'construction-unit-value' | 'useful-life' | 'condominium';
  readonly error: Aviso;
  readonly warnings: readonly Aviso[];
}

export interface ResultadoUnidad {
  readonly unit_code: string;
  readonly part: ParteDelCondominio;
  /** PIN as a percentage, to five decimals. */
  readonly undivided_share_pct: string;
  readonly private_land_m2: string;
  /** TC x PIN, to two decimals. */
  readonly common_land_m2: string;
  readonly private_land_value: string;
  readonly common_land_value: string;
  readonly land_value: string;
  readonly private_buildings: readonly ResultadoConstruccion[];
  readonly private_construction_value: string;
  /** The unit's share of each common construction, in the order they were declared. */
  readonly common_construction_shares: readonly string[];
  readonly common_construction_value: string;
  readonly cadastral_value: string;
}

export interface ResultadoCondominioOk {
  readonly synthetic_key: string;
  readonly recipe: string;
  readonly outcome: 'ok';
  readonly land: OrigenDelSuelo;
  readonly modality: ModalidadCondominio;
  readonly undivided: { readonly origin: OrigenIndiviso; readonly sum_pct: string };
  readonly land_area_m2: string;
  readonly private_land_sum_m2: string;
  /** TC = TT - ΣTP. */
  readonly common_land_m2: string;
  /** CC, the square metres of the common constructions. */
  readonly common_construction_m2: string;
  /** Each common construction valued whole, before the indiviso. */
  readonly common_buildings: readonly ResultadoConstruccion[];
  /** Horizontal units first in a mixed condominium (Manual IV.4.3.4 num. 2 fr. VIII). */
  readonly units: readonly ResultadoUnidad[];
  readonly cadastral_value: string;
  readonly warnings: readonly Aviso[];
}

export type ResultadoCondominioCaso = ResultadoCondominioOk | ResultadoCondominioError;

export interface ArchivoDeResultadosCondominios {
  readonly schema_version: 1;
  readonly fiscal_year: number;
  readonly engine_version: string;
  readonly edition_state: EdicionDeLosCasos['estado'];
  readonly practice_mode: boolean;
  readonly generated_by: string;
  readonly results: readonly ResultadoCondominioCaso[];
}

// --------------------------------------------------------------------------- appraising one case

const indiviso = (valor: Parameters<typeof toFixed>[0]): string => toFixed(valor, 5);
const medida = (valor: Parameters<typeof toFixed>[0]): string => toFixed(valor, 2);

/**
 * The engine's error with its figures as text. They are already rounded by the engine — indivisos to
 * five decimals, areas to two — so writing them at that precision rounds nothing again.
 */
function errorAJson(e: ErrorCondominio): Aviso {
  switch (e.codigo) {
    case 'indivisos-no-cierran':
      return { ...e, suma: indiviso(e.suma), tolerancia: indiviso(e.tolerancia) };
    case 'area-comun-terreno-negativa':
      return { ...e, superficieTerrenoM2: medida(e.superficieTerrenoM2), sumaAreasPrivativasM2: medida(e.sumaAreasPrivativasM2) };
    case 'area-comun-construccion-no-cuadra':
      return { ...e, declarada: medida(e.declarada), esperada: medida(e.esperada) };
    default:
      return { ...e };
  }
}

/** Appraises one synthetic condominium, or says at which step and why the engine refused. */
export function valuarCondominio(
  caso: CondominioCaso,
  tablas: TablasDeValores,
  edicion: EdicionDeLosCasos,
): ResultadoCondominioCaso {
  // Practice mode is one switch: the edition gate of the lookups and the rescue of indivisos that do
  // not close (section 7.2) are both «modo de práctica explícito».
  const opciones = { modoPractica: edicion.estado === 'validated' };
  const base = { synthetic_key: caso.synthetic_key, recipe: caso.recipe };

  const vus = ubicarVus(consultaDeUbicacion(caso.location, edicion), tablas, opciones);
  if (!vus.ok) {
    return { ...base, outcome: vus.error.codigo, failed_step: 'land-unit-value', error: { ...vus.error }, warnings: [] };
  }
  const avisos: Aviso[] = sinAvisoDeEdicion(vus.ubicacion.avisos);

  const unidades: UnidadPrivativa[] = [];
  const publicadasPorUnidad: { unidades: UnidadConstructiva[]; publicadas: ConstruccionPublicada[] }[] = [];
  for (const u of caso.units) {
    const privadas = ubicarConstrucciones(caso.synthetic_key, u.buildings, tablas, edicion);
    if (!privadas.ok) return { ...base, ...privadas.fallo, warnings: avisos };
    publicadasPorUnidad.push(privadas);
    unidades.push({
      identificador: u.unit_code,
      parte: u.part,
      ...(u.private_land_m2 === null ? {} : { areaPrivativaTerrenoM2: u.private_land_m2 }),
      construccionesPrivativas: privadas.unidades,
      ...(u.undivided_share_pct === null ? {} : { indivisoPorcentaje: u.undivided_share_pct }),
    });
  }
  const comunes = ubicarConstrucciones(caso.synthetic_key, caso.common_buildings, tablas, edicion);
  if (!comunes.ok) return { ...base, ...comunes.fallo, warnings: avisos };

  const condominio: Condominio = {
    modalidad: caso.modality,
    superficieTerrenoM2: caso.land_area_m2,
    unidades,
    construccionesComunes: comunes.unidades,
    ...(caso.undivided_source === null ? {} : { origenIndivisos: caso.undivided_source }),
    ...(caso.total_construction_m2 === null ? {} : { superficieConstruccionTotalM2: caso.total_construction_m2 }),
  };
  const resultado = valorCondominio(condominio, vus.ubicacion.valorUnitarioSuelo, opciones);
  if (!resultado.ok) {
    return { ...base, outcome: resultado.error.codigo, failed_step: 'condominium', error: errorAJson(resultado.error), warnings: avisos };
  }
  const valor = resultado.valor;
  const porIdentificador = new Map(caso.units.map((u, i) => [u.unit_code, publicadasPorUnidad[i]]));

  return {
    ...base,
    outcome: 'ok',
    land: origenDelSuelo(vus.ubicacion),
    modality: valor.modalidad,
    undivided: { origin: valor.indivisos.origen, sum_pct: indiviso(valor.indivisos.suma) },
    land_area_m2: medida(valor.superficieTerrenoM2),
    private_land_sum_m2: medida(valor.sumaAreasPrivativasTerrenoM2),
    common_land_m2: medida(valor.areaComunTerrenoM2),
    common_construction_m2: medida(valor.areaComunConstruccionM2),
    common_buildings: valor.construccionesComunes.map((v, i) =>
      resultadoConstruccion(v, comunes.unidades[i] as UnidadConstructiva, comunes.publicadas[i] as ConstruccionPublicada),
    ),
    units: valor.unidades.map((v) => {
      const declaradas = porIdentificador.get(v.identificador);
      if (declaradas === undefined) throw new Error(`${caso.synthetic_key}: the engine returned unit ${v.identificador}`);
      return {
        unit_code: v.identificador,
        part: v.parte,
        undivided_share_pct: indiviso(v.indiviso.porcentaje),
        private_land_m2: medida(v.areaPrivativaTerrenoM2),
        common_land_m2: medida(v.areaComunTerrenoM2),
        private_land_value: dinero(v.valorTerrenoPrivativo),
        common_land_value: dinero(v.valorTerrenoComun),
        land_value: dinero(v.valorTerreno),
        private_buildings: v.construccionesPrivativas.map((c, i) =>
          resultadoConstruccion(c, declaradas.unidades[i] as UnidadConstructiva, declaradas.publicadas[i] as ConstruccionPublicada),
        ),
        private_construction_value: dinero(v.valorConstruccionPrivativa),
        common_construction_shares: v.construccionesComunes.map(dinero),
        common_construction_value: dinero(v.valorConstruccionComun),
        cadastral_value: dinero(v.valorCatastral),
      };
    }),
    cadastral_value: dinero(valor.valorCatastralTotal),
    warnings: [...avisos, ...valor.avisos.map((aviso) => ({ ...aviso }))],
  };
}

export function leerCondominios(ejercicio: number, raiz: string = RAIZ_DATOS): ArchivoDeCondominios {
  const ruta = join(raiz, 'synthetic', String(ejercicio), 'condominiums.json');
  return JSON.parse(readFileSync(ruta, 'utf8')) as ArchivoDeCondominios;
}

/** Every condominium of the file, appraised, with the edition and engine version they depend on. */
export function resultadosCondominios(
  casos: ArchivoDeCondominios,
  tablas: TablasDeValores,
  edicion: EdicionDeLosCasos,
  versionMotor: string,
): ArchivoDeResultadosCondominios {
  if (casos.fiscal_year !== edicion.ejercicio) {
    throw new Error(`the condominiums are for ${casos.fiscal_year} and the edition for ${edicion.ejercicio}`);
  }
  return {
    schema_version: 1,
    fiscal_year: edicion.ejercicio,
    engine_version: versionMotor,
    edition_state: edicion.estado,
    practice_mode: edicion.estado === 'validated',
    generated_by: 'packages/motor-valuacion/scripts/resultados-esperados.ts',
    results: casos.condominiums.map((caso) => valuarCondominio(caso, tablas, edicion)),
  };
}

export function rutaResultadosCondominios(ejercicio: number, raiz: string = RAIZ_DATOS): string {
  return join(raiz, 'synthetic', String(ejercicio), 'expected_condominium_results.json');
}
