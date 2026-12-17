/**
 * Where a drawing falls: the cadastral block that contains it and the streets with a value band that
 * run beside it. Geometry of location only, never an area or a value (those come from the engine): it
 * proposes a zone, a block and a street, and the reader confirms them before anything is estimated.
 *
 * Sources of the geometry (data-pipeline/build_pilot_blocks.py): IGECEM, Atlas Cibernético del Estado
 * de México, public WFS layers «Manzanas 2025» and «Red Vial 2024». Street lines are kept only where
 * their name matches a street of Decree 386 with a band, and carry the decree's name.
 */

import type { PuntoGeografico } from '../../../../../packages/motor-valuacion/src/superficie-dibujada.ts';

/** A block: zone, block code and its rings ([lon, lat], WGS84), outer and inner alike. */
export interface ManzanaGeo {
  readonly z: string;
  readonly m: string;
  readonly r: readonly (readonly (readonly [number, number])[])[];
}

/** A street with a band, by its name in the decree, as lines ([lon, lat]). */
export interface CalleGeo {
  readonly c: string;
  readonly l: readonly (readonly (readonly [number, number])[])[];
}

export interface GeoMunicipio {
  readonly manzanas: readonly ManzanaGeo[];
  readonly calles: readonly CalleGeo[];
}

/** The file as served: each ring or line as integers of 0.00001°, first point then steps. */
export interface GeoMunicipioCodificado {
  readonly manzanas: readonly { readonly z: string; readonly m: string; readonly r: readonly (readonly number[])[] }[];
  readonly calles: readonly { readonly c: string; readonly l: readonly (readonly number[])[] }[];
}

function decodificar(pasos: readonly number[]): [number, number][] {
  const puntos: [number, number][] = [];
  let x = 0;
  let y = 0;
  for (let i = 0; i + 1 < pasos.length; i += 2) {
    x += pasos[i]!;
    y += pasos[i + 1]!;
    puntos.push([x / 1e5, y / 1e5]);
  }
  return puntos;
}

/** Reads a served file (data-pipeline/build_pilot_blocks.py, `encode`). */
export function decodificarGeo(g: GeoMunicipioCodificado): GeoMunicipio {
  return {
    manzanas: g.manzanas.map((mz) => ({ z: mz.z, m: mz.m, r: mz.r.map(decodificar) })),
    calles: g.calles.map((c) => ({ c: c.c, l: c.l.map(decodificar) })),
  };
}

/** Even-odd rule over every ring: a point in an outer ring and out of its holes is inside. */
export function dentro(p: PuntoGeografico, anillos: ManzanaGeo['r']): boolean {
  let adentro = false;
  for (const anillo of anillos) {
    for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i, i += 1) {
      const [xi, yi] = anillo[i]!;
      const [xj, yj] = anillo[j]!;
      if (yi > p.lat !== yj > p.lat && p.lon < ((xj - xi) * (p.lat - yi)) / (yj - yi) + xi) adentro = !adentro;
    }
  }
  return adentro;
}

function caja(anillos: ManzanaGeo['r']): [number, number, number, number] {
  let o = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
  for (const a of anillos) for (const [x, y] of a) { o = Math.min(o, x); e = Math.max(e, x); s = Math.min(s, y); n = Math.max(n, y); }
  return [o, s, e, n];
}

function manzanaEn(geo: GeoMunicipio, p: PuntoGeografico): ManzanaGeo | undefined {
  return geo.manzanas.find((mz) => {
    const [o, s, e, n] = caja(mz.r);
    return p.lon >= o && p.lon <= e && p.lat >= s && p.lat <= n && dentro(p, mz.r);
  });
}

export interface ManzanaDelDibujo {
  readonly zona: string;
  readonly manzana: string;
  /** True when vertices fall in another block too: the drawing seems to span two blocks. */
  readonly tocaVarias: boolean;
}

/**
 * The block of a drawing: the one that contains the mean of its vertices, or else the one that holds
 * most of its vertices. Null when no block holds any part of it (a street, a park, an unmapped area).
 */
export function manzanaDelDibujo(geo: GeoMunicipio, vertices: readonly PuntoGeografico[]): ManzanaDelDibujo | null {
  if (vertices.length === 0) return null;
  const centro = {
    lon: vertices.reduce((s, v) => s + v.lon, 0) / vertices.length,
    lat: vertices.reduce((s, v) => s + v.lat, 0) / vertices.length,
  };
  const cuenta = new Map<ManzanaGeo, number>();
  for (const v of vertices) {
    const mz = manzanaEn(geo, v);
    if (mz !== undefined) cuenta.set(mz, (cuenta.get(mz) ?? 0) + 1);
  }
  const mayoritaria = [...cuenta.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const elegida = manzanaEn(geo, centro) ?? mayoritaria;
  if (elegida === undefined) return null;
  return { zona: elegida.z, manzana: elegida.m, tocaVarias: [...cuenta.keys()].some((mz) => mz !== elegida) };
}

/** Metres in a local plane around a latitude (enough to compare distances of a few tens of metres). */
function plano(lat0: number) {
  const kx = 111_320 * Math.cos((lat0 * Math.PI) / 180);
  const ky = 110_574;
  return (p: readonly [number, number]): [number, number] => [p[0] * kx, p[1] * ky];
}

function distanciaPuntoSegmento(p: [number, number], a: [number, number], b: [number, number]): number {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const largo2 = dx * dx + dy * dy;
  const t = largo2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / largo2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

function orientacion(a: [number, number], b: [number, number], c: [number, number]): number {
  return Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
}

/** Proper crossing of two segments (touching ends are already measured as distance 0). */
function secan(a: [number, number], b: [number, number], c: [number, number], d: [number, number]): boolean {
  return orientacion(a, b, c) * orientacion(a, b, d) < 0 && orientacion(c, d, a) * orientacion(c, d, b) < 0;
}

/**
 * Shortest distance, in metres, between a closed drawing and a polyline: 0 when the line crosses a
 * side, else the least vertex-to-segment distance, both ways.
 */
export function distanciaM(vertices: readonly PuntoGeografico[], linea: readonly (readonly [number, number])[]): number {
  const aPlano = plano(vertices[0]?.lat ?? 19.3);
  const dibujo = vertices.map((v) => aPlano([v.lon, v.lat]));
  const lados = dibujo.map((p, i) => [p, dibujo[(i + 1) % dibujo.length]!] as const);
  const calle = linea.map(aPlano);
  for (let i = 0; i + 1 < calle.length; i += 1) {
    for (const [a, b] of lados) if (secan(a, b, calle[i]!, calle[i + 1]!)) return 0;
  }
  let minimo = Infinity;
  for (const p of calle) for (const [a, b] of lados) minimo = Math.min(minimo, distanciaPuntoSegmento(p, a, b));
  for (let i = 0; i + 1 < calle.length; i += 1) for (const p of dibujo) minimo = Math.min(minimo, distanciaPuntoSegmento(p, calle[i]!, calle[i + 1]!));
  return minimo;
}

/** How near a street must run to the drawing to be proposed as its front: a street is ~7–20 m wide. */
export const DISTANCIA_CALLE_M = 30;

/**
 * The streets with a band in the block that run within {@link DISTANCIA_CALLE_M} of the drawing,
 * nearest first. Two or more mean a corner: the reader says which one is the main access.
 */
export function callesJuntoAlDibujo(
  geo: GeoMunicipio,
  vertices: readonly PuntoGeografico[],
  callesDeLaManzana: readonly string[],
): { calle: string; distanciaM: number }[] {
  const llave = (c: string) => c.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().replace(/\s+/g, ' ').trim();
  const buscadas = new Map(callesDeLaManzana.map((c) => [llave(c), c]));
  const mejores = new Map<string, number>();
  for (const cg of geo.calles) {
    const calle = buscadas.get(llave(cg.c));
    if (calle === undefined) continue;
    for (const linea of cg.l) {
      const d = distanciaM(vertices, linea);
      if (d <= DISTANCIA_CALLE_M && d < (mejores.get(calle) ?? Infinity)) mejores.set(calle, d);
    }
  }
  return [...mejores.entries()].map(([calle, distanciaM]) => ({ calle, distanciaM })).sort((a, b) => a.distanciaM - b.distanciaM);
}
