/**
 * Wording of step 1 of the parcel simulator («ubicar»), in es-MX.
 *
 * Content, not logic: the engine (packages/motor-valuacion/src/ejercicio-ubicar.ts) decides whether
 * an answer is right, which rule a wrong one broke and its citations; this file only says it in words
 * a new appraiser understands (DESIGN.md section 9, `error-explicado`: what happened, the rule, what to
 * do, the candidates). Owners: ines-instruccional (pedagogy) and tere-textos (wording). Draft of
 * session 9, pending their review.
 */

import type { Cita, CodigoErrorUbicacion, UbicacionEsperada } from '../../../../../packages/motor-valuacion/src/ejercicio-ubicar.ts';

export const PASO_UBICAR = {
  titulo: 'Ubicar el valor unitario de suelo',
  instruccion:
    'Con la zona y la manzana del predio, y la calle de su acceso principal, elige de dónde sale el ' +
    'valor unitario de suelo (VUS). Las opciones son los renglones que publica la tabla para esta manzana.',
  leyendaOpciones: '¿De dónde sale el VUS de este predio?',
  opcionAmbigua:
    'La calle del acceso principal tiene dos bandas con valor distinto en esta manzana: hace falta el código de banda.',
  opcionFueraDeTabla: 'La manzana no aparece en la tabla: no hay VUS que tomar.',
  /** Before the option the student chose, in the result of the step. */
  tuRespuesta: 'Tu respuesta:',
} as const;

export interface TextoDeError {
  /** What happened, in one sentence. */
  readonly quePaso: string;
  /** What to do: the step or the datum that resolves it. */
  readonly queHacer: string;
}

export const ERRORES_UBICAR: Readonly<Record<CodigoErrorUbicacion, TextoDeError>> = {
  'area-con-banda-en-el-acceso': {
    quePaso: 'Elegiste el área, pero el acceso principal da a una calle con banda de valor en esta manzana.',
    queHacer: 'Busca entre las bandas la que corresponde a la calle del acceso principal: su VUS aplica a toda la superficie.',
  },
  'banda-sin-acceso': {
    quePaso: 'Elegiste una banda, pero ninguna banda de esta manzana está en la calle del acceso principal.',
    queHacer: 'Cuando el acceso principal no da a una calle con banda, el VUS es el del área homogénea de la manzana.',
  },
  'otra-area': {
    quePaso: 'Esa área no es la que publica la tabla para esta zona y manzana.',
    queHacer: 'Revisa la zona y la manzana de la ficha y elige el área que las contiene.',
  },
  'banda-de-otra-calle': {
    quePaso: 'Esa banda está en otra calle de la manzana, no en la del acceso principal.',
    queHacer: 'Compara el nombre de la calle de cada banda con el del acceso principal, tal como está impreso.',
  },
  'eligio-con-banda-ambigua': {
    quePaso:
      'La calle del acceso principal aparece en esta manzana con dos bandas de valor distinto, y la tabla no dice cuál aplica.',
    queHacer:
      'No se elige ni se promedia: hace falta el código de banda, que se acredita con el gráfico de bandas del municipio. Marca la opción que lo dice.',
  },
  'no-es-ambigua': {
    quePaso: 'La calle del acceso principal tiene un solo valor en esta manzana, así que no hay ambigüedad.',
    queHacer: 'Elige el área o la banda que corresponde al acceso principal.',
  },
  'eligio-con-manzana-fuera-de-tabla': {
    quePaso: 'Esta manzana no aparece en la tabla publicada, así que no tiene VUS.',
    queHacer:
      'Si la manzana se creó durante el año, se usa el VUS del área que la contiene; si ya existía, es un error u omisión de la publicación. Marca la opción que lo dice.',
  },
  'manzana-si-publicada': {
    quePaso: 'La manzana sí aparece en la tabla publicada.',
    queHacer: 'Elige el área o la banda que corresponde al acceso principal.',
  },
};

/** Why the revealed answer is right: one sentence and the rule it applies, by the kind the engine expects. */
export interface RespuestaExplicada {
  readonly porque: string;
  readonly citas: readonly Cita[];
}

const ART_191: Cita = { fuente: 'CFEM', referencia: 'art. 191, segundo párrafo' };
const PASO_SEGUNDO: Cita = { fuente: 'Manual', referencia: 'IV.4.1, paso SEGUNDO' };

export const RESPUESTA_UBICAR: Readonly<Record<UbicacionEsperada['tipo'], RespuestaExplicada>> = {
  area: {
    porque: 'El acceso principal no da a una calle con banda en esta manzana: el VUS es el del área homogénea.',
    citas: [ART_191, { fuente: 'Manual', referencia: 'IV.4.1, paso PRIMERO' }],
  },
  banda: {
    porque: 'El acceso principal da a una calle con banda en esta manzana: el VUS de esa banda aplica a toda la superficie.',
    citas: [ART_191, PASO_SEGUNDO],
  },
  'banda-ambigua': {
    porque: 'La calle del acceso principal tiene dos bandas de valor distinto y la tabla no dice cuál aplica: hace falta el código de banda.',
    citas: [ART_191, { fuente: 'criterio', referencia: 'docs/reglas-valuacion.md §10 núm. 4' }],
  },
  'manzana-fuera-de-tabla': {
    porque: 'La manzana no aparece en la tabla publicada, así que no hay VUS que tomar.',
    citas: [PASO_SEGUNDO, { fuente: 'CFEM', referencia: 'art. 198 Bis' }],
  },
};
