/**
 * Templates of the block sketch of the case page: where the parcel sits in its block.
 *
 * Schematic and not to scale. Each position of the Manual (IV.4.1.1 num. 6) has one fixed drawing:
 * the block, its neighbor lots, the parcel, the sides of the parcel that face a street and the mark of
 * the main access. These are drawing coordinates in the SVG viewBox, chosen by hand; nothing here is
 * a measurement of the parcel and nothing is computed from one (frontage and depth are step 2).
 */

import type {
  FormaDelPredio,
  PosicionEnManzana,
} from '../../../../../packages/motor-valuacion/src/terreno.ts';

export const VISTA = { x: 6, y: -84, ancho: 308, alto: 376 } as const;

/** The block inside the viewBox; the streets run around it. */
export const MANZANA = { x: 40, y: 40, ancho: 240, alto: 150 } as const;

export type Lado = 'norte' | 'sur' | 'oeste' | 'este';

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

export interface Punto {
  readonly x: number;
  readonly y: number;
}

export interface Plantilla {
  /** The neighbor lots, drawn as thin lines. */
  readonly vecinos: readonly Rect[];
  /** The parcel of the case, before the irregular skew. */
  readonly predio: Rect;
  /** Sides of the parcel that face a street. */
  readonly frentes: readonly Lado[];
  /** The side of the main access. An interior parcel reaches the street through `paso`. */
  readonly acceso: Lado;
  /** Right of way of an interior parcel, from the street to the parcel. */
  readonly paso?: Rect;
  /** Center of the key of the block, clear of the parcel. */
  readonly rotulo: Punto;
}

const FILA_NORTE = MANZANA.y;
const FILA_SUR = MANZANA.y + MANZANA.alto / 2;
const LOTE = 40;

/** A row of neighbor lots, leaving out the columns the parcel takes. */
function fila(y: number, alto: number, sinColumnas: readonly number[] = []): Rect[] {
  const lotes: Rect[] = [];
  for (let x = MANZANA.x; x < MANZANA.x + MANZANA.ancho; x += LOTE) {
    if (!sinColumnas.includes(x)) lotes.push({ x, y, ancho: LOTE, alto });
  }
  return lotes;
}

const MEDIA = MANZANA.alto / 2;

const ROTULO: Punto = { x: 160, y: 172 };

export const PLANTILLAS: Readonly<Record<PosicionEnManzana, Plantilla>> = {
  intermedio: {
    vecinos: [...fila(FILA_NORTE, MEDIA, [120]), ...fila(FILA_SUR, MEDIA)],
    predio: { x: 120, y: FILA_NORTE, ancho: LOTE, alto: MEDIA },
    frentes: ['norte'],
    acceso: 'norte',
    rotulo: ROTULO,
  },
  esquinero: {
    vecinos: [...fila(FILA_NORTE, MEDIA, [40]), ...fila(FILA_SUR, MEDIA)],
    predio: { x: 40, y: FILA_NORTE, ancho: LOTE, alto: MEDIA },
    frentes: ['norte', 'oeste'],
    acceso: 'norte',
    rotulo: ROTULO,
  },
  cabecero: {
    vecinos: [...fila(FILA_NORTE, MEDIA, [40]), ...fila(FILA_SUR, MEDIA, [40])],
    predio: { x: 40, y: FILA_NORTE, ancho: LOTE, alto: MANZANA.alto },
    frentes: ['norte', 'oeste', 'sur'],
    acceso: 'oeste',
    rotulo: ROTULO,
  },
  manzanero: {
    vecinos: [],
    predio: { x: MANZANA.x, y: MANZANA.y, ancho: MANZANA.ancho, alto: MANZANA.alto },
    frentes: ['norte', 'oeste', 'sur', 'este'],
    acceso: 'norte',
    rotulo: ROTULO,
  },
  'frentes-no-contiguos': {
    vecinos: [...fila(FILA_NORTE, MEDIA, [120]), ...fila(FILA_SUR, MEDIA, [120])],
    predio: { x: 120, y: FILA_NORTE, ancho: LOTE, alto: MANZANA.alto },
    frentes: ['norte', 'sur'],
    acceso: 'norte',
    rotulo: { x: 220, y: 172 },
  },
  interior: {
    vecinos: [
      ...fila(FILA_NORTE, 50),
      ...fila(MANZANA.y + 100, 50),
      { x: 40, y: 90, ancho: 70, alto: 50 },
      { x: 210, y: 90, ancho: 70, alto: 50 },
    ],
    predio: { x: 110, y: 90, ancho: 100, alto: 50 },
    frentes: [],
    acceso: 'norte',
    paso: { x: 155, y: FILA_NORTE, ancho: 10, alto: 50 },
    rotulo: ROTULO,
  },
};

/** The other blocks, in the order of their codes. Their place is illustrative: no table publishes it. */
export const OTRAS_MANZANAS: readonly Rect[] = [
  { x: 40, y: -52, ancho: 110, alto: 44 },
  { x: 170, y: -52, ancho: 110, alto: 44 },
  { x: 40, y: 234, ancho: 110, alto: 44 },
  { x: 170, y: 234, ancho: 110, alto: 44 },
];

/** The parcel as polygon points: a rectangle, or the same one with its back side skewed. */
export function puntosDelPredio(p: Rect, forma: FormaDelPredio, acceso: Lado): string {
  const sesgo = forma === 'irregular' ? Math.min(12, p.ancho / 4, p.alto / 4) : 0;
  const a = [p.x, p.y];
  const b = [p.x + p.ancho, p.y];
  const c = [p.x + p.ancho, p.y + p.alto];
  const d = [p.x, p.y + p.alto];
  // The side opposite the access leans inward, so the access front keeps its length.
  if (acceso === 'oeste') b[1] += sesgo;
  else c[0] -= sesgo;
  return [a, b, c, d].map(([x, y]) => `${x},${y}`).join(' ');
}

/** The segment of one side of the parcel, to draw a street front. */
export function lado(p: Rect, cual: Lado): { x1: number; y1: number; x2: number; y2: number } {
  switch (cual) {
    case 'norte':
      return { x1: p.x, y1: p.y, x2: p.x + p.ancho, y2: p.y };
    case 'sur':
      return { x1: p.x, y1: p.y + p.alto, x2: p.x + p.ancho, y2: p.y + p.alto };
    case 'oeste':
      return { x1: p.x, y1: p.y, x2: p.x, y2: p.y + p.alto };
    case 'este':
      return { x1: p.x + p.ancho, y1: p.y, x2: p.x + p.ancho, y2: p.y + p.alto };
  }
}

/** The access mark: a small triangle on the street, pointing into the parcel (or its right of way). */
export function marcaDeAcceso(p: Plantilla): string {
  const destino = p.paso ?? p.predio;
  const s = lado(destino, p.acceso);
  const mx = (s.x1 + s.x2) / 2;
  const my = (s.y1 + s.y2) / 2;
  const t = 7;
  const puntos =
    p.acceso === 'norte'
      ? [[mx - t, my - 2 * t], [mx + t, my - 2 * t], [mx, my - 3]]
      : p.acceso === 'sur'
        ? [[mx - t, my + 2 * t], [mx + t, my + 2 * t], [mx, my + 3]]
        : p.acceso === 'oeste'
          ? [[mx - 2 * t, my - t], [mx - 2 * t, my + t], [mx - 3, my]]
          : [[mx + 2 * t, my - t], [mx + 2 * t, my + t], [mx + 3, my]];
  return puntos.map(([x, y]) => `${x},${y}`).join(' ');
}
