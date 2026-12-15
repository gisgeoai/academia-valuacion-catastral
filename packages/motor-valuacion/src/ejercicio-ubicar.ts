/**
 * Step 1 of the parcel simulator, «ubicar»: where does the VUS of the parcel come from?
 *
 * Manual IV.4.1, pasos PRIMERO y SEGUNDO: with the zone and block of the cadastral key, find the
 * homogeneous area and, if the main access gives onto a street with a band in that block, the band;
 * check that the block is in the tables. CFEM art. 191, second paragraph: a parcel reached by two or
 * more bands takes the one of its main access. docs/reglas-valuacion.md section 3.2.
 *
 * Two pieces, both pure:
 *  - `opcionesDeUbicacion` lists the published records a student can pick from. It reads the port and
 *    copies each record as published; it computes nothing.
 *  - `evaluarUbicacion` compares the pick with the answer the engine already gave for the parcel
 *    (`ubicarVus`, through the expected results) and says which rule a wrong pick broke, with its
 *    citations. The learner-facing wording lives with the content, keyed by the error code.
 */

import type { Numeric } from './decimal.ts';
import type { FuenteRegistro } from './puertos/publicacion.ts';
import type { ClaveManzana, TablasSuelo } from './puertos/tablas-suelo.ts';

/** What the student answers. */
export type RespuestaUbicacion =
  | { readonly tipo: 'area'; readonly codigo: string }
  | { readonly tipo: 'banda'; readonly codigo: string }
  /** «The main access has two bands with different values: I need the band code». */
  | { readonly tipo: 'banda-ambigua' }
  /** «The block is not in the table: there is no VUS to take». */
  | { readonly tipo: 'manzana-fuera-de-tabla' };

/** The engine's answer for the parcel, read from its expected result. */
export type UbicacionEsperada =
  | { readonly tipo: 'area'; readonly codigo: string }
  /** Every code of the band of the main access; a band repeated with the same value has several. */
  | { readonly tipo: 'banda'; readonly codigos: readonly string[] }
  /** The candidates the engine refused to choose between. */
  | { readonly tipo: 'banda-ambigua'; readonly codigos: readonly string[] }
  | { readonly tipo: 'manzana-fuera-de-tabla' };

/** A citation: the source and where in it, as `cita-normativa` shows it (DESIGN.md section 5). */
/**
 * A citation. For a criterio, `referencia` is a public key, never a path of the repository, because
 * the pages that carry it are public: `seccion-N-tema` is the criterio «tema» of section N of
 * docs/reglas-valuacion.md, and `pendiente-N` its open question number N (section 10), with the
 * authority that would settle it.
 */
export interface Cita {
  readonly fuente: 'CFEM' | 'RCAT' | 'Manual' | 'criterio';
  readonly referencia: string;
}

export type CodigoErrorUbicacion =
  | 'area-con-banda-en-el-acceso'
  | 'banda-sin-acceso'
  | 'otra-area'
  | 'banda-de-otra-calle'
  | 'eligio-con-banda-ambigua'
  | 'no-es-ambigua'
  | 'eligio-con-manzana-fuera-de-tabla'
  | 'manzana-si-publicada';

export interface ErrorUbicacion {
  readonly codigo: CodigoErrorUbicacion;
  readonly citas: readonly Cita[];
  /** The band codes the student must choose between by declaring one; only for an ambiguous band. */
  readonly candidatos?: readonly string[];
}

export type EvaluacionUbicacion =
  | { readonly correcta: true }
  | { readonly correcta: false; readonly error: ErrorUbicacion };

const ART_191: Cita = { fuente: 'CFEM', referencia: 'art. 191, segundo párrafo' };
const PASO_PRIMERO: Cita = { fuente: 'Manual', referencia: 'IV.4.1, paso PRIMERO' };
const PASO_SEGUNDO: Cita = { fuente: 'Manual', referencia: 'IV.4.1, paso SEGUNDO' };
const ART_198_BIS: Cita = { fuente: 'CFEM', referencia: 'art. 198 Bis' };
/** docs/reglas-valuacion.md §10 núm. 4. */
const PENDIENTE_4: Cita = { fuente: 'criterio', referencia: 'pendiente-4' };

const CORRECTA: EvaluacionUbicacion = { correcta: true };

function incorrecta(codigo: CodigoErrorUbicacion, citas: readonly Cita[], candidatos?: readonly string[]): EvaluacionUbicacion {
  return { correcta: false, error: candidatos === undefined ? { codigo, citas } : { codigo, citas, candidatos } };
}

/** Compares the student's pick with the engine's answer for the parcel. */
export function evaluarUbicacion(respuesta: RespuestaUbicacion, esperada: UbicacionEsperada): EvaluacionUbicacion {
  switch (esperada.tipo) {
    case 'manzana-fuera-de-tabla':
      return respuesta.tipo === 'manzana-fuera-de-tabla'
        ? CORRECTA
        : incorrecta('eligio-con-manzana-fuera-de-tabla', [PASO_SEGUNDO, ART_198_BIS]);
    case 'banda-ambigua':
      if (respuesta.tipo === 'banda-ambigua') return CORRECTA;
      if (respuesta.tipo === 'manzana-fuera-de-tabla') return incorrecta('manzana-si-publicada', [PASO_SEGUNDO]);
      return incorrecta('eligio-con-banda-ambigua', [ART_191, PENDIENTE_4], esperada.codigos);
    case 'area':
    case 'banda':
      return evaluarConUnValor(respuesta, esperada);
  }
}

/** The block is published and the main access has one value: an area or a band. */
function evaluarConUnValor(
  respuesta: RespuestaUbicacion,
  esperada: Extract<UbicacionEsperada, { tipo: 'area' | 'banda' }>,
): EvaluacionUbicacion {
  switch (respuesta.tipo) {
    case 'manzana-fuera-de-tabla':
      return incorrecta('manzana-si-publicada', [PASO_SEGUNDO]);
    case 'banda-ambigua':
      return incorrecta('no-es-ambigua', [ART_191]);
    case 'area':
      if (esperada.tipo === 'banda') return incorrecta('area-con-banda-en-el-acceso', [ART_191, PASO_SEGUNDO]);
      return respuesta.codigo === esperada.codigo ? CORRECTA : incorrecta('otra-area', [PASO_PRIMERO]);
    case 'banda':
      if (esperada.tipo === 'area') return incorrecta('banda-sin-acceso', [ART_191, PASO_SEGUNDO]);
      return esperada.codigos.includes(respuesta.codigo) ? CORRECTA : incorrecta('banda-de-otra-calle', [ART_191]);
  }
}

/** A published record a student can pick, copied as published. */
export interface OpcionArea {
  readonly codigo: string;
  readonly tipo: string;
  readonly valorUnitarioM2: Numeric;
  readonly fuente?: FuenteRegistro;
}

export interface OpcionBanda {
  readonly codigo: string;
  /** As printed: never expanded or corrected (docs/reglas-valuacion.md section 3.2). */
  readonly calle: string;
  readonly valorUnitarioM2: Numeric;
  readonly fuente?: FuenteRegistro;
}

export interface RegistrosDeLaManzana {
  /** The area that lists the block, or the area containing a new block; absent off the table. */
  readonly area?: OpcionArea;
  /** Every band that lists the block, in published order. */
  readonly bandas: readonly OpcionBanda[];
}

/**
 * The published records of a block. A block created during the year is located with the area that
 * contains it (CFEM art. 198 Bis) and has no published band yet.
 */
export function opcionesDeUbicacion(
  tablas: TablasSuelo,
  manzana: ClaveManzana,
  areaQueLaContiene?: string,
): RegistrosDeLaManzana {
  const area =
    areaQueLaContiene === undefined
      ? tablas.areaDeManzana(manzana)
      : tablas.areaPorCodigo({ municipio: manzana.municipio, ejercicio: manzana.ejercicio, codigo: areaQueLaContiene });
  const bandas = areaQueLaContiene === undefined ? tablas.bandasDeManzana(manzana) : [];
  return {
    ...(area === undefined ? {} : { area: conFuente({ codigo: area.codigo, tipo: area.tipo, valorUnitarioM2: area.valorUnitarioM2 }, area.fuente) }),
    bandas: bandas.map((b) => conFuente({ codigo: b.codigo, calle: b.calle, valorUnitarioM2: b.valorUnitarioM2 }, b.fuente)),
  };
}

function conFuente<T extends object>(registro: T, fuente: FuenteRegistro | undefined): T & { fuente?: FuenteRegistro } {
  return fuente === undefined ? registro : { ...registro, fuente };
}
