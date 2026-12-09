/**
 * Construction value: the three factors of a constructive unit, its value, and the VCC.
 *
 * Source of every rule and constant: Manual Catastral del Estado de México 2024 (Gaceta del
 * Gobierno, 29-may-2024), apartados IV, IV.4.2 and IV.4.2.1; CFEM art. 200; and RCAT art. 48
 * fracciones I, II and III, which is where the table of useful lives lives — not in the Manual.
 * The rules, their citations and the open "criterio" points are written out in
 * docs/reglas-valuacion.md sections 4 and 5; this module implements them and nothing else.
 *
 * `VCC = Σ por unidad constructiva [ SC × VUC × (FEC × FGC × FN) ]`, in the order the Manual fixes:
 * each factor to five decimals, the product to five with a floor of 0.40000, the applicable unit
 * value to two, the value of the unit to two, and the VCC as their sum.
 *
 * Everything here is a pure function on exact decimals. Judgment inputs (grade of conservation, age,
 * typology, number of levels) arrive as data: the engine never infers them (section 3.5). The useful
 * life of the typology arrives as data too, resolved by `src/vida-util.ts`, which holds the cuadro of
 * RCAT art. 48 fr. I and the nine typologies the Manual's cuadro (IV.4.2.1 num. 1) adds to it.
 */

import {
  add,
  compare,
  decimal,
  isPositive,
  max,
  mul,
  numeric,
  ONE,
  round,
  sub,
  ZERO,
  type Decimal,
  type Numeric,
} from './decimal.ts';

/** Grade of conservation of a construction (Manual IV.4.2.1 num. 2; RCAT art. 48 fr. II). */
export type GradoConservacion = 'bueno' | 'normal' | 'regular' | 'malo' | 'ruinoso';

/** The units of measurement the table of construction values publishes (Decreto 386, págs. 722–724). */
export const UNIDADES_DE_MEDIDA = ['M2', 'ML', 'M3', 'KG', 'TON'] as const;

/** Unit of measurement a typology is published in. */
export type UnidadDeMedida = (typeof UNIDADES_DE_MEDIDA)[number];

/** FGC of each grade, as the table prints it. */
const FACTOR_CONSERVACION: Readonly<Record<GradoConservacion, string>> = {
  bueno: '1.00000',
  normal: '0.90000',
  regular: '0.75000',
  malo: '0.40000',
  ruinoso: '0.08000',
};

/**
 * Grades that replace the whole product: with a bad or ruinous grade the factors of age and levels
 * are 1.00000 and the floor of 0.40000 does not apply, so the factor of the table is used directly
 * (Manual IV.4.2.1, final paragraph; RCAT art. 48, final paragraph).
 */
const SIN_EDAD_NI_NIVELES: ReadonlySet<GradoConservacion> = new Set<GradoConservacion>([
  'malo',
  'ruinoso',
]);

/**
 * Useful life in years and its annual demerit coefficient (RCAT art. 48 fr. I).
 *
 * The CDA is 0.40 divided by the useful life, rounded to five decimals, which is why the factor of
 * age reaches its 0.60000 floor around the end of the useful life. It lands on 0.60000 exactly only
 * for the lives that divide 0.40 exactly (20, 40 and 80 years); at 15 and 60 years it falls just
 * below and the floor catches it, and at 70 years it lands just above, at 0.60030.
 */
const CDA_POR_VIDA_UTIL: ReadonlyMap<number, string> = new Map([
  [15, '0.02667'],
  [20, '0.02000'],
  [40, '0.01000'],
  [60, '0.00667'],
  [70, '0.00571'],
  [80, '0.00500'],
]);

/** The useful lives the Reglamento publishes, in years. */
export const VIDAS_UTILES: readonly number[] = [...CDA_POR_VIDA_UTIL.keys()];

const DECIMALES_FACTOR = 5;
const DECIMALES_VALOR = 2;
/** The quantity of a constructive unit is measured to two decimals (Manual IV, VCC). */
const DECIMALES_MEDIDA = 2;

/** Floor of the factor of age (Manual IV.4.2.1 num. 1: "en ningún caso … inferior a 0.60000"). */
export const PISO_FACTOR_EDAD = decimal('0.60');
/**
 * Floor of the product of the construction factors (Manual IV.4.2.1, final paragraph).
 *
 * With the published tables it never binds: the factor of age floors at 0.60000, the lowest FGC
 * outside the excluded grades is 0.75000 and FN is never below 1.00000, so the lowest product the
 * tables can reach is 0.45000. It is implemented because the norm states it, and documented because
 * the only grades that would cross it are the two the same paragraph excludes from it.
 */
export const PISO_FACTOR_CONSTRUCCION = decimal('0.40');

const COEFICIENTE_NIVELES = decimal('0.002');
const NIVELES_SIN_INCREMENTO = 2;

/** A constructive unit of the parcel: one typology, measured and valued apart (Manual IV.4.2). */
export interface UnidadConstructiva {
  /** SC, quantity in the unit of measurement of its typology. */
  readonly cantidad: Numeric;
  /** Unit of measurement the quantity is expressed in, as the typology is published. */
  readonly unidad: UnidadDeMedida;
  /** VUC, construction unit value of the typology, in pesos per unit of measurement. */
  readonly valorUnitarioConstruccion: Numeric;
  /** ACI, whole years since the initial construction or the last remodelling. */
  readonly anios: number;
  /**
   * AVU, useful life of the typology in years: one of {@link VIDAS_UTILES}. `vidaUtilDeTipologia`
   * resolves it from the typology, where RCAT art. 48 fr. I assigns one.
   */
  readonly vidaUtilAnios: number;
  readonly conservacion: GradoConservacion;
  /** NN, number of built levels. */
  readonly niveles: number;
  /**
   * Typology as published, e.g. 'HB3'. Optional and only carried through, so a lesson can cite it:
   * the engine does not check it against the published table of unit values and useful lives.
   */
  readonly tipologia?: string;
}

/** The product of the construction factors, with its floor. */
export interface FactorAplicableConstruccion {
  /** Product of the three factors, rounded to five decimals. */
  readonly producto: Decimal;
  /** The product, or 0.40000 when the product falls below it and the floor applies. */
  readonly aplicable: Decimal;
  /** True when the 0.40000 floor replaced the product. */
  readonly pisoAplicado: boolean;
}

/** The three factors of a constructive unit and the applicable factor, each to five decimals. */
export interface FactoresConstruccion extends FactorAplicableConstruccion {
  readonly edad: Decimal;
  readonly conservacion: Decimal;
  readonly niveles: Decimal;
  /** True when a bad or ruinous grade cancelled age and levels, and with them the floor. */
  readonly sinEdadNiNiveles: boolean;
}

/** Value of one constructive unit, step by step. */
export interface ValorUnidadConstructiva {
  readonly factores: FactoresConstruccion;
  /** SC, normalized to two decimals. */
  readonly cantidad: Decimal;
  readonly unidadDeMedida: UnidadDeMedida;
  /** VUC × applicable factor, to two decimals. */
  readonly valorUnitarioAplicable: Decimal;
  /** Value of the unit = quantity × applicable unit value, to two decimals. */
  readonly valor: Decimal;
  readonly tipologia?: string;
}

/** Construction value of a parcel: every unit, and their sum. */
export interface ValorConstruccion {
  readonly unidades: readonly ValorUnidadConstructiva[];
  /** VCC = sum of the values of the units, in pesos with cents. */
  readonly valorCatastralConstruccion: Decimal;
}

function entero(value: number, name: string, minimo: number): number {
  if (!Number.isInteger(value) || value < minimo) {
    throw new RangeError(`${name} must be a whole number of at least ${minimo} (received ${value})`);
  }
  return value;
}

function medida(value: Numeric, name: string): Decimal {
  const rounded = round(numeric(value), DECIMALES_MEDIDA);
  if (!isPositive(rounded)) {
    throw new RangeError(`${name} must be a measurement greater than 0 (received ${String(value)})`);
  }
  return rounded;
}

/**
 * CDA, annual demerit coefficient of a useful life (RCAT art. 48 fr. I).
 *
 * @throws {RangeError} When the useful life is not one the Reglamento publishes.
 */
export function coeficienteDemeritoAnual(vidaUtilAnios: number): Decimal {
  const cda = CDA_POR_VIDA_UTIL.get(vidaUtilAnios);
  if (cda === undefined) {
    throw new RangeError(
      `useful life ${vidaUtilAnios} is not published: RCAT art. 48 fr. I lists ${VIDAS_UTILES.join(', ')} years`,
    );
  }
  return decimal(cda);
}

/**
 * FEC = 1.00 − (ACI × CDA), the factor of age (Manual IV.4.2.1 num. 1).
 *
 * An age greater than the useful life gives 0.60000, and the factor never goes below 0.60000.
 */
export function factorEdad(input: {
  readonly anios: number;
  readonly vidaUtilAnios: number;
}): Decimal {
  const anios = entero(input.anios, 'anios', 0);
  const cda = coeficienteDemeritoAnual(input.vidaUtilAnios);
  if (anios > input.vidaUtilAnios) return PISO_FACTOR_EDAD;
  const factor = sub(ONE, mul(decimal(anios), cda));
  return max(round(factor, DECIMALES_FACTOR), PISO_FACTOR_EDAD);
}

/** FGC, the factor of the grade of conservation (Manual IV.4.2.1 num. 2). */
export function factorConservacion(grado: GradoConservacion): Decimal {
  const factor = FACTOR_CONSERVACION[grado];
  if (factor === undefined) throw new RangeError(`unknown grade of conservation: ${String(grado)}`);
  return decimal(factor);
}

/**
 * FN = 1.00 + ((NN − 2) × 0.002), the factor of the number of levels (Manual IV.4.2.1 num. 3).
 *
 * One and two levels give 1.00000, and the factor has no cap: it grows with every level.
 */
export function factorNiveles(niveles: number): Decimal {
  const construidos = entero(niveles, 'niveles', 1);
  // Stryker disable next-line EqualityOperator: equivalent mutant. At exactly two levels the
  // increment is (2 - 2) x 0.002 = 0, so the formula already gives 1.00000.
  if (construidos <= NIVELES_SIN_INCREMENTO) return ONE;
  const incremento = mul(decimal(construidos - NIVELES_SIN_INCREMENTO), COEFICIENTE_NIVELES);
  return round(add(ONE, incremento), DECIMALES_FACTOR);
}

/**
 * The product of the three factors, to five decimals, with its floor of 0.40000.
 *
 * @param opciones.sinPiso - True for a bad or ruinous grade, the two cases the Manual excludes from
 * the floor, where the factor of the table is applied directly.
 */
export function factorAplicableConstruccion(
  factores: {
    readonly edad: Numeric;
    readonly conservacion: Numeric;
    readonly niveles: Numeric;
  },
  opciones: { readonly sinPiso?: boolean } = {},
): FactorAplicableConstruccion {
  const producto = round(
    mul(mul(numeric(factores.edad), numeric(factores.conservacion)), numeric(factores.niveles)),
    DECIMALES_FACTOR,
  );
  const pisoAplicado =
    opciones.sinPiso !== true && compare(producto, PISO_FACTOR_CONSTRUCCION) < 0;
  return {
    producto,
    aplicable: pisoAplicado ? PISO_FACTOR_CONSTRUCCION : producto,
    pisoAplicado,
  };
}

/**
 * The three factors of a constructive unit, their product and the applicable factor.
 *
 * A bad or ruinous grade of conservation cancels the factors of age and levels, which become
 * 1.00000, and with them the floor: the factor of the table is applied directly, so a ruinous
 * construction stays at 0.08000 (Manual IV.4.2.1, final paragraph).
 */
export function factoresConstruccion(unidad: UnidadConstructiva): FactoresConstruccion {
  const sinEdadNiNiveles = SIN_EDAD_NI_NIVELES.has(unidad.conservacion);
  const conservacion = factorConservacion(unidad.conservacion);
  const edad = sinEdadNiNiveles
    ? ONE
    : factorEdad({ anios: unidad.anios, vidaUtilAnios: unidad.vidaUtilAnios });
  const niveles = sinEdadNiNiveles ? ONE : factorNiveles(unidad.niveles);
  const aplicable = factorAplicableConstruccion(
    { edad, conservacion, niveles },
    { sinPiso: sinEdadNiNiveles },
  );
  return { edad, conservacion, niveles, sinEdadNiNiveles, ...aplicable };
}

/**
 * Value of one constructive unit (Manual IV.4.2, secuencia).
 *
 * It refuses a unit value that is not positive, so a typology published without a value is never
 * valued, and a quantity that is not positive.
 *
 * @throws {RangeError} When the unit value, the quantity or an input of a factor is not valid.
 */
export function valorUnidadConstructiva(unidad: UnidadConstructiva): ValorUnidadConstructiva {
  const vuc = medida(unidad.valorUnitarioConstruccion, 'valorUnitarioConstruccion');
  const cantidad = medida(unidad.cantidad, 'cantidad');
  const factores = factoresConstruccion(unidad);
  const valorUnitarioAplicable = round(mul(vuc, factores.aplicable), DECIMALES_VALOR);
  return {
    factores,
    cantidad,
    unidadDeMedida: unidad.unidad,
    valorUnitarioAplicable,
    valor: round(mul(cantidad, valorUnitarioAplicable), DECIMALES_VALOR),
    ...(unidad.tipologia === undefined ? {} : { tipologia: unidad.tipologia }),
  };
}

/**
 * VCC, construction value of a parcel: every unit valued apart, and their sum.
 *
 * Several typologies are several units: each one carries its own VUC and its own factor of levels
 * (Manual IV.4.2.1, "Para determinar el valor catastral en un edificio…"). A parcel with no
 * construction has a VCC of 0.00, which is a valid result: there is no minimum cadastral value.
 */
export function valorConstruccion(
  unidades: readonly UnidadConstructiva[],
): ValorConstruccion {
  const valuadas = unidades.map(valorUnidadConstructiva);
  return {
    unidades: valuadas,
    valorCatastralConstruccion: valuadas.reduce((suma, unidad) => add(suma, unidad.valor), ZERO),
  };
}
