/**
 * Expected results of the synthetic parcels (`data/synthetic/<year>/parcels.json`).
 *
 * The generator in `data-pipeline/generate_synthetic_parcels.py` writes only the inputs of each
 * exercise. This module appraises them with the public surface of the engine, step by step and in
 * the order of docs/reglas-valuacion.md section 9: locate the VUS, locate each VUC and its useful
 * life, then `valorCatastral`. It composes, it does not calculate: every figure in the result is one
 * the engine returned, rendered with the decimals the engine already rounded it to.
 *
 * It lives outside `src/` because it reads files (the engine never does, ADR-03) and because it is
 * the caller of the engine, as the simulator will be.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  leerAreasPublicadas,
  leerBandasPublicadas,
  leerValoresConstruccion,
} from '../src/adaptadores/csv-tablas.ts';
import {
  tablasEnMemoria,
  toFixed,
  ubicarVuc,
  ubicarVus,
  valorCatastral,
  vidaUtilDeTipologia,
  type Decimal,
  type EstadoEdicion,
  type FuenteVidaUtil,
  type FormaDelPredio,
  type GradoConservacion,
  type Numeric,
  type PosicionEnManzana,
  type Predio,
  type TablasDeValores,
  type UnidadConstructiva,
  type UnidadDeMedida,
  type ValorUnidadConstructiva,
  type ConsultaVus,
  type UbicacionVus,
} from '../src/index.ts';

const RAIZ_DATOS = '../../data';

/** The edition state the expected results are computed with, and why it is not read from the database. */
export interface EdicionDeLosCasos {
  readonly ejercicio: number;
  /**
   * The state lives in `catalog.value_table_edition` (migration 0010) and changes only through
   * `promote_edition.py`. The expected results are versioned files, so they declare the state they
   * were computed under; when the edition reaches `in_force` they are regenerated.
   */
  readonly estado: EstadoEdicion;
}

export const EDICION_2027: EdicionDeLosCasos = { ejercicio: 2027, estado: 'validated' };

// --------------------------------------------------------------------------- inputs (parcels.json)

export interface UbicacionCaso {
  readonly municipality_code: string;
  readonly municipality_name: string;
  readonly zone: string;
  readonly block: string;
  readonly area_code: string;
  readonly main_access_street: string | null;
  readonly band_code: string | null;
  readonly new_block_containing_area: string | null;
}

export interface TerrenoCaso {
  readonly position: PosicionEnManzana;
  readonly shape: FormaDelPredio;
  readonly frontage_m: string;
  readonly depth_m: string;
  readonly area_m2: string;
  readonly inscribed_area_m2?: string;
  readonly slope_height_m?: string;
  readonly usable_area_m2?: string;
}

export interface ConstruccionCaso {
  readonly typology: string;
  readonly unit: UnidadDeMedida;
  readonly quantity: string;
  readonly age_years: number;
  readonly conservation: GradoConservacion;
  readonly levels: number;
}

export interface CasoSintetico {
  readonly synthetic_key: string;
  readonly recipe: string;
  readonly difficulty: number;
  readonly educational_note: string;
  readonly expected_outcome: string;
  readonly teaches: readonly string[];
  readonly location: UbicacionCaso;
  readonly land: TerrenoCaso;
  readonly buildings: readonly ConstruccionCaso[];
}

export interface ArchivoDeCasos {
  readonly schema_version: number;
  readonly fiscal_year: number;
  readonly parcels: readonly CasoSintetico[];
}

// --------------------------------------------------------------------------- results

/** Something the engine said about a figure; the practice-mode notice is reported once, per file. */
export type Aviso = Readonly<Record<string, unknown>>;

export interface ResultadoError {
  readonly synthetic_key: string;
  readonly recipe: string;
  readonly outcome: string;
  /** The step of section 9 that refused: where the simulator shows the error. */
  readonly failed_step: 'land-unit-value' | 'construction-unit-value' | 'useful-life';
  readonly error: Aviso;
  readonly warnings: readonly Aviso[];
}

export interface ResultadoConstruccion {
  readonly typology: string;
  readonly category: string;
  readonly unit: UnidadDeMedida;
  readonly unit_value: string;
  readonly source_page: number | null;
  readonly useful_life_years: number;
  /** Which published cuadro gives it: both, or the Manual alone (src/vida-util.ts). */
  readonly useful_life_source: FuenteVidaUtil;
  readonly quantity: string;
  readonly factors: {
    readonly age: string;
    readonly conservation: string;
    readonly levels: string;
    readonly age_and_levels_cancelled: boolean;
    readonly product: string;
    readonly applicable: string;
    readonly floor_applied: boolean;
  };
  readonly applicable_unit_value: string;
  readonly value: string;
}

export interface ResultadoOk {
  readonly synthetic_key: string;
  readonly recipe: string;
  readonly outcome: 'ok';
  readonly land: {
    readonly unit_value: string;
    readonly origin: 'area' | 'banda';
    readonly area_code: string;
    readonly zone: string;
    readonly band_codes: readonly string[];
    readonly band_street: string | null;
    readonly lot_base: { readonly depth_m: string; readonly area_m2: string };
    readonly source: { readonly page: number; readonly line: number | null } | null;
    readonly factors: {
      readonly frontage: string;
      readonly depth: string;
      readonly irregularity: string;
      readonly area: string;
      readonly topography: string;
      readonly position: string;
      readonly restriction: string;
      readonly product: string;
      readonly applicable: string;
      readonly floor_applied: boolean;
    };
    readonly applicable_unit_value: string;
    readonly value: string;
  };
  readonly buildings: readonly ResultadoConstruccion[];
  readonly construction_value: string;
  readonly cadastral_value: string;
  readonly warnings: readonly Aviso[];
}

export type ResultadoCaso = ResultadoOk | ResultadoError;

export interface ArchivoDeResultados {
  readonly schema_version: 1;
  readonly fiscal_year: number;
  readonly engine_version: string;
  readonly edition_state: EstadoEdicion;
  /** True when the edition is `validated`: every result is practice, not an appraisal in force. */
  readonly practice_mode: boolean;
  readonly generated_by: string;
  readonly results: readonly ResultadoCaso[];
}

// --------------------------------------------------------------------------- reading the tables

/** The published tables of one fiscal year, read from `data/` and indexed by the in-memory adapter. */
export function tablasPublicadas(edicion: EdicionDeLosCasos, raiz: string = RAIZ_DATOS): TablasDeValores {
  const suelo = join(raiz, 'land_values', String(edicion.ejercicio));
  if (!existsSync(suelo)) {
    throw new Error(`the published tables are not at ${suelo}: run this from packages/motor-valuacion`);
  }
  const carpetas = readdirSync(suelo, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(suelo, e.name, 'homogeneous_areas.csv')))
    .map((e) => e.name)
    .toSorted();
  const areas = carpetas.flatMap((c) =>
    leerAreasPublicadas(readFileSync(join(suelo, c, 'homogeneous_areas.csv'), 'utf8'), edicion.ejercicio),
  );
  const bandas = carpetas.flatMap((c) =>
    leerBandasPublicadas(readFileSync(join(suelo, c, 'value_bands.csv'), 'utf8'), edicion.ejercicio),
  );
  const catalogo = join(raiz, 'catalogs', String(edicion.ejercicio), 'construction_unit_values.csv');
  const valoresConstruccion = leerValoresConstruccion(readFileSync(catalogo, 'utf8'), edicion.ejercicio);
  return tablasEnMemoria({
    ediciones: [{ ejercicio: edicion.ejercicio, estado: edicion.estado }],
    areas,
    bandas,
    valoresConstruccion,
  });
}

export function leerCasos(ejercicio: number, raiz: string = RAIZ_DATOS): ArchivoDeCasos {
  const ruta = join(raiz, 'synthetic', String(ejercicio), 'parcels.json');
  return JSON.parse(readFileSync(ruta, 'utf8')) as ArchivoDeCasos;
}

// --------------------------------------------------------------------------- appraising one case

export const dinero = (valor: Decimal): string => toFixed(valor, 2);
export const factor = (valor: Decimal): string => toFixed(valor, 5);
/**
 * A measurement of the published lot base, to two decimals. The tables print it in whole metres, so
 * this pads (26 -> 26.00) and never rounds a published figure. `String()` of a Decimal would write
 * «[object Object]».
 */
const medida = (valor: Decimal): string => toFixed(valor, 2);

/** The practice-mode notice repeats on every lookup; the file states the mode once instead. */
export function sinAvisoDeEdicion(avisos: readonly { readonly codigo: string }[]): Aviso[] {
  return avisos.filter((aviso) => aviso.codigo !== 'edicion-en-practica').map((aviso) => ({ ...aviso }));
}

/** The parcel of an exercise, with the lot base of its area, as the engine appraises it. */
export function predioDe(caso: CasoSintetico, loteBase: { fondoBaseM: Numeric; areaBaseM2: Numeric }): Predio {
  const t = caso.land;
  return {
    superficieM2: t.area_m2,
    frenteM: t.frontage_m,
    fondoM: t.depth_m,
    posicion: t.position,
    forma: t.shape,
    loteBase,
    ...(t.inscribed_area_m2 === undefined ? {} : { areaInscritaM2: t.inscribed_area_m2 }),
    ...(t.slope_height_m === undefined ? {} : { alturaM: t.slope_height_m }),
    ...(t.usable_area_m2 === undefined ? {} : { areaAprovechableM2: t.usable_area_m2 }),
  };
}

/** The query that locates the VUS of a synthetic exercise: municipality, zone, block and main access. */
export function consultaDeUbicacion(u: UbicacionCaso, edicion: EdicionDeLosCasos): ConsultaVus {
  return {
    municipio: u.municipality_code,
    ejercicio: edicion.ejercicio,
    zona: u.zone,
    manzana: u.block,
    ...(u.main_access_street === null ? {} : { calleAccesoPrincipal: u.main_access_street }),
    ...(u.band_code === null ? {} : { codigoBanda: u.band_code }),
    ...(u.new_block_containing_area === null
      ? {}
      : { manzanaNueva: { codigoArea: u.new_block_containing_area } }),
  };
}

/** Where the VUS came from, as the results file records it for parcels and condominiums alike. */
export interface OrigenDelSuelo {
  readonly unit_value: string;
  readonly origin: 'area' | 'banda';
  readonly area_code: string;
  readonly zone: string;
  readonly band_codes: readonly string[];
  readonly band_street: string | null;
  readonly source: { readonly page: number; readonly line: number | null } | null;
}

export function origenDelSuelo(ubicacion: UbicacionVus): OrigenDelSuelo {
  return {
    unit_value: dinero(ubicacion.valorUnitarioSuelo),
    origin: ubicacion.origen,
    area_code: ubicacion.area.codigo,
    zone: ubicacion.area.zona,
    band_codes: ubicacion.banda?.codigos ?? [],
    band_street: ubicacion.banda?.calle ?? null,
    source:
      ubicacion.fuente === undefined
        ? null
        : { page: ubicacion.fuente.pagina, line: ubicacion.fuente.linea ?? null },
  };
}

/** What the published tables say about a construction, beyond what the engine values it with. */
export interface ConstruccionPublicada {
  readonly categoria: string;
  readonly pagina: number | null;
  readonly fuenteVida: FuenteVidaUtil;
}

/** The step of section 9 that refused, and the engine's error, as the results file records it. */
export interface Fallo {
  readonly outcome: string;
  readonly failed_step: ResultadoError['failed_step'];
  readonly error: Aviso;
}

/**
 * Locates the VUC and the useful life of each construction, in the order they were declared.
 * Shared by the parcels and the condominiums: the engine values both with the same unidad constructiva.
 */
export function ubicarConstrucciones(
  clave: string,
  construcciones: readonly ConstruccionCaso[],
  tablas: TablasDeValores,
  edicion: EdicionDeLosCasos,
):
  | { readonly ok: true; readonly unidades: UnidadConstructiva[]; readonly publicadas: ConstruccionPublicada[] }
  | { readonly ok: false; readonly fallo: Fallo } {
  const opciones = { modoPractica: edicion.estado === 'validated' };
  const unidades: UnidadConstructiva[] = [];
  const publicadas: ConstruccionPublicada[] = [];
  for (const c of construcciones) {
    const vuc = ubicarVuc({ ejercicio: edicion.ejercicio, tipologia: c.typology }, tablas, opciones);
    if (!vuc.ok) {
      return { ok: false, fallo: { outcome: vuc.error.codigo, failed_step: 'construction-unit-value', error: { ...vuc.error } } };
    }
    if (vuc.ubicacion.unidad !== c.unit) {
      throw new Error(
        `${clave}: ${c.typology} is published in ${vuc.ubicacion.unidad}, the case measures it in ${c.unit}`,
      );
    }
    const vida = vidaUtilDeTipologia(c.typology);
    if (!vida.ok) {
      return { ok: false, fallo: { outcome: vida.error.codigo, failed_step: 'useful-life', error: { ...vida.error } } };
    }
    unidades.push({
      cantidad: c.quantity,
      unidad: vuc.ubicacion.unidad,
      valorUnitarioConstruccion: vuc.ubicacion.valorUnitarioConstruccion,
      anios: c.age_years,
      vidaUtilAnios: vida.vidaUtilAnios,
      conservacion: c.conservation,
      niveles: c.levels,
      tipologia: vuc.ubicacion.tipologia,
    });
    publicadas.push({
      categoria: vuc.ubicacion.categoria,
      pagina: vuc.ubicacion.fuente?.pagina ?? null,
      fuenteVida: vida.fuente,
    });
  }
  return { ok: true, unidades, publicadas };
}

/** One valued construction as the results file shows it. */
export function resultadoConstruccion(
  v: ValorUnidadConstructiva,
  unidad: UnidadConstructiva,
  publicada: ConstruccionPublicada,
): ResultadoConstruccion {
  return {
    typology: unidad.tipologia ?? '',
    category: publicada.categoria,
    unit: v.unidadDeMedida,
    unit_value: dinero(numericoDe(unidad.valorUnitarioConstruccion)),
    source_page: publicada.pagina,
    useful_life_years: unidad.vidaUtilAnios,
    useful_life_source: publicada.fuenteVida,
    quantity: dinero(v.cantidad),
    factors: {
      age: factor(v.factores.edad),
      conservation: factor(v.factores.conservacion),
      levels: factor(v.factores.niveles),
      age_and_levels_cancelled: v.factores.sinEdadNiNiveles,
      product: factor(v.factores.producto),
      applicable: factor(v.factores.aplicable),
      floor_applied: v.factores.pisoAplicado,
    },
    applicable_unit_value: dinero(v.valorUnitarioAplicable),
    value: dinero(v.valor),
  };
}

/** Appraises one synthetic parcel, or says at which step and why the engine refused. */
export function valuarCaso(
  caso: CasoSintetico,
  tablas: TablasDeValores,
  edicion: EdicionDeLosCasos,
): ResultadoCaso {
  const opciones = { modoPractica: edicion.estado === 'validated' };
  const u = caso.location;
  const base = { synthetic_key: caso.synthetic_key, recipe: caso.recipe };

  const vus = ubicarVus(consultaDeUbicacion(caso.location, edicion), tablas, opciones);
  if (!vus.ok) {
    return { ...base, outcome: vus.error.codigo, failed_step: 'land-unit-value', error: { ...vus.error }, warnings: [] };
  }
  const ubicacion = vus.ubicacion;
  const avisos: Aviso[] = sinAvisoDeEdicion(ubicacion.avisos);

  const construcciones = ubicarConstrucciones(caso.synthetic_key, caso.buildings, tablas, edicion);
  if (!construcciones.ok) return { ...base, ...construcciones.fallo, warnings: avisos };
  const { unidades, publicadas } = construcciones;

  const valor = valorCatastral(predioDe(caso, ubicacion.loteBase), ubicacion.valorUnitarioSuelo, unidades);
  const f = valor.terreno.factores;
  return {
    ...base,
    outcome: 'ok',
    land: {
      unit_value: dinero(ubicacion.valorUnitarioSuelo),
      origin: ubicacion.origen,
      area_code: ubicacion.area.codigo,
      zone: ubicacion.area.zona,
      band_codes: ubicacion.banda?.codigos ?? [],
      band_street: ubicacion.banda?.calle ?? null,
      lot_base: {
        depth_m: medida(ubicacion.loteBase.fondoBaseM),
        area_m2: medida(ubicacion.loteBase.areaBaseM2),
      },
      source:
        ubicacion.fuente === undefined
          ? null
          : { page: ubicacion.fuente.pagina, line: ubicacion.fuente.linea ?? null },
      factors: {
        frontage: factor(f.frente),
        depth: factor(f.fondo),
        irregularity: factor(f.irregularidad),
        area: factor(f.area),
        topography: factor(f.topografia),
        position: factor(f.posicion),
        restriction: factor(f.restriccion),
        product: factor(f.producto),
        applicable: factor(f.aplicable),
        floor_applied: f.pisoAplicado,
      },
      applicable_unit_value: dinero(valor.terreno.valorUnitarioAplicable),
      value: dinero(valor.terreno.valorCatastralTerreno),
    },
    buildings: valor.construccion.unidades.map((v, i) =>
      resultadoConstruccion(v, unidades[i] as UnidadConstructiva, publicadas[i] as ConstruccionPublicada),
    ),
    construction_value: dinero(valor.construccion.valorCatastralConstruccion),
    cadastral_value: dinero(valor.valorCatastral),
    warnings: avisos,
  };
}

function numericoDe(valor: Numeric): Decimal {
  if (typeof valor === 'object') return valor;
  throw new Error('the VUC located by the engine is always a Decimal');
}

/** Every case of the file, appraised, with the edition and engine version they depend on. */
export function resultadosEsperados(
  casos: ArchivoDeCasos,
  tablas: TablasDeValores,
  edicion: EdicionDeLosCasos,
  versionMotor: string,
): ArchivoDeResultados {
  if (casos.fiscal_year !== edicion.ejercicio) {
    throw new Error(`the cases are for ${casos.fiscal_year} and the edition for ${edicion.ejercicio}`);
  }
  return {
    schema_version: 1,
    fiscal_year: edicion.ejercicio,
    engine_version: versionMotor,
    edition_state: edicion.estado,
    practice_mode: edicion.estado === 'validated',
    generated_by: 'packages/motor-valuacion/scripts/resultados-esperados.ts',
    results: casos.parcels.map((caso) => valuarCaso(caso, tablas, edicion)),
  };
}

export function versionDelMotor(): string {
  const paquete = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
  return paquete.version;
}

export function renderizar(resultados: ArchivoDeResultados | object): string {
  return `${JSON.stringify(resultados, null, 2)}\n`;
}

export function rutaResultados(ejercicio: number, raiz: string = RAIZ_DATOS): string {
  return join(raiz, 'synthetic', String(ejercicio), 'expected_results.json');
}
