/**
 * Wording of step 3 of the parcel simulator («suelo»), in es-MX.
 *
 * Content, not logic: the engine (packages/motor-valuacion/src/ejercicio-suelo.ts) decides what is
 * right, which rule a wrong figure broke and every citation. Owners: ines-instruccional (pedagogy) and
 * tere-textos (wording). Draft of session 13 (S13-05), from Inés's draft, pending the review of both.
 */

import type {
  CodigoAvisoEntrada,
  CodigoErrorSuelo,
  RazonDado,
} from '../../../../../packages/motor-valuacion/src/ejercicio-suelo.ts';
import type { Cita } from '../../../../../packages/motor-valuacion/src/ejercicio-ubicar.ts';
import type { FactorDelTerreno } from '../../../../../packages/motor-valuacion/src/terreno.ts';
import type { TextoDeError } from './ubicar.ts';

export const PASO_SUELO = {
  titulo: 'Calcular el valor del terreno',
  instruccion:
    'Escribe los factores que faltan, elige la posición del predio y calcula el factor aplicable, el valor por m² y el valor del terreno. ' +
    'Los factores que valen 1.00000 por regla ya están escritos, con su razón.',
  formato: 'Usa punto para los decimales y, si quieres, coma para los miles: 1,775.50. Los factores van con 5 decimales; los pesos, con 2.',
  ficticio: 'Las cifras son de un predio ficticio con tablas publicadas: sirven para practicar, no son el valor de ningún inmueble.',
  falta: 'Completa todos los campos antes de comprobar.',
  leyendaFactores: 'Los siete factores del terreno, en el orden del Manual',
  leyendaResultados: 'Del factor al valor del terreno',
  verDatos: 'Ver los datos del caso para esta fórmula',
  sinResultado: 'Sustituye los datos y redondea a 5 decimales.',
} as const;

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
    formula: 'FFe × FFo × FI × FA × FT × FP × FR, a 5 decimales; si queda abajo de 0.50000, se usa 0.50000',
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

/** The choice of FP and its preview. */
export const POSICION = {
  pregunta: '¿Qué posición tiene el predio en su manzana? Cada opción muestra su factor.',
  vistaPrevia: 'Cambio del valor del terreno frente a un predio intermedio:',
  aislamiento: 'Aquí solo cambia el factor de posición. En la realidad, la posición también puede cambiar el fondo que se compara.',
  sinCifrasInterior: 'Un predio interior no tiene frente a la calle: elige la posición para ver su efecto.',
  interiorDistinto: 'Un predio interior vale la mitad del valor de la tabla: no se le aplican los demás factores, ni los que hoy bajan su valor.',
  igualPorPiso: 'Varias posiciones dan lo mismo porque el factor aplicable ya está en su mínimo de 0.50000.',
  /** Heading of the list of figures by position, once the step is solved or its answer revealed. */
  cifrasTitulo: 'Cómo cambia el valor con cada posición',
  cifrasNota: 'Las otras filas conservan los demás factores de este predio.',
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
    queHacer: 'Multiplica los siete factores, uno por uno.',
  },
  'producto-sin-redondeo': {
    quePaso: 'El producto está cortado, no redondeado.',
    queHacer: 'Redondea el producto a 5 decimales.',
  },
  'falta-el-piso': {
    quePaso: 'El producto es menor que 0.50000 y lo dejaste así.',
    queHacer: 'Si el producto baja de 0.50000, se usa 0.50000.',
  },
  'piso-indebido': {
    quePaso: 'Subiste a 0.50000 un producto que ya era mayor.',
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
    queHacer: 'Redondea a centavos.',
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
    queHacer: 'Redondea a centavos (criterio de la Academia).',
  },
};

/** A result that is right with the student's own previous figures (`conTusValores`). */
export const CON_TUS_VALORES = 'Tu cálculo es correcto con tus propias cifras; el error está en un paso anterior.';

/** Added to an error found against the student's own previous figures (`contra: 'tus-valores'`). */
export const CONTRA_TUS_VALORES = 'Lo revisamos con tus propias cifras de los campos anteriores, porque una de ellas no es correcta.';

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
      return `Este dato lleva como máximo ${decimales} decimales.`;
  }
}

/** The revealed answer of the whole step. */
export const RESPUESTA_SUELO = {
  porque: 'Estas son las cifras del motor para este predio, en el orden del cálculo.',
  posicion: 'Posición',
  producto: 'Producto de los siete factores',
  piso: 'quedó abajo de 0.50000: se usa 0.50000',
  escribeYComprueba: 'Escribe las cifras, elige la posición marcada y comprueba para seguir.',
} as const;

/**
 * The seals of the results, as the engine cites them (ejercicio-suelo.ts, `cuarto`): Manual IV.4.1,
 * paso CUARTO, núm. 2 product, 3 floor, 4 unit value, 5 VCT. FP comes from the table of núm. 6.
 */
const cuarto = (numeral: number): Cita => ({ fuente: 'Manual', referencia: `IV.4.1, paso CUARTO, núm. ${numeral}` });
export const CITAS_SUELO = {
  producto: cuarto(2),
  piso: cuarto(3),
  unitario: cuarto(4),
  terreno: cuarto(5),
  posiciones: { fuente: 'Manual', referencia: 'IV.4.1.1 núm. 6' },
  /** How the Manual measures the surface of the parcel (step 2). */
  superficie: { fuente: 'Manual', referencia: 'IV.4.1.1 núm. 4' },
} as const satisfies Readonly<Record<string, Cita>>;

/** The data the results use, carried from steps 1 and 2 (WCAG 3.3.7: not asked twice). */
export const DATOS_ANTERIORES = {
  vus: 'Valor unitario de suelo (VUS, paso 1)',
  superficie: 'Superficie del predio (SP, paso 2)',
} as const;
