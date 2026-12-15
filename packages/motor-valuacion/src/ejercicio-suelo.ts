/**
 * Step 3 of the parcel simulator, «suelo»: from the measures of the parcel to the value of its land.
 *
 * The sequence is the one of Manual IV.4.1, paso CUARTO, núms. 1 to 5 (docs/reglas-valuacion.md
 * sections 3.1, 3.4 and 5): each factor by itself to five decimals, their product to five, the floor
 * of 0.50000, the applicable unit value to two, and the VCT. The Manual gives the VCT no decimals: the
 * engine rounds it to two, pesos with centavos, as a criterio of the Academy (section 5).
 *
 * Two pieces, both pure:
 *  - `sueloEsperado` runs when the cases are written. It takes every figure from `terreno.ts` and says,
 *    for each factor, whether the rule already fixes it at 1.00000 (so the page writes it, with the
 *    reason and the citation) or the student must compute it, with the inputs of its formula. FP is
 *    never given: the student chooses a position of the table, and the preview carries, for each of
 *    the six, the product, unit value and VCT it would give, and the percent change of that VCT
 *    against «intermedio», the only thing the page shows before checking (design of step 3, 2.1).
 *  - `evaluarSuelo` compares the student's figures with it and names the rule each wrong one broke.
 *    A wrong figure does not cascade: each result is also checked against the student's own previous
 *    figures (design of step 3, section 2.4), and the error says which reference it was found on.
 *
 * Text the student types is read by `leerCifra`. Text that is not a figure, or has more decimals than
 * the step asks for, is a notice to fix the input, not a broken rule.
 */

import { compare, decimal, div, mul, ONE, product, round, sub, toFixed, truncate, ZERO, type Decimal, type Numeric, numeric } from './decimal.ts';
import { medidasEsperadas } from './ejercicio-medir.ts';
import type { Cita } from './ejercicio-ubicar.ts';
import {
  factorFondo,
  factorPosicion,
  factorTopografia,
  fondoParaFactor,
  formulaArea,
  formulaFrente,
  formulaIrregularidad,
  formulaRestriccion,
  formulaTopografia,
  formulaFondo,
  MINIMO_DEL_FACTOR,
  PISO_FACTOR_TERRENO,
  usaMitadDelFondo,
  valorConFactores,
  valorTerreno,
  type FactorDelTerreno,
  type PosicionEnManzana,
  type Predio,
  type SieteFactores,
} from './terreno.ts';

/** The six positions in the order of the table of Manual IV.4.1.1 num. 6. */
export const POSICIONES_DE_LA_TABLA = [
  'interior',
  'intermedio',
  'esquinero',
  'frentes-no-contiguos',
  'cabecero',
  'manzanero',
] as const satisfies readonly PosicionEnManzana[];

/** The seven factors in the order of the Manual (IV.4.1.1 núms. 1 to 7). */
export const FACTORES_SUELO = ['frente', 'fondo', 'irregularidad', 'area', 'topografia', 'posicion', 'restriccion'] as const satisfies readonly FactorDelTerreno[];

const SIMBOLO = {
  frente: 'FFe',
  fondo: 'FFo',
  irregularidad: 'FI',
  area: 'FA',
  topografia: 'FT',
  posicion: 'FP',
  restriccion: 'FR',
} as const satisfies Readonly<Record<FactorDelTerreno, string>>;
export type SimboloFactor = (typeof SIMBOLO)[FactorDelTerreno];

/** Every field of the step, in the order of the screen. */
export const CAMPOS_SUELO = [...FACTORES_SUELO, 'factorAplicable', 'valorUnitario', 'valorTerreno'] as const;
export type CampoSuelo = (typeof CAMPOS_SUELO)[number];

/** Why a factor is 1.00000 by rule, so the page writes it for the student. */
export type RazonDado =
  | 'interior'
  | 'frente-alcanza-el-minimo'
  | 'fondo-no-excede'
  | 'mitad-del-fondo-no-excede'
  | 'forma-regular'
  | 'superficie-no-excede'
  | 'a-nivel'
  | 'sin-dictamen-de-restriccion';

/** A known wrong reading of a factor's rule, recognized by the figure it gives. */
export type CodigoConfusion =
  | 'fondo-completo-en-posicion'
  | 'mitad-del-fondo-sin-posicion'
  | 'area-cociente-invertido'
  | 'topografia-con-mitad-del-fondo';

/** The figures a confusion gives for a factor, to five decimals: rounded and, if different, cut. */
export interface Confusion {
  readonly codigo: CodigoConfusion;
  readonly valores: readonly string[];
}

/** One factor as the engine expects it. Figures are text with the decimals of their step. */
export interface FactorEsperado {
  readonly factor: FactorDelTerreno;
  readonly simbolo: SimboloFactor;
  /** The factor, to five decimals. */
  readonly valor: string;
  /** The rule of the factor (Manual IV.4.1.1 núm. n). */
  readonly cita: Cita;
  /** Set when the rule fixes the factor: the page writes it, with this reason and citation. */
  readonly dado: { readonly razon: RazonDado; readonly cita: Cita } | null;
  /**
   * The data of the case for the formula, by the letters of the Manual, without its result; null for
   * a given factor. Fo of FFo is the depth that is compared: half of the measured one by position.
   */
  readonly entradas: Readonly<Record<string, string>> | null;
  /** The floor of the factor, to five decimals; null for the table of positions. */
  readonly minimo: string | null;
  /** The formula cut instead of rounded at five decimals, when that gives another figure. */
  readonly truncado: string | null;
  /**
   * True when the formula lands exactly on a 5 at the sixth decimal: only then does rounding half
   * away from zero, a criterio (section 5), decide the figure.
   */
  readonly empate: boolean;
  /** The figures of the known wrong readings of this factor's rule, each with its mistake. */
  readonly confusiones: readonly Confusion[];
}

/** The figures of the sequence with one factor of position. */
export interface CifrasConPosicion {
  readonly producto: string;
  readonly pisoAplicado: boolean;
  readonly factorAplicable: string;
  readonly valorUnitarioAplicable: string;
  readonly valorTerreno: string;
}

/**
 * Where the other six factors of a row of the preview come from: the parcel's correct ones; all
 * 1.00000 because interior excludes them (num. 6, final paragraph); or not computable, for a
 * non-interior position of an interior parcel, which has no frontage on a street to measure.
 */
export type OtrosFactores = 'del-predio' | 'excluidos-por-interior' | 'no-calculables';

/**
 * One row of the preview of FP: a position of the table and what it would give. Before «Comprobar»
 * the page shows only `factorPosicion` and `cambioPorcentual`, so the figures of the right position
 * do not give the answer away; `cifras` appear after checking (design of step 3, section 2.1).
 */
export interface VistaPreviaPosicion {
  readonly posicion: PosicionEnManzana;
  readonly factorPosicion: string;
  readonly otrosFactores: OtrosFactores;
  readonly cifras: CifrasConPosicion | null;
  /**
   * Change of this row's VCT against the VCT of the «intermedio» row, in whole percent with sign
   * («+10», «0», «-50»): see {@link cambioPorcentual}. Null when the row has no figures, or when the
   * «intermedio» row has none (interior parcel) or its VCT is 0.00: there is no base to compare with.
   */
  readonly cambioPorcentual: string | null;
}

/** The rules of the results of step 3, for the page to show beside each figure. */
export interface CitasDelSuelo {
  /** The product of the seven factors (CUARTO núm. 2). */
  readonly producto: readonly Cita[];
  /** The floor of 0.50000 (CUARTO núm. 3). */
  readonly piso: readonly Cita[];
  /** The applicable unit value (CUARTO núm. 4). */
  readonly unitario: readonly Cita[];
  /** The VCT (CUARTO núm. 5), and the criterio that rounds it to two decimals (section 5). */
  readonly terreno: readonly Cita[];
  /** The table of positions and their factors (IV.4.1.1 núm. 6). */
  readonly posiciones: readonly Cita[];
}

/** The engine's answer to step 3 for a parcel. */
export interface SueloEsperado {
  /** The position of the parcel: the answer to the choice of FP. */
  readonly posicion: PosicionEnManzana;
  readonly factores: readonly FactorEsperado[];
  /** Product of the seven factors, to five decimals. */
  readonly producto: string;
  readonly pisoAplicado: boolean;
  /** The product, or 0.50000 when the floor applies. */
  readonly factorAplicable: string;
  readonly valorUnitarioSuelo: string;
  readonly superficieM2: string;
  readonly valorUnitarioAplicable: string;
  readonly valorTerreno: string;
  /** The six positions of the table in its order, with the other six factors of the parcel. */
  readonly vistaPrevia: readonly VistaPreviaPosicion[];
  /** The choices the page offers for each of the three results. */
  readonly opciones: OpcionesDelSuelo;
  readonly citas: CitasDelSuelo;
}

/**
 * How a choice of a result is reached: by the rule, or by a named mistake, the code `evaluarSuelo`
 * gives that figure.
 */
export type ComoSeObtiene = 'regla' | CodigoErrorSuelo;

/** One choice of a result: a figure with the decimals of its step, and how it is reached. */
export interface OpcionResultado {
  readonly valor: string;
  readonly como: ComoSeObtiene;
}

/**
 * The choices of the three results (session 14): the figure of the rule and the figures of the named
 * mistakes that apply to the parcel, each built from the correct previous figures and in ascending
 * order, so the place of a choice says nothing. A mistake that gives the figure of the rule or of
 * another choice is left out: a parcel whose factors are all 1.00000 has one choice per result.
 */
export interface OpcionesDelSuelo {
  readonly factorAplicable: readonly OpcionResultado[];
  readonly valorUnitario: readonly OpcionResultado[];
  readonly valorTerreno: readonly OpcionResultado[];
}

const DECIMALES_FACTOR = 5;
const DECIMALES_PESOS = 2;
const DECIMALES_MEDIDA = 2;

const manual = (referencia: string): Cita => ({ fuente: 'Manual', referencia });
const NUMERAL: Readonly<Record<FactorDelTerreno, number>> = {
  frente: 1,
  fondo: 2,
  irregularidad: 3,
  area: 4,
  topografia: 5,
  posicion: 6,
  restriccion: 7,
};
const citaDe = (factor: FactorDelTerreno): Cita => manual(`IV.4.1.1 núm. ${NUMERAL[factor]}`);
const POSICION_INTERIOR = manual('IV.4.1.1 núm. 6, párrafo final');
const ENCABEZADO = manual('IV.4.1.1, encabezado');
/** Manual IV.4.1, paso CUARTO, núm. n: 1 factors to five decimals, 2 product, 3 floor, 4 unit value, 5 VCT. */
const cuarto = (numeral: number): Cita => manual(`IV.4.1, paso CUARTO, núm. ${numeral}`);
/**
 * The two criterios of section 5 (docs/reglas-valuacion.md §5), each with its own public key: a
 * figure exactly on a 5 is rounded half away from zero (the norm says «redondeado», which settles
 * rounding against cutting but not the tie), and the VCT, which the Manual gives no decimals, is
 * rounded to two.
 */
const CRITERIO_DESEMPATE: Cita = { fuente: 'criterio', referencia: 'seccion-5-desempate' };
const CRITERIO_DECIMALES_VCT: Cita = { fuente: 'criterio', referencia: 'seccion-5-decimales' };
const CITAS_DEL_SUELO: CitasDelSuelo = {
  producto: [cuarto(2)],
  piso: [cuarto(3)],
  unitario: [cuarto(4)],
  terreno: [cuarto(5), CRITERIO_DECIMALES_VCT],
  posiciones: [citaDe('posicion')],
};
/** The floor of FR is the value with no usable area left (IV.4.1.1 núm. 7, procedimiento núm. 4). */
const MINIMO_RESTRICCION = manual('IV.4.1.1 núm. 7, procedimiento núm. 4');

const cinco = (valor: Decimal): string => toFixed(valor, DECIMALES_FACTOR);
const dos = (valor: Numeric): string => toFixed(numeric(valor), DECIMALES_MEDIDA);

/** The reason a factor is fixed by rule, or null when the student computes it. */
function razonDado(factor: FactorDelTerreno, predio: Predio): RazonDado | null {
  if (predio.posicion === 'interior') return factor === 'posicion' ? null : 'interior';
  const medidas = medidasEsperadas(predio).esperadas;
  switch (factor) {
    case 'frente':
      return medidas.frente === 'sin-demerito' ? 'frente-alcanza-el-minimo' : null;
    case 'fondo':
      if (medidas.fondo === 'con-demerito') return null;
      return medidas.fondoAl50 ? 'mitad-del-fondo-no-excede' : 'fondo-no-excede';
    case 'irregularidad':
      return (predio.forma ?? 'regular') === 'regular' ? 'forma-regular' : null;
    case 'area':
      return medidas.superficie === 'sin-demerito' ? 'superficie-no-excede' : null;
    case 'topografia':
      return compare(round(numeric(predio.alturaM ?? 0), DECIMALES_MEDIDA), decimal('0')) > 0 ? null : 'a-nivel';
    case 'posicion':
      // Never given, in any position (design of step 3, section 2.1): the student chooses it.
      return null;
    case 'restriccion':
      return predio.areaAprovechableM2 === undefined ? 'sin-dictamen-de-restriccion' : null;
  }
}

/** The inputs of the formula of a factor the student computes, and its value before rounding. */
function formulaDe(factor: FactorDelTerreno, predio: Predio): { entradas: Record<string, string> | null; sinRedondeo: Decimal | null } {
  const SP = predio.superficieM2;
  // The rule of each factor makes these present whenever the factor is not given (see razonDado).
  const AI = predio.areaInscritaM2 as Numeric;
  const H = predio.alturaM as Numeric;
  const AA = predio.areaAprovechableM2 as Numeric;
  switch (factor) {
    case 'frente':
      return { entradas: { Fe: dos(predio.frenteM) }, sinRedondeo: formulaFrente(predio.frenteM) };
    case 'fondo':
      return {
        entradas: { FoB: dos(predio.loteBase.fondoBaseM), Fo: toFixed(fondoParaFactor(predio.fondoM, predio.posicion), DECIMALES_MEDIDA) },
        sinRedondeo: formulaFondo({ fondoM: predio.fondoM, fondoBaseM: predio.loteBase.fondoBaseM, posicion: predio.posicion }),
      };
    case 'irregularidad':
      return { entradas: { AI: dos(AI), SP: dos(SP) }, sinRedondeo: formulaIrregularidad({ superficieM2: SP, areaInscritaM2: AI }) };
    case 'area':
      return {
        entradas: { AB: dos(predio.loteBase.areaBaseM2), SP: dos(SP) },
        sinRedondeo: formulaArea({ superficieM2: SP, areaBaseM2: predio.loteBase.areaBaseM2 }),
      };
    case 'topografia':
      return { entradas: { H: dos(H), Fo: dos(predio.fondoM) }, sinRedondeo: formulaTopografia({ fondoM: predio.fondoM, alturaM: H }) };
    case 'posicion':
      // Chosen from the table, not computed: there is no formula to fill.
      return { entradas: null, sinRedondeo: null };
    case 'restriccion':
      return { entradas: { AA: dos(AA), SP: dos(SP) }, sinRedondeo: formulaRestriccion({ superficieM2: SP, areaAprovechableM2: AA }) };
  }
}

/** True when `exacto` sits exactly halfway between two figures of `decimales` decimals. */
function esEmpate(exacto: Decimal, decimales: number): boolean {
  return igual(sub(exacto, truncate(exacto, decimales)), decimal(`0.${'0'.repeat(decimales)}5`));
}

/** A figure to five decimals, and its truncation when that differs. */
function redondeadoYCortado(exacto: Decimal): readonly string[] {
  const redondeado = cinco(round(exacto, DECIMALES_FACTOR));
  const cortado = cinco(truncate(exacto, DECIMALES_FACTOR));
  return redondeado === cortado ? [redondeado] : [redondeado, cortado];
}

/** The known wrong readings of the rule of a factor the student computes. */
function confusionesDe(factor: FactorDelTerreno, predio: Predio): Confusion[] {
  switch (factor) {
    case 'fondo':
      return [otroFondo(predio)];
    case 'area':
      // SP / AB instead of AB / SP: above 1, where the right quotient of a larger plot is always below.
      return [
        {
          codigo: 'area-cociente-invertido',
          valores: redondeadoYCortado(formulaArea({ superficieM2: predio.loteBase.areaBaseM2, areaBaseM2: predio.superficieM2 })),
        },
      ];
    case 'topografia':
      // The 50 % of the depth belongs to FFo only (num. 2); FT takes the measured depth (num. 5).
      if (!usaMitadDelFondo(predio.posicion)) return [];
      return [
        {
          codigo: 'topografia-con-mitad-del-fondo',
          valores: [cinco(factorTopografia({ fondoM: fondoParaFactor(predio.fondoM, predio.posicion), alturaM: predio.alturaM as Numeric }))],
        },
      ];
    default:
      return [];
  }
}

/** FFo with the other reading of the position: the whole depth where half applies, and the reverse. */
function otroFondo(predio: Predio): Confusion {
  const alCincuenta = usaMitadDelFondo(predio.posicion);
  // factorFondo reads the reduction from the position: a manzanero halves the depth, an intermedio
  // does not. Asking with the other one gives the factor of the other reading, with the same formula.
  // Stryker disable next-line StringLiteral: equivalent mutant. Any position that does not halve the
  // depth gives the same factor as 'intermedio'.
  const valor = factorFondo({ fondoM: predio.fondoM, fondoBaseM: predio.loteBase.fondoBaseM, posicion: alCincuenta ? 'intermedio' : 'manzanero' });
  return { codigo: alCincuenta ? 'fondo-completo-en-posicion' : 'mitad-del-fondo-sin-posicion', valores: [cinco(valor)] };
}

function factorEsperado(factor: FactorDelTerreno, valor: Decimal, predio: Predio): FactorEsperado {
  const razon = razonDado(factor, predio);
  const base = { factor, simbolo: SIMBOLO[factor], valor: cinco(valor), cita: citaDe(factor) };
  if (razon !== null) {
    const cita = razon === 'interior' ? POSICION_INTERIOR : citaDe(factor);
    return { ...base, dado: { razon, cita }, entradas: null, minimo: null, truncado: null, empate: false, confusiones: [] };
  }
  const { entradas, sinRedondeo } = formulaDe(factor, predio);
  const minimo = MINIMO_DEL_FACTOR[factor];
  const cortado = sinRedondeo === null ? null : truncate(sinRedondeo, DECIMALES_FACTOR);
  return {
    ...base,
    dado: null,
    entradas,
    minimo: minimo === null ? null : cinco(minimo),
    truncado: cortado === null || compare(cortado, round(sinRedondeo as Decimal, DECIMALES_FACTOR)) === 0 ? null : cinco(cortado),
    empate: sinRedondeo !== null && esEmpate(sinRedondeo, DECIMALES_FACTOR),
    confusiones: confusionesDe(factor, predio),
  };
}

/**
 * The engine's answer to step 3: every figure comes from `valorTerreno` (terreno.ts).
 *
 * @throws {RangeError} As `valorTerreno` does, for a unit value or a measurement that is not positive.
 */
export function sueloEsperado(predio: Predio, valorUnitarioSuelo: Numeric): SueloEsperado {
  const valor = valorTerreno(predio, valorUnitarioSuelo);
  const f = valor.factores;
  return {
    posicion: predio.posicion,
    factores: FACTORES_SUELO.map((factor) => factorEsperado(factor, f[factor], predio)),
    producto: cinco(f.producto),
    pisoAplicado: f.pisoAplicado,
    factorAplicable: cinco(f.aplicable),
    valorUnitarioSuelo: dos(valorUnitarioSuelo),
    superficieM2: dos(predio.superficieM2),
    valorUnitarioAplicable: toFixed(valor.valorUnitarioAplicable, DECIMALES_PESOS),
    valorTerreno: toFixed(valor.valorCatastralTerreno, DECIMALES_PESOS),
    vistaPrevia: POSICIONES_DE_LA_TABLA.map((posicion) => vistaPrevia(posicion, f, predio, valorUnitarioSuelo)),
    opciones: opcionesDelSuelo(
      FACTORES_SUELO.map((factor) => round(f[factor], DECIMALES_FACTOR)),
      numeric(valorUnitarioSuelo),
      numeric(predio.superficieM2),
    ),
    citas: CITAS_DEL_SUELO,
  };
}

/**
 * The choices of a result: the figure of the rule, and each candidate the reference names as a
 * mistake, classified by that same reference, so a choice and the evaluator never disagree. A
 * candidate already taken, by figure or by mistake, is left out.
 */
function opcionesDe(regla: Decimal, candidatos: readonly Decimal[], decimales: number, referente: (valor: Decimal) => Referente): OpcionResultado[] {
  const opciones: OpcionResultado[] = [{ valor: toFixed(regla, decimales), como: 'regla' }];
  for (const candidato of candidatos) {
    const valor = toFixed(candidato, decimales);
    // One choice per mistake: the first candidate that names it, in the order given.
    const hallazgo = referente(candidato).hallazgo;
    // Stryker disable next-line ConditionalExpression: equivalent mutant. A candidate with no mistake
    // is the figure of the rule, the first choice, so the figure test skips it first.
    if (hallazgo === null || opciones.some((o) => o.valor === valor || o.como === hallazgo.codigo)) continue;
    opciones.push({ valor, como: hallazgo.codigo });
  }
  return opciones.sort((a, b) => compare(decimal(a.valor), decimal(b.valor)));
}

/**
 * The three lists of choices, from the factors of the parcel to five decimals (CUARTO núm. 1). The
 * candidates are the figures of the named mistakes of each result: the product cut or under the
 * floor; the VUS alone, times the product under the floor, or cut; the SP times the VUS, times the
 * unrounded unit value, or cut.
 */
function opcionesDelSuelo(factores: readonly Decimal[], vus: Decimal, superficie: Decimal): OpcionesDelSuelo {
  const exacto = product(factores);
  const producto = round(exacto, DECIMALES_FACTOR);
  // Stryker disable next-line EqualityOperator: equivalent mutant. A product of exactly 0.50000 is
  // its own floor, and its candidate is then the figure of the rule.
  const bajoElPiso = compare(producto, PISO_FACTOR_TERRENO) < 0;
  const aplicable = bajoElPiso ? PISO_FACTOR_TERRENO : producto;
  const unitario = round(mul(vus, aplicable), DECIMALES_PESOS);
  return {
    factorAplicable: opcionesDe(aplicable, [producto, truncate(exacto, DECIMALES_FACTOR)], DECIMALES_FACTOR, (v) => referenciaDelProducto(factores, v)),
    valorUnitario: opcionesDe(
      unitario,
      [vus, round(mul(vus, producto), DECIMALES_PESOS), truncate(mul(vus, aplicable), DECIMALES_PESOS)],
      DECIMALES_PESOS,
      (v) => referenciaDelUnitario(vus, aplicable, bajoElPiso ? producto : null, v),
    ),
    valorTerreno: opcionesDe(
      round(mul(unitario, superficie), DECIMALES_PESOS),
      [
        round(mul(vus, superficie), DECIMALES_PESOS),
        round(mul(mul(vus, aplicable), superficie), DECIMALES_PESOS),
        truncate(mul(unitario, superficie), DECIMALES_PESOS),
      ],
      DECIMALES_PESOS,
      (v) => referenciaDelTerreno(superficie, vus, unitario, aplicable, v),
    ),
  };
}

/**
 * (valor / base - 1) x 100, rounded to a whole percent half away from zero and written with its sign:
 * «+10», «0», «-50». Both figures are VCTs as the preview shows them, in pesos to two decimals.
 *
 * Criterio didáctico, not a cadastral rule: the Manual computes no such percent. It exists so the
 * preview of FP can show the effect of each position without showing the figures that would reveal
 * the answer (design of step 3, section 2.1). Whole percents and the tie half away from zero follow
 * the engine's rounding criterio (docs/reglas-valuacion.md §5) only as a display convention.
 *
 * Null when the base is 0.00 (a symbolic VUS on a tiny lot): a change against nothing has no meaning.
 */
export function cambioPorcentual(valor: Numeric, base: Numeric): string | null {
  const b = numeric(base);
  if (compare(b, ZERO) === 0) return null;
  const texto = toFixed(mul(sub(div(numeric(valor), b), ONE), CIEN), 0);
  return compare(decimal(texto), ZERO) > 0 ? `+${texto}` : texto;
}

const CIEN = decimal('100');

const TODOS_EN_UNO: SieteFactores = {
  frente: ONE,
  fondo: ONE,
  irregularidad: ONE,
  area: ONE,
  topografia: ONE,
  posicion: ONE,
  restriccion: ONE,
};

/**
 * One row of the preview: the sequence of `valorConFactores` with the FP of a position of the table,
 * and its change against the row of «intermedio». An interior parcel has no figures for a position
 * with frontage, «intermedio» included, so none of its rows has a base to compare with: every
 * `cambioPorcentual` of an interior parcel is null, its own interior row too.
 */
function vistaPrevia(posicion: PosicionEnManzana, delPredio: SieteFactores, predio: Predio, vus: Numeric): VistaPreviaPosicion {
  const base = { posicion, factorPosicion: cinco(factorPosicion(posicion)) };
  if (predio.posicion === 'interior' && posicion !== 'interior') {
    return { ...base, otrosFactores: 'no-calculables', cifras: null, cambioPorcentual: null };
  }
  const cifras = cifrasCon(posicion, delPredio, predio, vus);
  return {
    ...base,
    otrosFactores: posicion === 'interior' ? 'excluidos-por-interior' : 'del-predio',
    cifras,
    cambioPorcentual:
      predio.posicion === 'interior' ? null : cambioPorcentual(cifras.valorTerreno, cifrasCon('intermedio', delPredio, predio, vus).valorTerreno),
  };
}

/** The figures of the sequence with the FP of a position; interior takes the other six as 1.00000. */
function cifrasCon(posicion: PosicionEnManzana, delPredio: SieteFactores, predio: Predio, vus: Numeric): CifrasConPosicion {
  const otros = posicion === 'interior' ? TODOS_EN_UNO : delPredio;
  const v = valorConFactores({ ...otros, posicion: factorPosicion(posicion) }, vus, predio.superficieM2);
  return {
    producto: cinco(v.factores.producto),
    pisoAplicado: v.factores.pisoAplicado,
    factorAplicable: cinco(v.factores.aplicable),
    valorUnitarioAplicable: toFixed(v.valorUnitarioAplicable, DECIMALES_PESOS),
    valorTerreno: toFixed(v.valorCatastralTerreno, DECIMALES_PESOS),
  };
}

// --- Reading what the student types -------------------------------------------------------------

export type CodigoAvisoEntrada = 'vacio' | 'no-es-numero' | 'demasiados-decimales';
export type LecturaCifra = { readonly ok: true; readonly valor: Decimal } | { readonly ok: false; readonly codigo: CodigoAvisoEntrada };

const SIMPLE = /^(\d+)(?:[.,](\d+))?$/;
const MILES_CON_COMA = /^(\d{1,3}(?:,\d{3})+)(?:\.(\d+))?$/;
const MILES_CON_PUNTO = /^(\d{1,3}(?:\.\d{3})+)(?:,(\d+))?$/;

/**
 * A figure the student typed: a point or a comma as the decimal mark, and fewer decimals than asked
 * when the value is exact («1.1» is 1.10000). An amount in pesos may also carry a `$` and thousands
 * separators: a comma before exactly three digits is read as thousands, as in es-MX («1,775» is
 * 1775); with both marks, the last one is the decimal mark.
 */
export function leerCifra(texto: string, decimales: number, opciones: { readonly moneda?: boolean } = {}): LecturaCifra {
  let t = texto.trim();
  if (t === '') return { ok: false, codigo: 'vacio' };
  if (opciones.moneda === true) t = t.replace(/^\$\s*/, '');
  const partes = partesDe(t, opciones.moneda === true);
  if (partes === null) return { ok: false, codigo: 'no-es-numero' };
  const [entero, fraccion] = partes;
  if (fraccion.length > decimales) return { ok: false, codigo: 'demasiados-decimales' };
  return { ok: true, valor: decimal(fraccion === '' ? entero : `${entero}.${fraccion}`) };
}

function partesDe(t: string, moneda: boolean): [string, string] | null {
  if (moneda) {
    const coma = MILES_CON_COMA.exec(t);
    if (coma !== null) return [(coma[1] as string).replaceAll(',', ''), coma[2] ?? ''];
    const punto = MILES_CON_PUNTO.exec(t);
    // A single «1.775» is a decimal point: thousands with a point need two groups or a decimal comma.
    if (punto !== null && (punto[2] !== undefined || (punto[1] as string).split('.').length > 2)) {
      return [(punto[1] as string).replaceAll('.', ''), punto[2] ?? ''];
    }
  }
  const simple = SIMPLE.exec(t);
  return simple === null ? null : [simple[1] as string, simple[2] ?? ''];
}

// --- Evaluating the student's answer ------------------------------------------------------------

/**
 * What the student answers. A given factor needs no answer, and any that arrives is ignored. FP is
 * not typed: it is the position chosen from the table, null while none is chosen.
 */
export interface RespuestaSuelo {
  readonly factores: Readonly<Partial<Record<Exclude<FactorDelTerreno, 'posicion'>, string>>>;
  readonly posicion: PosicionEnManzana | null;
  readonly factorAplicable: string;
  readonly valorUnitario: string;
  readonly valorTerreno: string;
}

export type CodigoErrorSuelo =
  | 'factor-fuera-de-formula'
  | 'factor-sin-redondeo'
  | CodigoConfusion
  | 'factor-bajo-su-minimo'
  | 'posicion-de-tabla'
  | 'producto-incorrecto'
  | 'producto-sin-redondeo'
  | 'falta-el-piso'
  | 'piso-indebido'
  | 'unitario-sin-factor'
  | 'unitario-sin-piso'
  | 'unitario-incorrecto'
  | 'unitario-sin-redondeo'
  | 'terreno-con-vus'
  | 'terreno-con-unitario-sin-redondear'
  | 'terreno-incorrecto'
  | 'terreno-sin-redondeo';

/**
 * The reference a mistake was found on: the correct previous figures, the student's own, or both
 * (wrong against each). A factor is always checked against the correct value.
 */
export type Referencia = 'valores-correctos' | 'tus-valores' | 'ambos';

export interface ErrorSuelo {
  readonly campo: CampoSuelo;
  readonly codigo: CodigoErrorSuelo;
  readonly citas: readonly Cita[];
  readonly contra: Referencia;
}

export interface AvisoEntrada {
  readonly campo: CampoSuelo;
  readonly codigo: CodigoAvisoEntrada;
}

/** Empty lists mean the step is right. Each list is in the order of the fields. */
export interface EvaluacionSuelo {
  /** Fields that could not be read; they are not evaluated. */
  readonly avisos: readonly AvisoEntrada[];
  readonly errores: readonly ErrorSuelo[];
  /** Results that are right with the student's own previous figures, though not with the correct ones. */
  readonly conTusValores: readonly CampoSuelo[];
}

/** A mistake found against a reference, with the rules it broke. */
interface Hallazgo {
  readonly codigo: CodigoErrorSuelo;
  readonly citas: readonly Cita[];
}

/** What a result is checked against: the figure it should be, and the mistake the student's one makes. */
interface Referente {
  readonly esperado: Decimal;
  readonly hallazgo: Hallazgo | null;
}

const igual = (a: Decimal, b: Decimal): boolean => compare(a, b) === 0;
const conEmpate = (citas: readonly Cita[], exacto: Decimal, decimales: number): readonly Cita[] =>
  esEmpate(exacto, decimales) ? [...citas, CRITERIO_DESEMPATE] : citas;
/** Equal to `exacto` rounded or cut to `decimales`. */
const redondeadoOCortado = (valor: Decimal, exacto: Decimal, decimales: number): boolean =>
  igual(valor, round(exacto, decimales)) || igual(valor, truncate(exacto, decimales));

const CITAS_CONFUSION: Readonly<Record<CodigoConfusion, (f: FactorEsperado) => readonly Cita[]>> = {
  'fondo-completo-en-posicion': (f) => [f.cita],
  'mitad-del-fondo-sin-posicion': (f) => [f.cita],
  'area-cociente-invertido': (f) => [f.cita],
  'topografia-con-mitad-del-fondo': (f) => [f.cita, citaDe('fondo')],
};

/** The rule a wrong factor broke. Only a factor the student computes is evaluated. */
function hallazgoDelFactor(f: FactorEsperado, v: Decimal): Hallazgo | null {
  if (igual(v, decimal(f.valor))) return null;
  // Stryker disable next-line ConditionalExpression: equivalent mutant. Only FP has no minimum, and FP
  // is chosen, never evaluated here.
  if (f.minimo !== null && compare(v, decimal(f.minimo)) < 0) {
    return { codigo: 'factor-bajo-su-minimo', citas: [f.factor === 'restriccion' ? MINIMO_RESTRICCION : f.cita] };
  }
  const confusion = f.confusiones.find((c) => c.valores.some((x) => igual(v, decimal(x))));
  if (confusion !== undefined) return { codigo: confusion.codigo, citas: CITAS_CONFUSION[confusion.codigo](f) };
  if (f.truncado !== null && igual(v, decimal(f.truncado))) {
    return { codigo: 'factor-sin-redondeo', citas: [cuarto(1), ENCABEZADO, ...(f.empate ? [CRITERIO_DESEMPATE] : [])] };
  }
  return { codigo: 'factor-fuera-de-formula', citas: [f.cita] };
}

/** A result checked against the reference of the correct figures and, if it differs, the student's own. */
function evaluarResultado(
  campo: CampoSuelo,
  valor: Decimal,
  correcta: Referente,
  propia: Referente | null,
  general: Hallazgo,
): { readonly error: ErrorSuelo | null; readonly conTusValores: boolean } {
  const error = (h: Hallazgo, contra: Referencia) => ({ error: { campo, codigo: h.codigo, citas: h.citas, contra }, conTusValores: false });
  if (igual(valor, correcta.esperado)) return { error: null, conTusValores: false };
  if (propia !== null && igual(valor, propia.esperado)) return { error: null, conTusValores: true };
  if (correcta.hallazgo !== null) return error(correcta.hallazgo, 'valores-correctos');
  if (propia !== null && propia.hallazgo !== null) return error(propia.hallazgo, 'tus-valores');
  return error(general, propia === null ? 'valores-correctos' : 'ambos');
}

/** The applicable factor of a set of factors (CUARTO núms. 2 and 3), and the mistake a figure makes against it. */
function referenciaDelProducto(factores: readonly Decimal[], valor: Decimal): Referente {
  const exacto = product(factores);
  const producto = round(exacto, DECIMALES_FACTOR);
  const bajoElPiso = compare(producto, PISO_FACTOR_TERRENO) < 0;
  const cortado = truncate(exacto, DECIMALES_FACTOR);
  let hallazgo: Hallazgo | null = null;
  if (bajoElPiso && (igual(valor, producto) || igual(valor, cortado))) hallazgo = { codigo: 'falta-el-piso', citas: [cuarto(3)] };
  else if (!bajoElPiso && igual(valor, PISO_FACTOR_TERRENO)) hallazgo = { codigo: 'piso-indebido', citas: [cuarto(3)] };
  else if (igual(valor, cortado)) hallazgo = { codigo: 'producto-sin-redondeo', citas: conEmpate([cuarto(2)], exacto, DECIMALES_FACTOR) };
  return { esperado: bajoElPiso ? PISO_FACTOR_TERRENO : producto, hallazgo };
}

/**
 * The applicable unit value with an applicable factor (CUARTO núm. 4), and the mistake a figure makes
 * against it. `productoBajoElPiso` is the product the floor replaced, if it did.
 */
function referenciaDelUnitario(vus: Decimal, aplicable: Decimal, productoBajoElPiso: Decimal | null, valor: Decimal): Referente {
  const exacto = mul(vus, aplicable);
  let hallazgo: Hallazgo | null = null;
  if (igual(valor, vus)) hallazgo = { codigo: 'unitario-sin-factor', citas: [cuarto(4)] };
  else if (productoBajoElPiso !== null && redondeadoOCortado(valor, mul(vus, productoBajoElPiso), DECIMALES_PESOS)) {
    hallazgo = { codigo: 'unitario-sin-piso', citas: [cuarto(3)] };
  } else if (igual(valor, truncate(exacto, DECIMALES_PESOS))) {
    hallazgo = { codigo: 'unitario-sin-redondeo', citas: conEmpate([cuarto(4)], exacto, DECIMALES_PESOS) };
  }
  return { esperado: round(exacto, DECIMALES_PESOS), hallazgo };
}

/**
 * The VCT with an applicable unit value (CUARTO núm. 5), and the mistake a figure makes against it.
 * `aplicable` is the applicable factor behind that unit value, when it is known.
 */
function referenciaDelTerreno(superficie: Decimal, vus: Decimal, unitario: Decimal, aplicable: Decimal | null, valor: Decimal): Referente {
  const exacto = mul(unitario, superficie);
  let hallazgo: Hallazgo | null = null;
  if (!igual(unitario, vus) && redondeadoOCortado(valor, mul(vus, superficie), DECIMALES_PESOS)) {
    hallazgo = { codigo: 'terreno-con-vus', citas: [cuarto(5)] };
  } else if (aplicable !== null && redondeadoOCortado(valor, mul(mul(vus, aplicable), superficie), DECIMALES_PESOS)) {
    hallazgo = { codigo: 'terreno-con-unitario-sin-redondear', citas: [cuarto(4), cuarto(5)] };
  } else if (igual(valor, truncate(exacto, DECIMALES_PESOS))) {
    // The Manual gives the VCT no decimals: rounding it to two is a criterio (section 5).
    hallazgo = { codigo: 'terreno-sin-redondeo', citas: [CRITERIO_DECIMALES_VCT] };
  }
  return { esperado: round(exacto, DECIMALES_PESOS), hallazgo };
}

/** Compares the student's step 3 with the engine's answer. */
export function evaluarSuelo(respuesta: RespuestaSuelo, esperado: SueloEsperado): EvaluacionSuelo {
  const avisos: AvisoEntrada[] = [];
  const errores: ErrorSuelo[] = [];
  const conTusValores: CampoSuelo[] = [];
  const leer = (campo: CampoSuelo, texto: string | undefined, decimales: number, moneda: boolean): Decimal | null => {
    const lectura = leerCifra(texto ?? '', decimales, { moneda });
    if (lectura.ok) return lectura.valor;
    avisos.push({ campo, codigo: lectura.codigo });
    return null;
  };
  const anotar = (r: ReturnType<typeof evaluarResultado>, campo: CampoSuelo) => {
    if (r.error !== null) errores.push(r.error);
    if (r.conTusValores) conTusValores.push(campo);
  };

  // The factors: the given ones are the engine's; the others are what the student wrote.
  const correctos = esperado.factores.map((f) => decimal(f.valor));
  let propios: Decimal[] | null = [];
  let propiosDistintos = false;
  for (const f of esperado.factores) {
    if (f.dado !== null) {
      propios?.push(decimal(f.valor));
      continue;
    }
    if (f.factor === 'posicion') {
      const elegida = respuesta.posicion;
      if (elegida === null) {
        avisos.push({ campo: 'posicion', codigo: 'vacio' });
        propios = null;
        continue;
      }
      propios?.push(factorPosicion(elegida));
      if (elegida !== esperado.posicion) {
        propiosDistintos = true;
        errores.push({ campo: 'posicion', codigo: 'posicion-de-tabla', citas: [f.cita], contra: 'valores-correctos' });
      }
      continue;
    }
    const v = leer(f.factor, respuesta.factores[f.factor], DECIMALES_FACTOR, false);
    if (v === null) {
      propios = null;
      continue;
    }
    propios?.push(v);
    const hallazgo = hallazgoDelFactor(f, v);
    if (hallazgo !== null) {
      propiosDistintos = true;
      errores.push({ campo: f.factor, ...hallazgo, contra: 'valores-correctos' });
    }
  }

  const aplicable = leer('factorAplicable', respuesta.factorAplicable, DECIMALES_FACTOR, false);
  if (aplicable !== null) {
    // Interior excludes the other six factors (num. 6, final paragraph), whatever the student wrote,
    // so a factor that cannot be read does not matter then.
    const conjunto = respuesta.posicion === 'interior' ? [factorPosicion('interior')] : propios;
    const propia = conjunto !== null && propiosDistintos ? referenciaDelProducto(conjunto, aplicable) : null;
    const general: Hallazgo = { codigo: 'producto-incorrecto', citas: [cuarto(2)] };
    anotar(evaluarResultado('factorAplicable', aplicable, referenciaDelProducto(correctos, aplicable), propia, general), 'factorAplicable');
  }

  const vus = decimal(esperado.valorUnitarioSuelo);
  const aplicableCorrecto = decimal(esperado.factorAplicable);
  const unitario = leer('valorUnitario', respuesta.valorUnitario, DECIMALES_PESOS, true);
  if (unitario !== null) {
    const propia = aplicable !== null && !igual(aplicable, aplicableCorrecto) ? referenciaDelUnitario(vus, aplicable, null, unitario) : null;
    const bajoElPiso = esperado.pisoAplicado ? decimal(esperado.producto) : null;
    const correcta = referenciaDelUnitario(vus, aplicableCorrecto, bajoElPiso, unitario);
    anotar(evaluarResultado('valorUnitario', unitario, correcta, propia, { codigo: 'unitario-incorrecto', citas: [cuarto(4)] }), 'valorUnitario');
  }

  const superficie = decimal(esperado.superficieM2);
  const unitarioCorrecto = decimal(esperado.valorUnitarioAplicable);
  const terreno = leer('valorTerreno', respuesta.valorTerreno, DECIMALES_PESOS, true);
  if (terreno !== null) {
    const propia =
      unitario !== null && !igual(unitario, unitarioCorrecto) ? referenciaDelTerreno(superficie, vus, unitario, aplicable, terreno) : null;
    const correcta = referenciaDelTerreno(superficie, vus, unitarioCorrecto, aplicableCorrecto, terreno);
    anotar(evaluarResultado('valorTerreno', terreno, correcta, propia, { codigo: 'terreno-incorrecto', citas: [cuarto(5)] }), 'valorTerreno');
  }

  return { avisos, errores, conTusValores };
}
