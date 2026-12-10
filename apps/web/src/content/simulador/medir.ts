/**
 * Wording of step 2 of the parcel simulator («medir»), in es-MX.
 *
 * Content, not logic: the engine (packages/motor-valuacion/src/ejercicio-medir.ts) decides what is
 * right and which rule a wrong answer broke. Owners: ines-instruccional (pedagogy) and tere-textos
 * (wording). Draft of session 11, pending their review.
 */

import type { CodigoErrorMedida, Comparacion, Medida } from '../../../../../packages/motor-valuacion/src/ejercicio-medir.ts';
import type { Cita } from '../../../../../packages/motor-valuacion/src/ejercicio-ubicar.ts';
import type { RespuestaExplicada, TextoDeError } from './ubicar.ts';

export const PASO_MEDIR = {
  titulo: 'Medir el predio y compararlo',
  instruccion:
    'Compara cada medida del predio con su referencia y di si baja el valor por metro cuadrado. Toma en cuenta la ' +
    'posición del predio en la manzana, que está en la ficha. Cuánto baja se calcula en el paso 3.',
  medidasFicticias: 'Las medidas del predio son ficticias; la cita dice cómo se toma cada una.',
  loteBaseDeBanda: 'El predio está en una banda, y la tabla publica el lote base por área: se usa el del área que contiene la manzana.',
  falta: 'Contesta las tres preguntas antes de comprobar.',
  sinFrente: 'Sin frente a la calle',
} as const;

export interface TextoDeMedida {
  readonly pregunta: string;
  readonly delPredio: string;
  /** Where the Manual says how the measure is taken. */
  readonly citaDelPredio: string;
  readonly referencia: string;
  readonly opciones: Readonly<Record<Comparacion, string>>;
  readonly resultado: Readonly<Record<Comparacion, string>>;
}

const NO_SE_COMPARA = 'No se compara, por la posición del predio.';

export const MEDIDAS_TEXTO: Readonly<Record<Medida, TextoDeMedida>> = {
  frente: {
    pregunta: '¿El frente baja el valor?',
    delPredio: 'Frente del predio',
    citaDelPredio: 'IV.4.1.2 núm. 2',
    referencia: 'Frente mínimo',
    opciones: {
      'sin-demerito': 'No: llega al frente mínimo.',
      'con-demerito': 'Sí: es menor que el frente mínimo.',
      'no-se-compara': NO_SE_COMPARA,
    },
    resultado: {
      'sin-demerito': 'El frente no baja el valor.',
      'con-demerito': 'El frente baja el valor.',
      'no-se-compara': 'El frente no se compara.',
    },
  },
  fondo: {
    pregunta: '¿El fondo baja el valor?',
    delPredio: 'Fondo del predio',
    citaDelPredio: 'IV.4.1.2 núm. 3',
    referencia: 'Fondo base del área',
    opciones: {
      'sin-demerito': 'No: el fondo que se compara no pasa del fondo base.',
      'con-demerito': 'Sí: el fondo que se compara es mayor que el fondo base.',
      'no-se-compara': NO_SE_COMPARA,
    },
    resultado: {
      'sin-demerito': 'El fondo no baja el valor.',
      'con-demerito': 'El fondo baja el valor.',
      'no-se-compara': 'El fondo no se compara.',
    },
  },
  superficie: {
    pregunta: '¿La superficie baja el valor?',
    delPredio: 'Superficie del predio',
    citaDelPredio: 'IV.4.1.1 núm. 4',
    referencia: 'Área base',
    opciones: {
      'sin-demerito': 'No: no pasa del área base.',
      'con-demerito': 'Sí: es mayor que el área base.',
      'no-se-compara': NO_SE_COMPARA,
    },
    resultado: {
      'sin-demerito': 'La superficie no baja el valor.',
      'con-demerito': 'La superficie baja el valor.',
      'no-se-compara': 'La superficie no se compara.',
    },
  },
};

export const ERRORES_MEDIR: Readonly<Record<CodigoErrorMedida, TextoDeError>> = {
  'frente-bajo-el-minimo': {
    quePaso: 'El frente del predio es menor que el frente mínimo.',
    queHacer: 'Un frente menor que el mínimo baja el valor. Compara otra vez las dos medidas.',
  },
  'frente-alcanza-el-minimo': {
    quePaso: 'El frente del predio llega al frente mínimo.',
    queHacer: 'Desde el mínimo en adelante, el frente no baja el valor, aunque sea más angosto que el de otros predios.',
  },
  'fondo-excede': {
    quePaso: 'El fondo del predio es mayor que el fondo base de su área.',
    queHacer: 'Un predio más profundo que el lote base vale menos por metro cuadrado.',
  },
  'fondo-no-excede': {
    quePaso: 'El fondo del predio no pasa del fondo base de su área.',
    queHacer: 'Solo baja el valor el fondo mayor que el fondo base; si es igual o menor, queda como está.',
  },
  'mitad-del-fondo-excede': {
    quePaso: 'En esta posición se compara la mitad del fondo, y aun así es mayor que el fondo base.',
    queHacer: 'Toma la mitad del fondo del predio y compárala con el fondo base.',
  },
  'mitad-del-fondo-no-excede': {
    quePaso: 'En esta posición se compara la mitad del fondo, y esa mitad no pasa del fondo base.',
    queHacer: 'En predios cabeceros, manzaneros y con frentes no contiguos, compara la mitad del fondo, no el fondo completo.',
  },
  'superficie-excede': {
    quePaso: 'La superficie del predio es mayor que el área base.',
    queHacer: 'Un predio más grande que el lote base vale menos por metro cuadrado.',
  },
  'superficie-no-excede': {
    quePaso: 'La superficie del predio no pasa del área base.',
    queHacer: 'Solo baja el valor la superficie mayor que el área base; si es igual o menor, queda como está.',
  },
  'interior-no-se-compara': {
    quePaso: 'El predio es interior: no da a la calle, y esta medida no se compara.',
    queHacer: 'En un predio interior solo cuenta su posición. Marca que no se compara.',
  },
  'si-se-compara': {
    quePaso: 'Esta medida sí se compara: solo los predios interiores quedan fuera.',
    queHacer: 'Revisa la posición en la ficha y compara la medida con su referencia.',
  },
};

const cita = (num: string): Cita => ({ fuente: 'Manual', referencia: `IV.4.1.1 ${num}` });
const INTERIOR: RespuestaExplicada = {
  porque: 'El predio es interior: no da a la calle, y esta medida no se compara.',
  citas: [cita('núm. 6, párrafo final')],
};

/** The measure, said after «Ver la respuesta correcta» for a screen reader: the three buttons differ. */
export const DE_LA_MEDIDA: Readonly<Record<Medida, string>> = { frente: 'del frente', fondo: 'del fondo', superficie: 'de la superficie' };

/**
 * Why the revealed comparison is right, by measure and by the answer the engine expects. The depth
 * has a second set for the positions that compare half of it (`fondoAl50`).
 */
export const RESPUESTA_MEDIR: Readonly<Record<Medida, Readonly<Record<Comparacion, RespuestaExplicada>>>> = {
  frente: {
    'sin-demerito': { porque: 'El frente del predio llega al frente mínimo, así que no baja el valor.', citas: [cita('núm. 1')] },
    'con-demerito': { porque: 'El frente del predio es menor que el frente mínimo, así que baja el valor.', citas: [cita('núm. 1')] },
    'no-se-compara': INTERIOR,
  },
  fondo: {
    'sin-demerito': { porque: 'El fondo del predio no pasa del fondo base de su área, así que no baja el valor.', citas: [cita('núm. 2')] },
    'con-demerito': { porque: 'El fondo del predio es mayor que el fondo base de su área, así que baja el valor.', citas: [cita('núm. 2')] },
    'no-se-compara': INTERIOR,
  },
  superficie: {
    'sin-demerito': { porque: 'La superficie del predio no pasa del área base, así que no baja el valor.', citas: [cita('núm. 4')] },
    'con-demerito': { porque: 'La superficie del predio es mayor que el área base, así que baja el valor.', citas: [cita('núm. 4')] },
    'no-se-compara': INTERIOR,
  },
};

export const RESPUESTA_FONDO_AL_50: Readonly<Record<'sin-demerito' | 'con-demerito', RespuestaExplicada>> = {
  'sin-demerito': {
    porque: 'En esta posición se compara la mitad del fondo, y esa mitad no pasa del fondo base: no baja el valor.',
    citas: [cita('núm. 2')],
  },
  'con-demerito': {
    porque: 'En esta posición se compara la mitad del fondo, y aun así es mayor que el fondo base: baja el valor.',
    citas: [cita('núm. 2')],
  },
};
