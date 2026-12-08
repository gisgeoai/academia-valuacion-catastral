/**
 * Condominiums: the indiviso of each unit and the cadastral value of each one.
 *
 * Sources: RCAT arts. 63 and 64; Manual Catastral 2024 apartado IV.4.3, with its worked example of
 * a mixed condominium of 25 units (págs. 67–73 of the Gaceta of 29-may-2024). Written out in
 * docs/reglas-valuacion.md section 7.
 *
 * ```
 * Horizontal:  VCUH = VCTP + VCTC + VCCP + VCCC
 * Vertical:    VCUV =        VCTC + VCCP + VCCC    (no private land area exists)
 *
 * VCTP = TP x VUS
 * VCTC = (TC x PIN) x VUS
 * VCCP = CP x VUC x (FEC x FGC x FN)          per private typology
 * VCCC = (CC x PIN) x VUC x (FEC x FGC x FN)  per common typology
 * ```
 *
 * The common areas are **valued apart and shared out by indiviso**: they are not absorbed into the
 * private unit (RCAT art. 64). The engine derives `TC = TT - ΣTP` and takes `CC` from the common
 * constructions it is given, checking `CC = CT - ΣCP` when the total construction surface is
 * declared.
 *
 * Everything that is the appraiser's judgment arrives as data: the modality, which part each unit
 * belongs to, whether an element of exclusive use is private or common, the age and the grade of
 * conservation. The engine infers none of it (section 3.5 and section 7.3).
 */

import {
  valorUnidadConstructiva,
  type UnidadConstructiva,
  type ValorUnidadConstructiva,
} from './construccion.ts';
import {
  add,
  compare,
  decimal,
  div,
  isPositive,
  mul,
  numeric,
  round,
  sub,
  toFixed,
  ZERO,
  type Decimal,
  type Numeric,
} from './decimal.ts';
import { valorTerreno, type Predio } from './terreno.ts';

const DECIMALES_MEDIDA = 2;
const DECIMALES_VALOR = 2;

/**
 * Decimals of an indiviso. The norms fix none; the Manual's worked example prints its indivisos to
 * five (3.47826 % and 6.08696 %), the same precision the factors use (section 5).
 */
const DECIMALES_INDIVISO = 5;

const CIEN = decimal('100');

/**
 * Default tolerance, in percentage points, for the indivisos to close at 100.
 *
 * «En cualquier caso, la suma de todos los indivisos deberá ser igual al cien por ciento» (RCAT
 * art. 63 fr. IV; Manual IV.4.3.4 num. 1), but neither source says what to do when the indivisos of
 * the memoria descriptiva or of the assembly do not close. **criterio**, pending num. 11: the value
 * of the tolerance is for a certified appraiser to fix, which is why it is a parameter. One
 * hundredth of a point also absorbs the rounding of the indivisos computed by the authority, which
 * are rounded to five decimals and need not add up to exactly 100.
 */
export const TOLERANCIA_CIERRE_INDIVISOS = decimal('0.01');

/** The three modalities of RCAT art. 63 and Manual IV.4.3.2. */
export type ModalidadCondominio = 'horizontal' | 'vertical' | 'mixto';

/** Which part of a mixed condominium a unit belongs to. */
export type ParteDelCondominio = 'horizontal' | 'vertical';

/**
 * Where the indiviso comes from, in the order of precedence of RCAT art. 63 fr. IV:
 * a) the memoria descriptiva or the internal rules, b) the assembly of condóminos, c) failing both,
 * the cadastral authority computes it.
 */
export type OrigenIndiviso = 'memoria-descriptiva' | 'asamblea' | 'autoridad-catastral';

/** A privative unit of the condominium. */
export interface UnidadPrivativa {
  /** How the unit is named in the condominium: a cadastral key, a number, «Depto 101». */
  readonly identificador: string;
  /**
   * Which part the unit belongs to. Required in a mixed condominium; in the other two modalities it
   * is the modality itself.
   */
  readonly parte?: ParteDelCondominio;
  /**
   * TP, private land area in square metres. «Determinable solo para condominios en su modalidad
   * horizontal» (RCAT art. 63 fr. II), so a unit of the vertical part cannot declare it.
   */
  readonly areaPrivativaTerrenoM2?: Numeric;
  /** The private constructions, each with its typology, its VUC and its judgment inputs. */
  readonly construccionesPrivativas?: readonly UnidadConstructiva[];
  /**
   * PIN of the memoria descriptiva or of the assembly, as a **percentage**. Either every unit
   * declares it or none does: the engine does not mix declared and computed indivisos.
   */
  readonly indivisoPorcentaje?: Numeric;
}

/** The condominium as a whole. */
export interface Condominio {
  readonly modalidad: ModalidadCondominio;
  /** TT, total land surface of the condominium in square metres. */
  readonly superficieTerrenoM2: Numeric;
  readonly unidades: readonly UnidadPrivativa[];
  /** The common constructions and installations, each with its full area and its own typology. */
  readonly construccionesComunes?: readonly UnidadConstructiva[];
  /**
   * Which of the two documents the declared indivisos come from (a) or b) of RCAT art. 63 fr. IV).
   * Only read when the units declare their indiviso.
   */
  readonly origenIndivisos?: 'memoria-descriptiva' | 'asamblea';
  /**
   * CT, total construction surface in square metres. When given, the engine checks the identity
   * `CC = CT - ΣCP` of RCAT art. 63; when absent, there is nothing to check against.
   */
  readonly superficieConstruccionTotalM2?: Numeric;
  /** The matrix parcel, only needed for the «lectura del CFEM 199» (see {@link OpcionesCondominio}). */
  readonly predioMatriz?: Predio;
}

export interface OpcionesCondominio {
  /** Tolerance in percentage points for the indivisos to close at 100. */
  readonly toleranciaCierre?: Numeric;
  /**
   * Practice mode: when the declared indivisos do not close, compute them with method c) and say so
   * in a warning, instead of refusing (section 7.2).
   */
  readonly modoPractica?: boolean;
  /**
   * «Lectura del CFEM 199»: value the land of each unit with the factors of merit and demerit of the
   * matrix parcel, instead of the bare VUS of RCAT art. 64 and Manual IV.4.3.4 (section 7.3,
   * pending num. 12). Needs `predioMatriz`.
   */
  readonly factoresDeTerreno?: boolean;
  /**
   * Compute the indiviso of a mixed condominium whose every unit has construction with the literal
   * case III of the Manual, `PIN = (CP / ΣCP) x 100`, instead of the formula of the Reglamento that
   * the Manual's own worked example uses (section 7.2, pending num. 21).
   */
  readonly indivisoMixtoDelManual?: boolean;
  /**
   * Value each unit's share of a common construction from its **share of the area** —
   * `(CC x PIN) x VUC x factores` — instead of from the value of the whole construction,
   * `PIN x VCCC`. The Manual gives both and says «la variación en los resultados es mínima, debido
   * fundamentalmente al redondeo de las superficies calculadas mediante el indiviso»; its worked
   * example uses the second, which is the default here (section 7.3).
   */
  readonly areasComunesPorSuperficie?: boolean;
}

export interface AvisoCondominio {
  readonly codigo:
    | 'indivisos-recalculados'
    | 'factores-de-terreno-cfem-199'
    | 'indiviso-mixto-del-manual'
    | 'areas-comunes-por-superficie';
  readonly mensaje: string;
}

export type ErrorCondominio =
  | { readonly codigo: 'sin-unidades'; readonly mensaje: string }
  | { readonly codigo: 'parte-no-declarada'; readonly unidad: string; readonly mensaje: string }
  | {
      readonly codigo: 'terreno-privativo-en-parte-vertical';
      readonly unidad: string;
      readonly mensaje: string;
    }
  | {
      readonly codigo: 'area-comun-terreno-negativa';
      readonly superficieTerrenoM2: Decimal;
      readonly sumaAreasPrivativasM2: Decimal;
      readonly mensaje: string;
    }
  | { readonly codigo: 'indivisos-incompletos'; readonly unidad: string; readonly mensaje: string }
  | {
      readonly codigo: 'indivisos-no-cierran';
      readonly suma: Decimal;
      readonly tolerancia: Decimal;
      readonly mensaje: string;
    }
  | { readonly codigo: 'indiviso-sin-base'; readonly mensaje: string }
  | {
      readonly codigo: 'area-comun-construccion-no-cuadra';
      readonly declarada: Decimal;
      readonly esperada: Decimal;
      readonly mensaje: string;
    }
  | { readonly codigo: 'predio-matriz-no-declarado'; readonly mensaje: string };

/** The indiviso of one unit, with where it comes from. */
export interface IndivisoDeUnidad {
  readonly unidad: string;
  /** PIN as a percentage, to five decimals. */
  readonly porcentaje: Decimal;
  /** The same figure as a fraction, which is how it enters the formulas (2.5 % multiplies by 0.025). */
  readonly fraccion: Decimal;
}

export interface IndivisosDelCondominio {
  readonly origen: OrigenIndiviso;
  readonly indivisos: readonly IndivisoDeUnidad[];
  /** Sum of the percentages, which must be 100 within the tolerance. */
  readonly suma: Decimal;
}

/** The cadastral value of one unit of the condominium (RCAT art. 64; Manual IV.4.3.4 num. 2 and 3). */
export interface ValorUnidadCondominio {
  readonly identificador: string;
  readonly parte: ParteDelCondominio;
  readonly indiviso: IndivisoDeUnidad;
  /** TP, the private land area, 0.00 in the vertical part. */
  readonly areaPrivativaTerrenoM2: Decimal;
  /** TC x PIN, the unit's share of the common land, to two decimals. */
  readonly areaComunTerrenoM2: Decimal;
  /** VCTP = TP x VUS. */
  readonly valorTerrenoPrivativo: Decimal;
  /** VCTC = (TC x PIN) x VUS. */
  readonly valorTerrenoComun: Decimal;
  /** VCTP + VCTC. */
  readonly valorTerreno: Decimal;
  readonly construccionesPrivativas: readonly ValorUnidadConstructiva[];
  /** VCCP, the sum of the private constructions. */
  readonly valorConstruccionPrivativa: Decimal;
  /** The unit's share of each common construction, in the order they were declared. */
  readonly construccionesComunes: readonly Decimal[];
  /** VCCC, the sum of the shares of the common constructions. */
  readonly valorConstruccionComun: Decimal;
  /** VCUH or VCUV, to two decimals. */
  readonly valorCatastral: Decimal;
}

export interface ValorCondominio {
  readonly modalidad: ModalidadCondominio;
  readonly indivisos: IndivisosDelCondominio;
  /** TT, as it was declared, to two decimals. */
  readonly superficieTerrenoM2: Decimal;
  /** ΣTP. */
  readonly sumaAreasPrivativasTerrenoM2: Decimal;
  /** TC = TT - ΣTP. */
  readonly areaComunTerrenoM2: Decimal;
  /** CC, the sum of the areas of the common constructions. */
  readonly areaComunConstruccionM2: Decimal;
  /** The value of each common construction whole, before the indiviso. */
  readonly construccionesComunes: readonly ValorUnidadConstructiva[];
  /** The units, horizontal ones first in a mixed condominium (Manual IV.4.3.4 num. 2 fr. VIII). */
  readonly unidades: readonly ValorUnidadCondominio[];
  /** Sum of the cadastral values of the units. */
  readonly valorCatastralTotal: Decimal;
  readonly avisos: readonly AvisoCondominio[];
}

export type ResultadoIndivisos =
  | { readonly ok: true; readonly indivisos: IndivisosDelCondominio }
  | { readonly ok: false; readonly error: ErrorCondominio };

export type ResultadoCondominio =
  | { readonly ok: true; readonly valor: ValorCondominio }
  | { readonly ok: false; readonly error: ErrorCondominio };


function medida(value: Numeric | undefined, name: string): Decimal {
  if (value === undefined) return ZERO;
  const rounded = round(numeric(value), DECIMALES_MEDIDA);
  if (compare(rounded, ZERO) < 0) {
    throw new RangeError(`${name} cannot be negative (received ${String(value)})`);
  }
  return rounded;
}

function error(error: ErrorCondominio): { readonly ok: false; readonly error: ErrorCondominio } {
  return { ok: false, error };
}

function suma(valores: readonly Decimal[]): Decimal {
  return valores.reduce((total, valor) => add(total, valor), ZERO);
}

function indivisoDeUnidad(unidad: string, porcentaje: Decimal): IndivisoDeUnidad {
  return { unidad, porcentaje, fraccion: div(porcentaje, CIEN) };
}

/** The part a unit belongs to: declared in a mixed condominium, the modality itself otherwise. */
function parteDeUnidad(
  unidad: UnidadPrivativa,
  modalidad: ModalidadCondominio,
): ParteDelCondominio | undefined {
  if (modalidad !== 'mixto') return modalidad;
  return unidad.parte;
}

/**
 * CP of a unit: the sum of the areas of its private constructions.
 *
 * Only the quantities published in square metres count, because CP is a surface (RCAT art. 63
 * fr. III) and a typology measured in cubic metres or in tonnes is not one.
 */
function areaPrivativaConstruccion(unidad: UnidadPrivativa): Decimal {
  return (unidad.construccionesPrivativas ?? [])
    .filter((construccion) => construccion.unidad === 'M2')
    .reduce((total, construccion) => add(total, medida(construccion.cantidad, 'cantidad')), ZERO);
}

/** A unit with what the engine settled about it before any value: its part and its two areas. */
interface UnidadPreparada {
  readonly unidad: UnidadPrivativa;
  readonly parte: ParteDelCondominio;
  /** TP that counts: 0.00 in the vertical part, where it does not exist. */
  readonly areaPrivativaTerrenoM2: Decimal;
  /** CP, the square metres of the private constructions. */
  readonly areaPrivativaConstruccionM2: Decimal;
}

interface UnidadConIndiviso extends UnidadPreparada {
  readonly indiviso: IndivisoDeUnidad;
}

interface IndivisosResueltos {
  readonly origen: OrigenIndiviso;
  readonly unidades: readonly UnidadConIndiviso[];
  readonly suma: Decimal;
}

type ResueltoOError =
  | { readonly ok: true; readonly resueltos: IndivisosResueltos }
  | { readonly ok: false; readonly error: ErrorCondominio };

function resueltos(origen: OrigenIndiviso, unidades: readonly UnidadConIndiviso[]): ResueltoOError {
  return {
    ok: true,
    resueltos: {
      origen,
      unidades,
      suma: suma(unidades.map((unidad) => unidad.indiviso.porcentaje)),
    },
  };
}

/** Reads each unit once: its part, its TP and its CP, refusing what the norm does not allow. */
function preparaUnidades(
  condominio: Condominio,
):
  | { readonly ok: true; readonly preparadas: readonly UnidadPreparada[] }
  | { readonly ok: false; readonly error: ErrorCondominio } {
  if (condominio.unidades.length === 0) {
    return error({
      codigo: 'sin-unidades',
      mensaje: 'a condominium with no privative units cannot be appraised',
    });
  }

  const preparadas: UnidadPreparada[] = [];
  for (const unidad of condominio.unidades) {
    const parte = parteDeUnidad(unidad, condominio.modalidad);
    if (parte === undefined) {
      return error({
        codigo: 'parte-no-declarada',
        unidad: unidad.identificador,
        mensaje: `unit ${unidad.identificador} of a mixed condominium does not say which part it belongs to; the engine does not infer it (section 7.3)`,
      });
    }
    const areaDeclarada = medida(unidad.areaPrivativaTerrenoM2, 'areaPrivativaTerrenoM2');
    if (parte === 'vertical' && isPositive(areaDeclarada)) {
      return error({
        codigo: 'terreno-privativo-en-parte-vertical',
        unidad: unidad.identificador,
        mensaje: `unit ${unidad.identificador} is in the vertical part and declares a private land area, which «es determinable solo para condominios en su modalidad horizontal» (RCAT art. 63 fr. II)`,
      });
    }
    preparadas.push({
      unidad,
      parte,
      areaPrivativaTerrenoM2: parte === 'vertical' ? ZERO : areaDeclarada,
      areaPrivativaConstruccionM2: areaPrivativaConstruccion(unidad),
    });
  }
  return { ok: true, preparadas };
}

/**
 * The indivisos declared in the memoria descriptiva or agreed in the assembly, checked for closing
 * at 100 within the tolerance. `undefined` when no unit declares one, which is what sends the
 * condominium to method c).
 */
function indivisosDeclarados(
  preparadas: readonly UnidadPreparada[],
  condominio: Condominio,
  tolerancia: Decimal,
): ResueltoOError | undefined {
  const declaradas: { readonly preparada: UnidadPreparada; readonly porcentaje: Numeric }[] = [];
  for (const preparada of preparadas) {
    const porcentaje = preparada.unidad.indivisoPorcentaje;
    if (porcentaje !== undefined) declaradas.push({ preparada, porcentaje });
  }
  if (declaradas.length === 0) return undefined;

  const sinDeclarar = preparadas.find(
    (preparada) => preparada.unidad.indivisoPorcentaje === undefined,
  );
  if (sinDeclarar !== undefined) {
    return error({
      codigo: 'indivisos-incompletos',
      unidad: sinDeclarar.unidad.identificador,
      mensaje: `unit ${sinDeclarar.unidad.identificador} declares no indiviso while others do; the indiviso of every unit comes from the same source (RCAT art. 63 fr. IV)`,
    });
  }

  const unidades = declaradas.map(({ preparada, porcentaje }) => ({
    ...preparada,
    indiviso: indivisoDeUnidad(
      preparada.unidad.identificador,
      round(numeric(porcentaje), DECIMALES_INDIVISO),
    ),
  }));
  const total = suma(unidades.map((unidad) => unidad.indiviso.porcentaje));
  // Stryker disable next-line EqualityOperator: equivalent mutant. When the sum is exactly 100 both
  // branches give 0, which is the distance to 100 either way.
  const desviacion = compare(total, CIEN) < 0 ? sub(CIEN, total) : sub(total, CIEN);
  if (compare(desviacion, tolerancia) > 0) {
    return error({
      codigo: 'indivisos-no-cierran',
      suma: total,
      tolerancia,
      mensaje: `the declared indivisos add up to ${toFixed(total, DECIMALES_INDIVISO)} %, outside the tolerance of ${toFixed(tolerancia, DECIMALES_INDIVISO)} points around 100 % (RCAT art. 63 fr. IV)`,
    });
  }

  return resueltos(condominio.origenIndivisos ?? 'memoria-descriptiva', unidades);
}

/**
 * Method c) of RCAT art. 63 fr. IV: the cadastral authority computes the indiviso.
 *
 * - horizontal: `PIN = (TP / ΣTP) x 100`;
 * - vertical: `PIN = (CP / ΣCP) x 100`;
 * - mixed: TP for a unit of the horizontal part and CP for one of the vertical part, over
 *   `ΣTP of the horizontal part + ΣCP of the vertical part`. That is the formula of the Reglamento
 *   and the one the Manual's own worked example applies, including when every unit has
 *   construction; case III of the Manual says `CP / ΣCP` for that case, which is pending num. 21
 *   and is available through `indivisoMixtoDelManual`.
 */
function indivisosPorAutoridadDe(
  preparadas: readonly UnidadPreparada[],
  modalidad: ModalidadCondominio,
  opciones: OpcionesCondominio,
): ResueltoOError {
  const todasConConstruccion = preparadas.every((preparada) =>
    isPositive(preparada.areaPrivativaConstruccionM2),
  );
  const porConstruccion =
    modalidad === 'vertical' ||
    (modalidad === 'mixto' && opciones.indivisoMixtoDelManual === true && todasConConstruccion);

  const numerador = (preparada: UnidadPreparada): Decimal => {
    if (porConstruccion) return preparada.areaPrivativaConstruccionM2;
    if (modalidad === 'horizontal') return preparada.areaPrivativaTerrenoM2;
    return preparada.parte === 'horizontal'
      ? preparada.areaPrivativaTerrenoM2
      : preparada.areaPrivativaConstruccionM2;
  };

  const total = suma(preparadas.map(numerador));
  if (!isPositive(total)) {
    return error({
      codigo: 'indiviso-sin-base',
      mensaje:
        'the areas method c) divides by add up to 0.00 m2, so no indiviso can be computed (RCAT art. 63 fr. IV inciso c)',
    });
  }

  return resueltos(
    'autoridad-catastral',
    preparadas.map((preparada) => ({
      ...preparada,
      indiviso: indivisoDeUnidad(
        preparada.unidad.identificador,
        round(mul(div(numerador(preparada), total), CIEN), DECIMALES_INDIVISO),
      ),
    })),
  );
}

/** The order of precedence of RCAT art. 63 fr. IV: a) or b) if declared, otherwise c). */
function indivisosResueltos(
  condominio: Condominio,
  opciones: OpcionesCondominio,
): ResueltoOError {
  const preparadas = preparaUnidades(condominio);
  if (!preparadas.ok) return preparadas;
  const tolerancia = round(
    numeric(opciones.toleranciaCierre ?? TOLERANCIA_CIERRE_INDIVISOS),
    DECIMALES_INDIVISO,
  );
  const declarados = indivisosDeclarados(preparadas.preparadas, condominio, tolerancia);
  if (declarados === undefined) {
    return indivisosPorAutoridadDe(preparadas.preparadas, condominio.modalidad, opciones);
  }
  if (declarados.ok) return declarados;
  // Practice mode rescues only indivisos that do not close: an incomplete declaration is still an
  // error, because filling it in would be inventing an indiviso.
  if (opciones.modoPractica === true && declarados.error.codigo === 'indivisos-no-cierran') {
    return indivisosPorAutoridadDe(preparadas.preparadas, condominio.modalidad, opciones);
  }
  return declarados;
}

function proyecta(resueltos_: IndivisosResueltos): IndivisosDelCondominio {
  return {
    origen: resueltos_.origen,
    indivisos: resueltos_.unidades.map((unidad) => unidad.indiviso),
    suma: resueltos_.suma,
  };
}

/** The indivisos the cadastral authority computes, by method c) of RCAT art. 63 fr. IV. */
export function indivisosPorAutoridad(
  condominio: Condominio,
  opciones: OpcionesCondominio = {},
): ResultadoIndivisos {
  const preparadas = preparaUnidades(condominio);
  if (!preparadas.ok) return preparadas;
  const resultado = indivisosPorAutoridadDe(
    preparadas.preparadas,
    condominio.modalidad,
    opciones,
  );
  return resultado.ok ? { ok: true, indivisos: proyecta(resultado.resueltos) } : resultado;
}

/**
 * The indivisos of the condominium, by the order of precedence of RCAT art. 63 fr. IV: those
 * declared in the memoria descriptiva or in the assembly, and failing both the ones the cadastral
 * authority computes.
 */
export function indivisosDelCondominio(
  condominio: Condominio,
  opciones: OpcionesCondominio = {},
): ResultadoIndivisos {
  const resultado = indivisosResueltos(condominio, opciones);
  return resultado.ok ? { ok: true, indivisos: proyecta(resultado.resueltos) } : resultado;
}

/**
 * The verification formula of RCAT art. 63 fr. IV and Manual IV.4.3.4: `PIN = (VCU / ΣVCU) x 100`.
 *
 * The authority may compute it to check that the indivisos of the condominium were determined
 * correctly. It is a check, never the source of the indiviso that appraises: «el indiviso elegido
 * [...] es invariable».
 */
export function indivisosPorValor(
  unidades: readonly ValorUnidadCondominio[],
): readonly IndivisoDeUnidad[] {
  const total = suma(unidades.map((unidad) => unidad.valorCatastral));
  if (!isPositive(total)) return [];
  return unidades.map((unidad) =>
    indivisoDeUnidad(
      unidad.identificador,
      round(mul(div(unidad.valorCatastral, total), CIEN), DECIMALES_INDIVISO),
    ),
  );
}

/** A common construction, kept next to the value of the whole of it. */
interface ComunValuada {
  readonly declarada: UnidadConstructiva;
  readonly valor: ValorUnidadConstructiva;
}

/**
 * Appraises every unit of a condominium: its private land, its share of the common land, its private
 * constructions and its share of the common ones.
 *
 * @param condominio - The condominium, with its modality and its units.
 * @param valorUnitarioSuelo - VUS of the homogeneous area or the value band (see `ubicarVus`).
 * @param opciones - The tolerance of the indivisos and the readings of section 7 that are not the
 *   default.
 * @throws {RangeError} When a figure or a measurement is not valid for its step.
 */
export function valorCondominio(
  condominio: Condominio,
  valorUnitarioSuelo: Numeric,
  opciones: OpcionesCondominio = {},
): ResultadoCondominio {
  const resultado = indivisosResueltos(condominio, opciones);
  if (!resultado.ok) return resultado;
  const { origen, unidades: conIndiviso, suma: sumaIndivisos } = resultado.resueltos;

  const avisos: AvisoCondominio[] = [];
  if (
    origen === 'autoridad-catastral' &&
    condominio.unidades.some((unidad) => unidad.indivisoPorcentaje !== undefined)
  ) {
    avisos.push({
      codigo: 'indivisos-recalculados',
      mensaje:
        'the declared indivisos do not close at 100 %, so method c) of RCAT art. 63 fr. IV was applied in practice mode; outside practice this is an error',
    });
  }
  if (opciones.indivisoMixtoDelManual === true) {
    avisos.push({
      codigo: 'indiviso-mixto-del-manual',
      mensaje:
        'the indiviso of the mixed condominium follows case III of the Manual, not the formula of the Reglamento that the Manual own example applies (pending num. 21)',
    });
  }
  if (opciones.areasComunesPorSuperficie === true) {
    avisos.push({
      codigo: 'areas-comunes-por-superficie',
      mensaje:
        'each share of a common construction was valued from its share of the area, the second of the two forms the Manual gives',
    });
  }

  // The unit value of the land: the bare VUS of RCAT art. 64 and Manual IV.4.3.4, or the applicable
  // unit value of the matrix parcel under the reading of CFEM art. 199 (pending num. 12).
  let valorUnitarioAplicableSuelo = round(numeric(valorUnitarioSuelo), DECIMALES_VALOR);
  if (opciones.factoresDeTerreno === true) {
    if (condominio.predioMatriz === undefined) {
      return error({
        codigo: 'predio-matriz-no-declarado',
        mensaje:
          'the reading of CFEM art. 199 values the land with the factors of the matrix parcel, so the matrix parcel has to be declared (section 7.3)',
      });
    }
    valorUnitarioAplicableSuelo = valorTerreno(
      condominio.predioMatriz,
      valorUnitarioSuelo,
    ).valorUnitarioAplicable;
    avisos.push({
      codigo: 'factores-de-terreno-cfem-199',
      mensaje:
        'the land of each unit was valued with the factors of the matrix parcel, the reading of CFEM art. 199, instead of the bare VUS of RCAT art. 64 (pending num. 12)',
    });
  }

  const superficieTerrenoM2 = medida(condominio.superficieTerrenoM2, 'superficieTerrenoM2');
  const sumaAreasPrivativasTerrenoM2 = suma(
    conIndiviso.map((unidad) => unidad.areaPrivativaTerrenoM2),
  );
  const areaComunTerrenoM2 = sub(superficieTerrenoM2, sumaAreasPrivativasTerrenoM2);
  if (compare(areaComunTerrenoM2, ZERO) < 0) {
    return error({
      codigo: 'area-comun-terreno-negativa',
      superficieTerrenoM2,
      sumaAreasPrivativasM2: sumaAreasPrivativasTerrenoM2,
      mensaje: `the private land areas add up to ${toFixed(sumaAreasPrivativasTerrenoM2, DECIMALES_MEDIDA)} m2, more than the ${toFixed(superficieTerrenoM2, DECIMALES_MEDIDA)} m2 of the condominium, so TC = TT - ΣTP would be negative (RCAT art. 63)`,
    });
  }

  const comunes: readonly ComunValuada[] = (condominio.construccionesComunes ?? []).map(
    (declarada) => ({ declarada, valor: valorUnidadConstructiva(declarada) }),
  );
  const areaComunConstruccionM2 = suma(
    comunes
      .filter(({ declarada }) => declarada.unidad === 'M2')
      .map(({ declarada }) => medida(declarada.cantidad, 'cantidad')),
  );
  if (condominio.superficieConstruccionTotalM2 !== undefined) {
    const esperada = sub(
      medida(condominio.superficieConstruccionTotalM2, 'superficieConstruccionTotalM2'),
      suma(conIndiviso.map((unidad) => unidad.areaPrivativaConstruccionM2)),
    );
    if (compare(esperada, areaComunConstruccionM2) !== 0) {
      return error({
        codigo: 'area-comun-construccion-no-cuadra',
        declarada: areaComunConstruccionM2,
        esperada,
        mensaje: `the common constructions add up to ${toFixed(areaComunConstruccionM2, DECIMALES_MEDIDA)} m2 and CT - ΣCP gives ${toFixed(esperada, DECIMALES_MEDIDA)} m2; the identity CC = CT - ΣCP of RCAT art. 63 does not hold`,
      });
    }
  }

  const valuadas = conIndiviso.map((unidad): ValorUnidadCondominio => {
    const { indiviso } = unidad;
    const areaComunDeLaUnidad = round(mul(areaComunTerrenoM2, indiviso.fraccion), DECIMALES_MEDIDA);
    const valorTerrenoPrivativo = round(
      mul(unidad.areaPrivativaTerrenoM2, valorUnitarioAplicableSuelo),
      DECIMALES_VALOR,
    );
    const valorTerrenoComun = round(
      mul(areaComunDeLaUnidad, valorUnitarioAplicableSuelo),
      DECIMALES_VALOR,
    );
    const privativas = (unidad.unidad.construccionesPrivativas ?? []).map((construccion) =>
      valorUnidadConstructiva(construccion),
    );
    const construccionesComunes = comunes.map(({ declarada, valor }) => {
      if (opciones.areasComunesPorSuperficie !== true) {
        return round(mul(valor.valor, indiviso.fraccion), DECIMALES_VALOR);
      }
      const cantidad = round(mul(valor.cantidad, indiviso.fraccion), DECIMALES_MEDIDA);
      return valorUnidadConstructiva({ ...declarada, cantidad }).valor;
    });
    const valorConstruccionPrivativa = suma(privativas.map((privativa) => privativa.valor));
    const valorConstruccionComun = suma(construccionesComunes);
    const valorTerrenoDeLaUnidad = round(
      add(valorTerrenoPrivativo, valorTerrenoComun),
      DECIMALES_VALOR,
    );
    return {
      identificador: unidad.unidad.identificador,
      parte: unidad.parte,
      indiviso,
      areaPrivativaTerrenoM2: unidad.areaPrivativaTerrenoM2,
      areaComunTerrenoM2: areaComunDeLaUnidad,
      valorTerrenoPrivativo,
      valorTerrenoComun,
      valorTerreno: valorTerrenoDeLaUnidad,
      construccionesPrivativas: privativas,
      valorConstruccionPrivativa,
      construccionesComunes,
      valorConstruccionComun,
      valorCatastral: round(
        add(valorTerrenoDeLaUnidad, add(valorConstruccionPrivativa, valorConstruccionComun)),
        DECIMALES_VALOR,
      ),
    };
  });

  // «Se calcularán primero las unidades en su modalidad horizontal y posteriormente las unidades en
  // su modalidad vertical» (Manual IV.4.3.4 num. 2 fr. VIII).
  const unidades =
    condominio.modalidad === 'mixto'
      ? [
          ...valuadas.filter((unidad) => unidad.parte === 'horizontal'),
          ...valuadas.filter((unidad) => unidad.parte === 'vertical'),
        ]
      : valuadas;

  return {
    ok: true,
    valor: {
      modalidad: condominio.modalidad,
      indivisos: { origen, indivisos: unidades.map((unidad) => unidad.indiviso), suma: sumaIndivisos },
      superficieTerrenoM2,
      sumaAreasPrivativasTerrenoM2,
      areaComunTerrenoM2,
      areaComunConstruccionM2,
      construccionesComunes: comunes.map(({ valor }) => valor),
      unidades,
      valorCatastralTotal: round(
        suma(unidades.map((unidad) => unidad.valorCatastral)),
        DECIMALES_VALOR,
      ),
      avisos,
    },
  };
}
