/**
 * Wording of step 3 of the parcel simulator («suelo»), in es-MX.
 *
 * Content, not logic: the engine (packages/motor-valuacion/src/ejercicio-suelo.ts) decides what is
 * right, which rule a wrong figure broke and every citation. Owners: ines-instruccional (pedagogy) and
 * tere-textos (wording). Draft of session 13 (S13-05), from Inés's draft, pending the review of both.
 */

import type {
  ComoSeObtiene,
  CodigoAvisoEntrada,
  CodigoErrorSuelo,
  RazonDado,
} from '../../../../../packages/motor-valuacion/src/ejercicio-suelo.ts';
import type { FactorDelTerreno } from '../../../../../packages/motor-valuacion/src/terreno.ts';
import type { TextoDeError } from './ubicar.ts';

export const PASO_SUELO = {
  titulo: 'Calcular el valor del terreno',
  instruccion: 'Escribe los factores que faltan, elige la posición del predio y luego elige cada resultado.',
  /** The fictional parcel and the input format, in one note. */
  nota: 'Predio ficticio, solo para practicar. Escribe los factores con 5 decimales.',
  falta: 'Faltan datos en algunos campos; revisamos los que ya llenaste.',
  leyendaFactores: 'Los siete factores del terreno, en el orden del Manual',
  leyendaResultados: 'Del factor aplicable al valor del terreno',
  /** The summary of the data of a formula, named by the symbol of its factor. */
  verDatos: (simbolo: string): string => `Datos del predio para ${simbolo}`,
  /** The measures of the parcel: no published source, they come from the case. */
  datosDeLaFicha: 'Datos de la ficha de este caso ficticio (paso 2).',
  sinResultado: 'Sustituye los datos y redondea a 5 decimales.',
} as const;

/** The live summary of a check: how many fields to fix and to fill. Empty when there is nothing. */
export function resumenDeRevision(porRevisar: number, porLlenar: number): string {
  const partes = [
    porRevisar === 0 ? null : `${porRevisar} ${porRevisar === 1 ? 'campo' : 'campos'} por revisar`,
    porLlenar === 0 ? null : porRevisar === 0 ? `${porLlenar} ${porLlenar === 1 ? 'campo' : 'campos'} por llenar` : `${porLlenar} por llenar`,
  ].filter((p) => p !== null);
  return partes.length === 0 ? '' : `${partes.join(' y ')}.`;
}

/** The summary of the group of factors that are 1.00000 by rule: «FFe, FFo, FA y FR valen 1.00000…». */
export function resumenDeDados(simbolos: readonly string[]): string {
  const lista = simbolos.length === 1 ? simbolos[0] : `${simbolos.slice(0, -1).join(', ')} y ${simbolos[simbolos.length - 1]}`;
  return `${lista} ${simbolos.length === 1 ? 'vale' : 'valen'} 1.00000 por regla · ver por qué`;
}

/** The name of each factor, after its symbol (FFe · Frente). */
export const NOMBRE_FACTOR: Readonly<Record<FactorDelTerreno, string>> = {
  frente: 'Frente',
  fondo: 'Fondo',
  irregularidad: 'Irregularidad',
  area: 'Área',
  topografia: 'Topografía',
  posicion: 'Posición',
  restriccion: 'Restricción',
};

/** Why a factor is already written: it is 1.00000 by rule. */
export const RAZON_DADO: Readonly<Record<RazonDado, string>> = {
  interior: 'El predio es interior: este factor no se aplica y vale 1.00000.',
  'frente-alcanza-el-minimo': 'El frente llega al mínimo (paso 2): vale 1.00000.',
  'fondo-no-excede': 'El fondo no pasa del fondo base (paso 2): vale 1.00000.',
  'mitad-del-fondo-no-excede': 'La mitad del fondo no pasa del fondo base (paso 2): vale 1.00000.',
  'forma-regular': 'La forma del predio es regular: vale 1.00000.',
  'superficie-no-excede': 'La superficie no pasa del área base (paso 2): vale 1.00000.',
  'a-nivel': 'El predio está a nivel de la calle: vale 1.00000.',
  'sin-dictamen-de-restriccion': 'No hay un dictamen oficial de restricción sobre el predio: vale 1.00000.',
};

/** The three results, in the order of the screen. */
export const RESULTADOS = {
  factorAplicable: {
    etiqueta: 'Factor aplicable',
    formula: 'FFe × FFo × FI × FA × FT × FP × FR, a 5 decimales; si es menor que 0.50000, se usa 0.50000',
  },
  valorUnitario: {
    etiqueta: 'Valor unitario aplicable, en pesos por m²',
    formula: 'VUS × factor aplicable, a 2 decimales',
  },
  valorTerreno: {
    etiqueta: 'Valor del terreno, en pesos',
    formula: 'SP × valor unitario aplicable, a 2 decimales',
  },
} as const;

/**
 * The choices of the three results (session 14). Each one says how its figure is reached and what
 * choosing it does to the value. The engine decides which choices a parcel has and which is right.
 */
export const OPCIONES_RESULTADO = {
  /** Once, above the three results. */
  instruccion: 'Elige en cada resultado la cifra que sigue la regla; al elegirla verás qué efecto tiene. Si tu cálculo no aparece, revisa los factores de arriba.',
  /** After the formula of a result with a single choice. */
  unaSola: 'Con los datos de este predio solo hay un resultado posible.',
  vacio: 'Elige una opción.',
} as const;

type CampoResultado = 'factorAplicable' | 'valorUnitario' | 'valorTerreno';

/** What the parcel says about the rule, for the text of the right choice. */
export interface ContextoOpcion {
  /** The product fell under 0.50000 and the floor replaced it. */
  readonly conPiso: boolean;
  /** Every factor is 1.00000: the unit value is the VUS. */
  readonly sinAjuste: boolean;
}

const EXPLICACION: Readonly<Record<CampoResultado, Readonly<Partial<Record<ComoSeObtiene, string>>>>> = {
  factorAplicable: {
    'producto-sin-redondeo': 'El producto cortado en el quinto decimal, sin redondear. El valor queda un poco abajo.',
    'falta-el-piso': 'El producto tal cual, aunque es menor que 0.50000. El terreno bajaría de la mitad del valor de la tabla.',
  },
  valorUnitario: {
    'unitario-sin-factor': 'El valor de la tabla (VUS) tal cual. Ignora el frente, el fondo, la forma y la posición del predio.',
    'unitario-sin-piso': 'El VUS por el producto menor que 0.50000. El valor por m² baja más de lo que permite el mínimo.',
    'unitario-sin-redondeo': 'El VUS por el factor, cortado en los centavos. Unos centavos menos por cada m².',
  },
  valorTerreno: {
    regla: 'Superficie por el valor unitario aplicable, redondeado a centavos. Es el valor del terreno de este predio.',
    'terreno-con-vus': 'Superficie por el valor de la tabla. El terreno vale como si el predio no tuviera ajustes.',
    'terreno-con-unitario-sin-redondear':
      'Superficie por el VUS y el factor, sin redondear antes el valor por m². Cambian unos pesos; la regla redondea primero.',
    'terreno-sin-redondeo': 'Superficie por el valor unitario, cortado en los centavos. Un centavo menos.',
  },
};

/** How a choice of a result is reached and what choosing it does to the value. */
export function explicacionDeOpcion(campo: CampoResultado, como: ComoSeObtiene, contexto: ContextoOpcion): string {
  if (como === 'regla' && campo === 'factorAplicable') {
    if (contexto.conPiso) return 'El producto es menor que 0.50000, así que se usa el mínimo. El terreno conserva la mitad del valor de la tabla.';
    if (contexto.sinAjuste) return 'Los siete factores valen 1.00000 y su producto también. El valor de la tabla no cambia.';
    return 'El producto de los siete factores, redondeado a 5 decimales. Ajusta el valor de la tabla a las condiciones del predio.';
  }
  if (como === 'regla' && campo === 'valorUnitario') {
    return contexto.sinAjuste
      ? 'El factor aplicable es 1.00000: el valor por m² es el mismo de la tabla.'
      : 'El VUS por el factor aplicable, redondeado a centavos. Es el valor por m² ya ajustado a este predio.';
  }
  const texto = EXPLICACION[campo][como];
  if (texto === undefined) throw new Error(`no text for ${campo} ${como}`);
  return texto;
}

/** The choice of FP and its preview. */
export const POSICION = {
  pregunta: '¿Qué posición tiene el predio en su manzana?',
  /** Said in the legend when the options carry a percent. */
  vistaPrevia: 'Cada opción muestra su factor y cuánto cambia el valor frente a un predio intermedio.',
  /** Said in the legend when they carry none (an interior parcel). */
  soloFactor: 'Cada opción muestra su factor.',
  /** The one criterio label of the preview and of the figures by position. */
  criterio: 'criterio: simplificación didáctica, solo cambia FP',
  criterioReferencia: 'Manual IV.4.1, paso CUARTO, núms. 2 a 5; tabla IV.4.1.1 núm. 6',
  aislamiento:
    'Aquí solo cambia el factor de posición; los otros seis factores son los de este predio. ' +
    'En la realidad, la posición también puede cambiar el fondo que se compara.',
  sinCifrasInterior: 'Un predio interior no tiene frente a la calle: elige la posición para ver su efecto.',
  interiorDistinto: 'En un predio interior no se aplican los otros seis factores, aunque hoy bajen el valor de este predio; por eso el cambio no es exactamente −50\u202f%.',
  igualPorPiso: 'Varias posiciones dan lo mismo porque el factor aplicable ya está en su mínimo de 0.50000.',
  /** Heading of the figures by position, once the step is solved or its answer revealed. */
  cifrasTitulo: 'Cómo cambia el valor con cada posición',
  /** After the name of the parcel's own position. */
  estePredio: '(este predio)',
  columnaPosicion: 'Posición y factor',
  factor: 'Factor de posición',
  producto: 'Factor aplicable',
  unitario: 'Valor unitario aplicable',
  terreno: 'Valor del terreno',
  cambio: 'Cambio frente a intermedio',
  conPiso: 'con el mínimo de 0.50000',
} as const;

export const ERRORES_SUELO: Readonly<Record<CodigoErrorSuelo, TextoDeError>> = {
  'factor-fuera-de-formula': {
    quePaso: 'Este factor no sale de su fórmula con los datos del predio.',
    queHacer: 'Abre la fórmula del factor, sustituye cada dato y redondea a 5 decimales.',
  },
  'factor-sin-redondeo': {
    quePaso: 'El factor está cortado, no redondeado.',
    queHacer: 'La regla pide redondear a 5 decimales: si el sexto decimal es 5 o más, sube el quinto.',
  },
  'fondo-completo-en-posicion': {
    quePaso: 'Usaste el fondo completo, pero en esta posición se usa la mitad.',
    queHacer: 'En predios cabeceros, manzaneros y con frentes no contiguos, el factor de fondo usa la mitad del fondo.',
  },
  'mitad-del-fondo-sin-posicion': {
    quePaso: 'Usaste la mitad del fondo, pero en esta posición se usa completo.',
    queHacer: 'Solo cabeceros, manzaneros y frentes no contiguos usan la mitad; los demás, el fondo completo.',
  },
  'area-cociente-invertido': {
    quePaso: 'Dividiste la superficie entre el área base; la fórmula pide al revés.',
    queHacer: 'El área base va arriba: 0.70 + (área base ÷ superficie) × 0.30.',
  },
  'topografia-con-mitad-del-fondo': {
    quePaso: 'Usaste la mitad del fondo en la topografía.',
    queHacer: 'La mitad del fondo solo se usa en el factor de fondo; la topografía usa el fondo completo.',
  },
  'factor-bajo-su-minimo': {
    quePaso: 'El factor quedó por debajo de lo que su fórmula puede dar.',
    queHacer: 'Revisa la fórmula: cada factor tiene un mínimo y este valor no lo alcanza.',
  },
  'posicion-de-tabla': {
    quePaso: 'Esa no es la posición del predio.',
    queHacer: 'Mira el croquis y la ficha: ¿cuántos frentes tiene y hacia dónde dan?',
  },
  'producto-incorrecto': {
    quePaso: 'El factor aplicable no es el producto de los siete factores.',
    queHacer: 'Multiplica los siete factores, uno por uno, y redondea a 5 decimales.',
  },
  'producto-sin-redondeo': {
    quePaso: 'El producto está cortado, no redondeado.',
    queHacer: 'Redondea el producto a 5 decimales.',
  },
  'falta-el-piso': {
    quePaso: 'El producto es menor que 0.50000 y el factor aplicable no puede quedar abajo de ese mínimo.',
    queHacer: 'Cuando el producto es menor que 0.50000, el factor aplicable es 0.50000.',
  },
  'piso-indebido': {
    quePaso: 'El producto ya es mayor que 0.50000: aquí no se usa el mínimo.',
    queHacer: 'El mínimo de 0.50000 solo se usa cuando el producto queda por debajo.',
  },
  'unitario-sin-factor': {
    quePaso: 'Escribiste el valor de la tabla, sin aplicarle el factor.',
    queHacer: 'Multiplica el valor por m² de la tabla por el factor aplicable.',
  },
  'unitario-sin-piso': {
    quePaso: 'Multiplicaste por un producto menor que 0.50000.',
    queHacer: 'Usa 0.50000 cuando el producto queda abajo, y luego multiplica.',
  },
  'unitario-incorrecto': {
    quePaso: 'El valor por m² no es el de la tabla por el factor aplicable.',
    queHacer: 'Multiplica otra vez y redondea a 2 decimales.',
  },
  'unitario-sin-redondeo': {
    quePaso: 'El valor por m² está cortado, no redondeado.',
    queHacer: 'Redondea a 2 decimales (centavos).',
  },
  'terreno-con-vus': {
    quePaso: 'Multiplicaste la superficie por el valor de la tabla, no por el valor ya ajustado.',
    queHacer: 'Usa el valor por m² que calculaste con el factor aplicable.',
  },
  'terreno-con-unitario-sin-redondear': {
    quePaso: 'Multiplicaste sin redondear antes el valor por m².',
    queHacer:
      'La regla pide redondear el valor por m² a 2 decimales y después multiplicar por la superficie. ' +
      'Algunos ejemplos impresos del Manual no lo hacen; aquí se sigue el texto de la regla.',
  },
  'terreno-incorrecto': {
    quePaso: 'El valor del terreno no es la superficie por el valor por m².',
    queHacer: 'Multiplica la superficie por el valor por m² que calculaste.',
  },
  'terreno-sin-redondeo': {
    quePaso: 'El valor del terreno está cortado, no redondeado.',
    queHacer: 'Redondea a 2 decimales (centavos).',
  },
};

/** A result that is right with the student's own previous figures (`conTusValores`). */
export const CON_TUS_VALORES = 'Tu cálculo es correcto con tus propias cifras; el error está en un campo de arriba.';

/** Added to an error found against the student's own previous figures (`contra: 'tus-valores'`). */
export const CONTRA_TUS_VALORES = 'Lo revisamos con las cifras que escribiste arriba; una de ellas no es correcta.';

/** Input notices: the figure could not be read. Not a broken rule. */
export function avisoDeEntrada(codigo: CodigoAvisoEntrada, decimales: number, moneda: boolean): string {
  switch (codigo) {
    case 'vacio':
      return 'Falta este dato.';
    case 'no-es-numero':
      return moneda
        ? 'Escribe solo números, con punto decimal y, si quieres, coma para los miles (por ejemplo 1,775.50).'
        : 'Escribe solo números, con punto decimal (por ejemplo 0.85714).';
    case 'demasiados-decimales':
      return `Usa como máximo ${decimales} decimales: redondea el último.`;
  }
}

/** The revealed answer of the whole step. */
export const RESPUESTA_SUELO = {
  porque: 'Estas son las cifras correctas de este predio, en el orden del cálculo.',
  posicion: 'Posición',
  producto: 'Producto de los siete factores',
  piso: 'es menor que 0.50000: se usa 0.50000',
  escribeYComprueba: 'Escribe los factores, elige la posición y los resultados marcados, y comprueba para seguir.',
} as const;

/** The data the results use, carried from steps 1 and 2 (WCAG 3.3.7: not asked twice). */
export const DATOS_ANTERIORES = {
  vus: 'Valor unitario de suelo (VUS, paso 1)',
  superficie: 'Superficie del predio (SP)',
  /** The seal of SP: a measure of the case, with no published source. */
  deLaFicha: 'Dato de la ficha (paso 2)',
} as const;
