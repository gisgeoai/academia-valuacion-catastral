/**
 * Land value of a parcel: the seven factors, the applicable factor and the VCT.
 *
 * Source of every rule and constant: Manual Catastral del Estado de México 2024 (Gaceta del
 * Gobierno, 29-may-2024), apartados IV, IV.4.1, IV.4.1.1 and IV.4.1.2, and CFEM arts. 190 and 199.
 * The rules, their citations and the open "criterio" points are written out in
 * docs/reglas-valuacion.md sections 3 and 5; this module implements them and nothing else.
 *
 * `VCT = SP × VUS × (FFe × FFo × FI × FA × FT × FP × FR)`, computed in the order the Manual fixes
 * (IV.4.1, paso CUARTO, núms. 1 to 5): each factor to five decimals, the product to five with a floor
 * of 0.50000, the applicable unit value to two, and the VCT. The Manual gives the VCT no decimals;
 * rounding it to two, pesos with centavos, is a criterio of the Academy (section 5).
 *
 * Everything here is a pure function on exact decimals. Judgment inputs (position, shape, height,
 * usable area) arrive as data: the engine never infers them (docs/reglas-valuacion.md section 3.5).
 */

import {
  add,
  compare,
  decimal,
  div,
  isPositive,
  max,
  min,
  mul,
  numeric,
  ONE,
  product,
  round,
  sub,
  type Decimal,
  type Numeric,
} from './decimal.ts';

/** Position of the parcel inside its block (Manual IV.4.1.1 num. 6). */
export type PosicionEnManzana =
  | 'interior'
  | 'intermedio'
  | 'esquinero'
  | 'frentes-no-contiguos'
  | 'cabecero'
  | 'manzanero';

/** Shape of the parcel (Manual IV.4.1.2 num. 1). */
export type FormaDelPredio = 'regular' | 'irregular';

/** Factor of each position. Interior also excludes every other factor of the land. */
const FACTOR_POSICION: Readonly<Record<PosicionEnManzana, string>> = {
  interior: '0.50',
  intermedio: '1.00',
  esquinero: '1.10',
  'frentes-no-contiguos': '1.10',
  cabecero: '1.20',
  manzanero: '1.30',
};

/** Positions whose factor of depth uses half of the measured depth (Manual IV.4.1.1 num. 2). */
const FONDO_AL_50: ReadonlySet<PosicionEnManzana> = new Set<PosicionEnManzana>([
  'manzanero',
  'cabecero',
  'frentes-no-contiguos',
]);

const DECIMALES_FACTOR = 5;
const DECIMALES_VALOR = 2;
/** Measurements and surfaces are normalized to two decimals before any calculation (section 5). */
const DECIMALES_MEDIDA = 2;

/** The frontage below which the factor of frontage applies (Manual IV.4.1.1 num. 1). */
export const FRENTE_MINIMO = decimal('3.50');
const FRENTE_MEDIO_MINIMO = decimal('1.75');
const PISO_FRENTE = decimal('0.50');
const PISO_FONDO = decimal('0.60');
const PISO_IRREGULARIDAD = decimal('0.50');
const PISO_AREA = decimal('0.70');
const PISO_TOPOGRAFIA = decimal('0.50');
const PISO_RESTRICCION = decimal('0.50');
/** Floor of the product of the land factors (Manual IV.4.1, paso CUARTO, núm. 3). */
export const PISO_FACTOR_TERRENO = decimal('0.50');
const DOS = decimal('2');

/** The factors of the land, by the field names of {@link FactoresTerreno}. */
export type FactorDelTerreno = 'frente' | 'fondo' | 'irregularidad' | 'area' | 'topografia' | 'posicion' | 'restriccion';

/** The floor of each factor (Manual IV.4.1.1 núms. 1 to 7). The table of positions has none. */
export const MINIMO_DEL_FACTOR: Readonly<Record<FactorDelTerreno, Decimal | null>> = {
  frente: PISO_FRENTE,
  fondo: PISO_FONDO,
  irregularidad: PISO_IRREGULARIDAD,
  area: PISO_AREA,
  topografia: PISO_TOPOGRAFIA,
  posicion: null,
  restriccion: PISO_RESTRICCION,
};

/** The lot base of the homogeneous area: the prototype the factors compare against (CFEM art. 190). */
export interface LoteBase {
  /** FoB, base depth in metres. */
  readonly fondoBaseM: Numeric;
  /** AB, base area in square metres (AB = FeB × FoB; the base frontage enters no formula). */
  readonly areaBaseM2: Numeric;
}

/** A parcel to appraise. Judgment inputs are declared, never inferred. */
export interface Predio {
  /** SP, total surface of the land in square metres. */
  readonly superficieM2: Numeric;
  /** Fe, frontage of the main access in metres. */
  readonly frenteM: Numeric;
  /** Fo, depth measured from the frontage of the main access, in metres. */
  readonly fondoM: Numeric;
  readonly posicion: PosicionEnManzana;
  readonly loteBase: LoteBase;
  /**
   * Regular when absent. An engine convention, not a rule of the Manual: a shape left undeclared is
   * read as regular, the case of IV.4.1.2 num. 1 in which FI is 1.00000.
   */
  readonly forma?: FormaDelPredio;
  /** AI, inscribed area in square metres. Required when the shape is irregular. */
  readonly areaInscritaM2?: Numeric;
  /** H, height of the slope or level difference in metres. At street level when absent or zero. */
  readonly alturaM?: Numeric;
  /** AA, usable area in square metres. Only with an official restriction ruling (Manual IV.4.1.1 num. 7). */
  readonly areaAprovechableM2?: Numeric;
}

/** The seven factors of a parcel and the applicable factor, each to five decimals. */
export interface FactoresTerreno {
  readonly frente: Decimal;
  readonly fondo: Decimal;
  readonly irregularidad: Decimal;
  readonly area: Decimal;
  readonly topografia: Decimal;
  readonly posicion: Decimal;
  readonly restriccion: Decimal;
  /** Product of the seven, rounded to five decimals. */
  readonly producto: Decimal;
  /** The product, or 0.50000 when the product falls below it. */
  readonly aplicable: Decimal;
  /** True when the 0.50000 floor replaced the product. */
  readonly pisoAplicado: boolean;
}

/** Land value of a parcel, step by step. */
export interface ValorTerreno {
  readonly factores: FactoresTerreno;
  /** VUS × applicable factor, to two decimals. */
  readonly valorUnitarioAplicable: Decimal;
  /** VCT = applicable unit value × SP, to two decimals (the two decimals are a criterio, section 5). */
  readonly valorCatastralTerreno: Decimal;
}

function medida(value: Numeric, name: string): Decimal {
  const rounded = round(numeric(value), DECIMALES_MEDIDA);
  if (!isPositive(rounded)) {
    throw new RangeError(`${name} must be a measurement greater than 0 (received ${String(value)})`);
  }
  return rounded;
}

function superficieRestante(value: Numeric, name: string): Decimal {
  const rounded = round(numeric(value), DECIMALES_MEDIDA);
  if (compare(rounded, decimal('0')) < 0) {
    throw new RangeError(`${name} cannot be negative (received ${String(value)})`);
  }
  return rounded;
}

/** Fe / 3.50 before rounding and floor (Manual IV.4.1.1 num. 1). */
export function formulaFrente(frenteM: Numeric): Decimal {
  return div(medida(frenteM, 'frenteM'), FRENTE_MINIMO);
}

/**
 * FFe = Fe / 3.50, the factor of frontage (Manual IV.4.1.1 num. 1).
 *
 * 1.00000 from 3.50 m up; 0.50000 from 0.01 m to 1.75 m; never below 0.50000.
 */
export function factorFrente(frenteM: Numeric): Decimal {
  const frente = medida(frenteM, 'frenteM');
  // Stryker disable next-line EqualityOperator: equivalent mutant. The two guards are shortcuts
  // that only differ from the general formula strictly above or below the boundary: at exactly
  // 3.50 m it already gives 1.00000, and at exactly 1.75 m it already gives the 0.50000 floor.
  if (compare(frente, FRENTE_MINIMO) >= 0) return ONE;
  // Stryker disable next-line EqualityOperator: equivalent mutant, as above.
  if (compare(frente, FRENTE_MEDIO_MINIMO) <= 0) return PISO_FRENTE;
  return max(round(formulaFrente(frente), DECIMALES_FACTOR), PISO_FRENTE);
}

/** Whether the position compares half of the measured depth (Manual IV.4.1.1 num. 2). */
export function usaMitadDelFondo(posicion: PosicionEnManzana): boolean {
  return FONDO_AL_50.has(posicion);
}

/**
 * The depth that is compared with the base depth: the measured one, or half of it by position.
 *
 * criterio (docs/reglas-valuacion.md section 5): half of the depth is rounded to two decimals, as a
 * measurement, before it enters the formula and the 1.00000 guard, although section 5 leaves the
 * other intermediate quotients unrounded. Pending confirmation by a certified appraiser.
 */
export function fondoParaFactor(fondoM: Numeric, posicion: PosicionEnManzana): Decimal {
  const medido = medida(fondoM, 'fondoM');
  return usaMitadDelFondo(posicion) ? round(div(medido, DOS), DECIMALES_MEDIDA) : medido;
}

/** 0.60 + ((FoB / Fo) × 0.40) before rounding, floor and the 1.00000 guard (Manual IV.4.1.1 num. 2). */
export function formulaFondo(input: {
  readonly fondoM: Numeric;
  readonly fondoBaseM: Numeric;
  readonly posicion: PosicionEnManzana;
}): Decimal {
  const fondoBase = medida(input.fondoBaseM, 'fondoBaseM');
  const fondo = fondoParaFactor(input.fondoM, input.posicion);
  return add(PISO_FONDO, mul(div(fondoBase, fondo), decimal('0.40')));
}

/**
 * FFo = 0.60 + ((FoB / Fo) × 0.40), the factor of depth (Manual IV.4.1.1 num. 2).
 *
 * 1.00000 when the depth does not exceed the base depth; never below 0.60000. A manzanero, cabecero
 * or frentes-no-contiguos parcel uses half of the measured depth.
 */
export function factorFondo(input: {
  readonly fondoM: Numeric;
  readonly fondoBaseM: Numeric;
  readonly posicion: PosicionEnManzana;
}): Decimal {
  const fondoBase = medida(input.fondoBaseM, 'fondoBaseM');
  const fondo = fondoParaFactor(input.fondoM, input.posicion);
  // Stryker disable next-line EqualityOperator: equivalent mutant. The guard matters for a depth
  // shallower than the base one, where the formula would go above 1; at exactly the base depth the
  // formula already gives 0.60 + (1 x 0.40) = 1.00000.
  if (compare(fondo, fondoBase) <= 0) return ONE;
  return max(round(formulaFondo(input), DECIMALES_FACTOR), PISO_FONDO);
}

/** 0.50 + ((AI / 2) / SP) before rounding and floor (Manual IV.4.1.1 num. 3). */
export function formulaIrregularidad(input: { readonly superficieM2: Numeric; readonly areaInscritaM2: Numeric }): Decimal {
  const superficie = medida(input.superficieM2, 'superficieM2');
  return add(PISO_IRREGULARIDAD, div(div(medida(input.areaInscritaM2, 'areaInscritaM2'), DOS), superficie));
}

/**
 * FI = 0.50 + ((AI / 2) / SP), the factor of irregularity (Manual IV.4.1.1 num. 3).
 *
 * 1.00000 for a regular shape; never below 0.50000. The inscribed area is the regular fraction of
 * the parcel, so it is smaller than the total surface.
 */
export function factorIrregularidad(input: {
  readonly superficieM2: Numeric;
  readonly forma?: FormaDelPredio;
  readonly areaInscritaM2?: Numeric;
}): Decimal {
  if ((input.forma ?? 'regular') === 'regular') return ONE;
  if (input.areaInscritaM2 === undefined) {
    throw new RangeError('an irregular parcel needs its inscribed area (areaInscritaM2)');
  }
  const superficie = medida(input.superficieM2, 'superficieM2');
  const inscrita = medida(input.areaInscritaM2, 'areaInscritaM2');
  if (compare(inscrita, superficie) >= 0) {
    throw new RangeError('areaInscritaM2 must be smaller than superficieM2: it is the regular fraction of the parcel');
  }
  const factor = formulaIrregularidad({ superficieM2: superficie, areaInscritaM2: inscrita });
  return max(round(factor, DECIMALES_FACTOR), PISO_IRREGULARIDAD);
}

/** 0.70 + ((AB / SP) × 0.30) before rounding, floor and cap (Manual IV.4.1.1 num. 4). */
export function formulaArea(input: { readonly superficieM2: Numeric; readonly areaBaseM2: Numeric }): Decimal {
  const superficie = medida(input.superficieM2, 'superficieM2');
  const areaBase = medida(input.areaBaseM2, 'areaBaseM2');
  return add(PISO_AREA, mul(div(areaBase, superficie), decimal('0.30')));
}

/**
 * FA = 0.70 + ((AB / SP) × 0.30), the factor of area (Manual IV.4.1.1 num. 4).
 *
 * 1.00000 when the surface does not exceed the base area, which is also the cap of the formula;
 * never below 0.70000.
 */
export function factorArea(input: { readonly superficieM2: Numeric; readonly areaBaseM2: Numeric }): Decimal {
  const superficie = medida(input.superficieM2, 'superficieM2');
  const areaBase = medida(input.areaBaseM2, 'areaBaseM2');
  // Stryker disable next-line EqualityOperator: equivalent mutant. The guard matters for a plot
  // smaller than the base one, where the formula would go above 1 before the 1.00000 cap; at
  // exactly the base area the formula already gives 0.70 + (1 x 0.30) = 1.00000.
  if (compare(superficie, areaBase) <= 0) return ONE;
  return min(max(round(formulaArea({ superficieM2: superficie, areaBaseM2: areaBase }), DECIMALES_FACTOR), PISO_AREA), ONE);
}

/** 1.00 − ((H / 2) / Fo) before rounding and floor (Manual IV.4.1.1 num. 5). */
export function formulaTopografia(input: { readonly fondoM: Numeric; readonly alturaM: Numeric }): Decimal {
  const altura = superficieRestante(input.alturaM, 'alturaM');
  return sub(ONE, div(div(altura, DOS), medida(input.fondoM, 'fondoM')));
}

/**
 * FT = 1.00 − ((H / 2) / Fo), the factor of topography (Manual IV.4.1.1 num. 5).
 *
 * 1.00000 for a parcel at the level of the street; never below 0.50000.
 */
export function factorTopografia(input: { readonly fondoM: Numeric; readonly alturaM?: Numeric }): Decimal {
  const altura = superficieRestante(input.alturaM ?? 0, 'alturaM');
  if (!isPositive(altura)) return ONE;
  return max(round(formulaTopografia({ fondoM: input.fondoM, alturaM: altura }), DECIMALES_FACTOR), PISO_TOPOGRAFIA);
}

/** FP, the factor of position inside the block (Manual IV.4.1.1 num. 6). */
export function factorPosicion(posicion: PosicionEnManzana): Decimal {
  const factor = FACTOR_POSICION[posicion];
  if (factor === undefined) throw new RangeError(`unknown position: ${String(posicion)}`);
  return decimal(factor);
}

/** 0.50 + ((AA / 2) / SP) before rounding and floor (Manual IV.4.1.1 num. 7). */
export function formulaRestriccion(input: { readonly superficieM2: Numeric; readonly areaAprovechableM2: Numeric }): Decimal {
  const superficie = medida(input.superficieM2, 'superficieM2');
  const aprovechable = superficieRestante(input.areaAprovechableM2, 'areaAprovechableM2');
  return add(PISO_RESTRICCION, div(div(aprovechable, DOS), superficie));
}

/**
 * FR = 0.50 + ((AA / 2) / SP), the factor of restriction (Manual IV.4.1.1 num. 7).
 *
 * 1.00000 without an official ruling that delimits a restricted surface; 0.50 when the parcel has no
 * usable area left (procedimiento núm. 4), which is its minimum. The usable area is smaller than the
 * total surface.
 */
export function factorRestriccion(input: {
  readonly superficieM2: Numeric;
  readonly areaAprovechableM2?: Numeric;
}): Decimal {
  if (input.areaAprovechableM2 === undefined) return ONE;
  const superficie = medida(input.superficieM2, 'superficieM2');
  const aprovechable = superficieRestante(input.areaAprovechableM2, 'areaAprovechableM2');
  if (compare(aprovechable, superficie) >= 0) {
    throw new RangeError('areaAprovechableM2 must be smaller than superficieM2: a restricted parcel loses surface');
  }
  if (!isPositive(aprovechable)) return PISO_RESTRICCION;
  const factor = formulaRestriccion({ superficieM2: superficie, areaAprovechableM2: aprovechable });
  return max(round(factor, DECIMALES_FACTOR), PISO_RESTRICCION);
}

/**
 * The seven factors of a parcel, their product to five decimals and the applicable factor.
 *
 * An interior parcel excludes the other six factors, which are 1.00000 (Manual IV.4.1.1 num. 6,
 * final paragraph). The product has no cap: a manzanero with no demerits reaches 1.30.
 */
export function factoresTerreno(predio: Predio): FactoresTerreno {
  const posicion = factorPosicion(predio.posicion);
  const interior = predio.posicion === 'interior';
  const frente = interior ? ONE : factorFrente(predio.frenteM);
  const fondo = interior
    ? ONE
    : factorFondo({
        fondoM: predio.fondoM,
        fondoBaseM: predio.loteBase.fondoBaseM,
        posicion: predio.posicion,
      });
  const irregularidad = interior
    ? ONE
    : factorIrregularidad({
        superficieM2: predio.superficieM2,
        ...(predio.forma === undefined ? {} : { forma: predio.forma }),
        ...(predio.areaInscritaM2 === undefined ? {} : { areaInscritaM2: predio.areaInscritaM2 }),
      });
  const area = interior
    ? ONE
    : factorArea({ superficieM2: predio.superficieM2, areaBaseM2: predio.loteBase.areaBaseM2 });
  const topografia = interior
    ? ONE
    : factorTopografia({
        fondoM: predio.fondoM,
        ...(predio.alturaM === undefined ? {} : { alturaM: predio.alturaM }),
      });
  const restriccion = interior
    ? ONE
    : factorRestriccion({
        superficieM2: predio.superficieM2,
        ...(predio.areaAprovechableM2 === undefined ? {} : { areaAprovechableM2: predio.areaAprovechableM2 }),
      });

  return conProducto({ frente, fondo, irregularidad, area, topografia, posicion, restriccion });
}

/** The seven factors of the land, each already to five decimals. */
export type SieteFactores = Readonly<Record<FactorDelTerreno, Decimal>>;

/** The product of the seven to five decimals and the 0.50000 floor (Manual IV.4.1, secuencia). */
function conProducto(f: SieteFactores): FactoresTerreno {
  const producto = round(
    product([f.frente, f.fondo, f.irregularidad, f.area, f.topografia, f.posicion, f.restriccion]),
    DECIMALES_FACTOR,
  );
  const pisoAplicado = compare(producto, PISO_FACTOR_TERRENO) < 0;
  return { ...f, producto, aplicable: pisoAplicado ? PISO_FACTOR_TERRENO : producto, pisoAplicado };
}

/**
 * The rest of the sequence of Manual IV.4.1 from seven factors already determined: product, floor,
 * applicable unit value and VCT. `valorTerreno` is this with the factors of the parcel; the preview of
 * step 3 of the simulator uses it with another factor of position.
 *
 * @throws {RangeError} When the unit value or the surface is not a positive figure.
 */
export function valorConFactores(factores: SieteFactores, valorUnitarioSuelo: Numeric, superficieM2: Numeric): ValorTerreno {
  const vus = medida(valorUnitarioSuelo, 'valorUnitarioSuelo');
  const superficie = medida(superficieM2, 'superficieM2');
  const conjunto = conProducto(factores);
  const valorUnitarioAplicable = round(mul(vus, conjunto.aplicable), DECIMALES_VALOR);
  return {
    factores: conjunto,
    valorUnitarioAplicable,
    valorCatastralTerreno: round(mul(valorUnitarioAplicable, superficie), DECIMALES_VALOR),
  };
}

/**
 * Land value of a parcel with the unit value of its homogeneous area or value band.
 *
 * The VUS is the one the tables publish for the area of the parcel's block, or the one of the band of
 * its main access, for the whole surface and with no strip of depth (docs/reglas-valuacion.md
 * section 3.2). Locating it is the caller's job: this function appraises with the value it is given,
 * and refuses a value that is not positive, so a row published as 0.0 is never appraised (section 6).
 *
 * @throws {RangeError} When the unit value or a measurement is not a positive figure.
 */
export function valorTerreno(predio: Predio, valorUnitarioSuelo: Numeric): ValorTerreno {
  medida(valorUnitarioSuelo, 'valorUnitarioSuelo');
  const { producto: _p, aplicable: _a, pisoAplicado: _f, ...siete } = factoresTerreno(predio);
  return valorConFactores(siete, valorUnitarioSuelo, predio.superficieM2);
}
