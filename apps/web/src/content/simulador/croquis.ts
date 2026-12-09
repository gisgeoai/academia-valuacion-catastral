/**
 * Wording of the block sketch of the case page, in es-MX.
 *
 * The positions are the six of the Manual Catastral (IV.4.1.1 num. 6, Gaceta del Gobierno
 * 29-may-2024); this file only says in plain words what each one looks like in the block. It does not
 * give the factor of the position: that belongs to step 3 (suelo). Owners: ines-instruccional
 * (pedagogy) and tere-textos (wording). Draft of session 10, pending their review.
 */

import type {
  FormaDelPredio,
  PosicionEnManzana,
} from '../../../../../packages/motor-valuacion/src/terreno.ts';

export const CROQUIS = {
  titulo: 'Croquis de la manzana',
  sinEscala: 'Croquis esquemático, sin escala. Las medidas del predio llegan con el paso 2 (medir).',
  cita: 'Manual IV.4.1.1 núm. 6 · 29-may-2024',
  etiquetaPosicion: 'Posición en la manzana',
  etiquetaForma: 'Forma',
  predio: 'Predio',
  calle: 'Calle',
  paso: 'Paso',
  leyenda: {
    predio: 'El predio del caso',
    frente: 'Lado con frente a la calle',
    acceso: 'Acceso principal',
  },
} as const;

export const NOMBRE_POSICION: Readonly<Record<PosicionEnManzana, string>> = {
  intermedio: 'Intermedio',
  esquinero: 'Esquinero',
  cabecero: 'Cabecero',
  manzanero: 'Manzanero',
  'frentes-no-contiguos': 'Con frentes no contiguos',
  interior: 'Interior',
};

/** What the sketch shows, in words: the text alternative of the drawing (WCAG 1.1.1). */
export const DESCRIPCION_POSICION: Readonly<Record<PosicionEnManzana, string>> = {
  intermedio: 'El predio está entre otros predios de la manzana y tiene frente a una sola calle.',
  esquinero: 'El predio está en una esquina de la manzana y tiene frente a dos calles que se cruzan.',
  cabecero: 'El predio ocupa un extremo completo de la manzana y tiene frente a tres calles.',
  manzanero: 'El predio ocupa toda la manzana y tiene frente a las cuatro calles que la rodean.',
  'frentes-no-contiguos':
    'El predio atraviesa la manzana de una calle a la opuesta: tiene dos frentes que no se tocan.',
  interior:
    'El predio no tiene frente a ninguna calle: queda dentro de la manzana y se llega a él por un paso entre otros predios.',
};

export const NOMBRE_FORMA: Readonly<Record<FormaDelPredio, string>> = {
  regular: 'Regular',
  irregular: 'Irregular (el croquis sugiere la forma, no su trazo)',
};
