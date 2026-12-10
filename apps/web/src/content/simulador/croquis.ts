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
  aviso: 'Esquema, no mapa. La tabla publica códigos y calles, no su ubicación.',
  resuelve: 'Resuelve el paso 1 para completar el croquis.',
  verCompleto: 'Ver el croquis completo',
  areaContinua: 'El área continúa',
  sinEscala:
    'Croquis esquemático, sin escala ni medidas. El predio es ficticio y la calle va tal como la imprime la tabla, ' +
    'sin completar abreviaturas.',
  cita: 'Manual IV.4.1.1 núm. 6 · 29-may-2024',
  etiquetaPosicion: 'Posición en la manzana',
  etiquetaForma: 'Forma',
  predio: 'Predio',
  calle: 'Calle',
  bandasDeLaManzana: 'Bandas de valor de la manzana',
  dosBandas: 'La tabla publica dos bandas en esta calle; no dice qué tramo corresponde a cada una.',
  manzanaNueva: 'Manzana nueva: aún no aparece en la tabla.',
  fueraDeTabla: 'La tabla no publica esta manzana: no hay área que dibujar.',
  areaDeUnaManzana: 'En la tabla, esta área tiene una sola manzana.',
  capas: 'Capas del croquis',
  capa: { area: 'Área homogénea', banda: 'Bandas de valor', otras: 'Otras manzanas' },
  leyenda: {
    area: 'Área homogénea: manzanas completas que comparten un valor de suelo',
    banda: 'Banda de valor: tramo de calle con un valor distinto, mayor o menor, al del área',
    otraManzana: 'Otra manzana de la misma área',
    predio: 'El predio del caso',
    frente: 'Lado con frente a la calle',
    acceso: 'Acceso principal',
  },
} as const;

export type Capa = keyof typeof CROQUIS.capa;

const listaDeCapas = new Intl.ListFormat('es-MX', { type: 'conjunction' });

/** What a screen reader hears about the layers that are on: part of the text alternative of the drawing. */
export function textoDeCapas(encendidas: readonly Capa[]): string {
  if (encendidas.length === 0) return 'Capas apagadas: solo se ven la manzana del caso y el predio.';
  return `Capas a la vista: ${listaDeCapas.format(encendidas.map((c) => CROQUIS.capa[c].toLowerCase()))}.`;
}

export const avisoDeAlrededor = (ejercicio: number): string =>
  `Las manzanas de alrededor sí son de esta área y zona según la tabla ${ejercicio}, pero eso no significa que sean vecinas.`;

export const bandaDeclarada = (codigo: string): string => `El caso declara la banda ${codigo}.`;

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
