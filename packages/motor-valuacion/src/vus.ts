/**
 * Locating the VUS: which published unit value of land applies to a block, and with which lot base.
 *
 * Source of every rule: docs/reglas-valuacion.md sections 3.1 (paso PRIMERO and SEGUNDO), 3.2, 3.3,
 * 6.1 and 9 num. 1, 2, 4 and 5, which cite CFEM arts. 187–191, 195, 198 Bis and RCAT arts. 43–46.
 *
 * The sequence is: the block of the cadastral key gives the homogeneous area; the area gives the lot
 * base — also for a parcel inside a band (section 3.3) — and its own VUS; and when the main access
 * faces a street with a band in that block, the VUS of the band applies to the whole surface, with
 * no strip of depth and without ever combining or averaging two bands.
 *
 * This module reads nothing: it asks the port of the published tables (ADR-03). Not finding a value
 * is a normal outcome of a lesson, not a programming error, so the result is a discriminated union
 * and never a thrown exception: the simulator shows the student which step failed and with which
 * rule.
 */

import { isPositive, numeric, toText, type Decimal, type Numeric } from './decimal.ts';
import type {
  AreaHomogenea,
  BandaValor,
  ClaveManzana,
  EstadoEdicion,
  FuenteRegistro,
  TablasSuelo,
} from './puertos/tablas-suelo.ts';
import type { LoteBase } from './terreno.ts';

/** What is asked of the tables: a block, and the judgment inputs that can move the VUS. */
export interface ConsultaVus extends ClaveManzana {
  /**
   * Street of the main access, as the tables publish it (section 3.2). It is accredited with the
   * licence of alignment and official number, never inferred. Matching ignores case, accents and
   * repeated spaces; a name the decree printed truncated is matched as printed.
   */
  readonly calleAccesoPrincipal?: string;
  /**
   * COD of the band of the main access, when the caller already picked one of the published bands.
   * It is the only way through where two bands of the same street publish different values.
   */
  readonly codigoBanda?: string;
  /**
   * A block created during the fiscal year takes the VUS of the area that contains it, until the
   * tables of the following year are published (CFEM art. 198 Bis). The containing area is declared.
   */
  readonly manzanaNueva?: { readonly codigoArea: string };
}

export interface OpcionesUbicacion {
  /**
   * Appraise with a `validated` edition, which is published but not yet in force: explicit practice
   * mode of the academy (section 9 num. 1). Off by default.
   */
  readonly modoPractica?: boolean;
}

/** The homogeneous area that applies to the parcel. */
export interface AreaDelPredio {
  readonly codigo: string;
  readonly zona: string;
  /** Land use and hierarchy as published, e.g. 'H3'. */
  readonly tipo: string;
}

/** The lot base of the area, as exact decimals, ready to hand to the land factors. */
export interface LoteBaseUbicado extends LoteBase {
  readonly fondoBaseM: Decimal;
  readonly areaBaseM2: Decimal;
}

/** The band of the main access that applies to the parcel. */
export interface BandaDelPredio {
  /** COD of the band, or every COD when the decree repeats the street with the same value. */
  readonly codigos: readonly string[];
  /** Street as published. */
  readonly calle: string;
}

/** Something a lesson has to say about the value it just got. None of these changes a figure. */
export type AvisoVus =
  | { readonly codigo: 'edicion-en-practica'; readonly ejercicio: number; readonly estado: EstadoEdicion }
  | { readonly codigo: 'manzana-nueva'; readonly codigoArea: string }
  | { readonly codigo: 'acceso-no-declarado'; readonly callesConBanda: readonly string[] }
  | {
      readonly codigo: 'calle-sin-banda';
      readonly calle: string;
      readonly callesConBanda: readonly string[];
    }
  | {
      readonly codigo: 'banda-repetida';
      readonly calle: string;
      readonly codigos: readonly string[];
    };

/** Where the VUS of a parcel comes from, with the lot base that the land factors compare against. */
export interface UbicacionVus {
  /**
   * VUS in pesos per square metre, exactly as published: no rounding happens here, because the
   * Manual fixes the rounding at the applicable unit value and at the VCT (section 5).
   */
  readonly valorUnitarioSuelo: Decimal;
  readonly origen: 'area' | 'banda';
  readonly area: AreaDelPredio;
  /** FoB and AB of the area of the block, also when the VUS comes from a band (section 3.3). */
  readonly loteBase: LoteBaseUbicado;
  readonly banda?: BandaDelPredio;
  /** Where the record that gave the VUS is printed, when the tables carry it. */
  readonly fuente?: FuenteRegistro;
  readonly avisos: readonly AvisoVus[];
}

/** Why the tables give no VUS for the block. Every one of these is a teachable outcome. */
export type ErrorVus =
  | { readonly codigo: 'ejercicio-sin-tablas'; readonly ejercicio: number; readonly mensaje: string }
  | {
      readonly codigo: 'edicion-no-vigente';
      readonly ejercicio: number;
      readonly estado: EstadoEdicion;
      readonly mensaje: string;
    }
  | {
      readonly codigo: 'manzana-fuera-de-tabla';
      readonly municipio: string;
      readonly zona: string;
      readonly manzana: string;
      readonly mensaje: string;
    }
  | {
      readonly codigo: 'manzana-ya-publicada';
      readonly manzana: string;
      readonly codigoArea: string;
      readonly mensaje: string;
    }
  | { readonly codigo: 'area-contenedora-desconocida'; readonly codigoArea: string; readonly mensaje: string }
  | {
      readonly codigo: 'banda-desconocida';
      readonly codigoBanda: string;
      readonly codigosPublicados: readonly string[];
      readonly mensaje: string;
    }
  | {
      readonly codigo: 'banda-ambigua';
      readonly calle: string;
      readonly candidatos: readonly { readonly codigo: string; readonly valorUnitarioM2: Numeric }[];
      readonly mensaje: string;
    }
  | {
      readonly codigo: 'sin-valor-publicado';
      readonly origen: 'area' | 'banda';
      /** COD of the area or the band that the decree printed without a value. */
      readonly registro: string;
      readonly mensaje: string;
    };

export type ResultadoVus =
  | { readonly ok: true; readonly ubicacion: UbicacionVus }
  | { readonly ok: false; readonly error: ErrorVus };

/**
 * The published street name, ready to compare: upper case, without accents, with single spaces.
 *
 * The decree prints the street in a column of 38 bytes, so a long name arrives truncated and a
 * multi-byte letter cut at the boundary arrives broken. Published data is never corrected, so no
 * abbreviation is expanded here and no punctuation is dropped: 'AVENIDA … OTE.' keeps its period.
 * A lesson offers the published streets of the block instead of asking the student to type one.
 */
export function normalizaCalle(calle: string): string {
  return calle
    .normalize('NFD')
    .replace(/\p{Mn}+/gu, '')
    .toUpperCase()
    .trim()
    .replace(/\s+/gu, ' ');
}

function error(error: ErrorVus): ResultadoVus {
  return { ok: false, error };
}

function sinValorPublicado(origen: 'area' | 'banda', registro: string): ResultadoVus {
  return error({
    codigo: 'sin-valor-publicado',
    origen,
    registro,
    mensaje: `${origen} ${registro} has no published value: it is quarantined, not appraised`,
  });
}

function callesDe(bandas: readonly BandaValor[]): readonly string[] {
  return [...new Set(bandas.map((banda) => banda.calle))];
}

/** How many different figures a set of bands publishes, comparing values and not printed text. */
function valoresDistintos(bandas: readonly BandaValor[]): number {
  return new Set(bandas.map((banda) => toText(numeric(banda.valorUnitarioM2)))).size;
}

/** Resolves which published bands of the block the main access points at. */
function bandasElegidas(
  consulta: ConsultaVus,
  bandas: readonly BandaValor[],
  avisos: AvisoVus[],
): readonly BandaValor[] | ResultadoVus {
  const calle = consulta.calleAccesoPrincipal;
  const candidatos =
    calle === undefined
      ? bandas
      : bandas.filter((banda) => normalizaCalle(banda.calle) === normalizaCalle(calle));

  if (consulta.codigoBanda !== undefined) {
    const codigo = consulta.codigoBanda.trim();
    // V4 error (h) keeps one row per band code and block, so at most one band matches.
    const elegida = candidatos.find((banda) => banda.codigo.trim() === codigo);
    if (elegida === undefined) {
      return error({
        codigo: 'banda-desconocida',
        codigoBanda: codigo,
        codigosPublicados: candidatos.map((banda) => banda.codigo),
        mensaje: `the block has no band ${codigo}${calle === undefined ? '' : ` on ${calle}`}`,
      });
    }
    return [elegida];
  }

  if (calle === undefined) {
    if (bandas.length > 0) {
      avisos.push({ codigo: 'acceso-no-declarado', callesConBanda: callesDe(bandas) });
    }
    return [];
  }

  if (candidatos.length === 0) {
    avisos.push({ codigo: 'calle-sin-banda', calle, callesConBanda: callesDe(bandas) });
    return [];
  }

  if (valoresDistintos(candidatos) > 1) {
    return error({
      codigo: 'banda-ambigua',
      calle,
      candidatos: candidatos.map((banda) => ({
        codigo: banda.codigo,
        valorUnitarioM2: banda.valorUnitarioM2,
      })),
      mensaje: `the main access on ${calle} is reached by ${candidatos.length} bands with different published values: the band has to be picked`,
    });
  }

  if (candidatos.length > 1) {
    avisos.push({
      codigo: 'banda-repetida',
      calle,
      codigos: candidatos.map((banda) => banda.codigo),
    });
  }
  return candidatos;
}

function esResultado(value: readonly BandaValor[] | ResultadoVus): value is ResultadoVus {
  return 'ok' in value;
}

/** The area of the block, or the one declared as containing a block created during the year. */
function areaDelPredio(
  consulta: ConsultaVus,
  tablas: TablasSuelo,
  avisos: AvisoVus[],
): AreaHomogenea | ResultadoVus {
  const publicada = tablas.areaDeManzana(consulta);
  if (consulta.manzanaNueva === undefined) {
    if (publicada === undefined) {
      return error({
        codigo: 'manzana-fuera-de-tabla',
        municipio: consulta.municipio,
        zona: consulta.zona,
        manzana: consulta.manzana,
        mensaje: `block ${consulta.manzana} of zone ${consulta.zona} is not published for municipality ${consulta.municipio}`,
      });
    }
    return publicada;
  }

  const codigoArea = consulta.manzanaNueva.codigoArea;
  if (publicada !== undefined) {
    return error({
      codigo: 'manzana-ya-publicada',
      manzana: consulta.manzana,
      codigoArea,
      mensaje: `block ${consulta.manzana} is already published in area ${publicada.codigo}: it cannot be declared as created during the year`,
    });
  }
  const contenedora = tablas.areaPorCodigo({
    municipio: consulta.municipio,
    ejercicio: consulta.ejercicio,
    codigo: codigoArea,
  });
  if (contenedora === undefined) {
    return error({
      codigo: 'area-contenedora-desconocida',
      codigoArea,
      mensaje: `municipality ${consulta.municipio} does not publish area ${codigoArea}`,
    });
  }
  avisos.push({ codigo: 'manzana-nueva', codigoArea });
  return contenedora;
}

/**
 * The VUS that applies to a block, with the lot base of its homogeneous area.
 *
 * It appraises only with an edition `in_force`, or with a `validated` one in explicit practice mode
 * (section 9 num. 1), and it refuses a row published without a value, so the quarantined row of the
 * decree is never appraised (section 6).
 */
export function ubicarVus(
  consulta: ConsultaVus,
  tablas: TablasSuelo,
  opciones: OpcionesUbicacion = {},
): ResultadoVus {
  const edicion = tablas.edicion(consulta.ejercicio);
  if (edicion === undefined) {
    return error({
      codigo: 'ejercicio-sin-tablas',
      ejercicio: consulta.ejercicio,
      mensaje: `there are no tables of values for fiscal year ${consulta.ejercicio}`,
    });
  }
  const avisos: AvisoVus[] = [];
  if (edicion.estado !== 'in_force') {
    if (!(edicion.estado === 'validated' && opciones.modoPractica === true)) {
      return error({
        codigo: 'edicion-no-vigente',
        ejercicio: edicion.ejercicio,
        estado: edicion.estado,
        mensaje: `the ${edicion.ejercicio} edition is ${edicion.estado}: only an edition in force appraises, or a validated one in practice mode`,
      });
    }
    avisos.push({
      codigo: 'edicion-en-practica',
      ejercicio: edicion.ejercicio,
      estado: edicion.estado,
    });
  }

  const area = areaDelPredio(consulta, tablas, avisos);
  if ('ok' in area) return area;

  // A block created during the year has no published band: the value of the containing area applies.
  const bandas =
    consulta.manzanaNueva === undefined ? bandasElegidas(consulta, tablas.bandasDeManzana(consulta), avisos) : [];
  if (esResultado(bandas)) return bandas;

  const banda = bandas[0];
  const origen = banda === undefined ? 'area' : 'banda';
  const registro = banda ?? area;
  const valorUnitarioSuelo = numeric(registro.valorUnitarioM2);
  if (!isPositive(valorUnitarioSuelo)) {
    return sinValorPublicado(origen, registro.codigo);
  }

  return {
    ok: true,
    ubicacion: {
      valorUnitarioSuelo,
      origen,
      area: { codigo: area.codigo, zona: area.zona, tipo: area.tipo },
      loteBase: { fondoBaseM: numeric(area.fondoBaseM), areaBaseM2: numeric(area.areaBaseM2) },
      ...(banda === undefined
        ? {}
        : { banda: { codigos: bandas.map((b) => b.codigo), calle: banda.calle } }),
      ...(registro.fuente === undefined ? {} : { fuente: registro.fuente }),
      avisos,
    },
  };
}
