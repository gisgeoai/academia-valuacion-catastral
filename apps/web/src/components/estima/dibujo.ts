/**
 * The drawing of the pilot «Estima tu terreno», without the map: vertices, limits and the call to the
 * engine. The surface and the estimate come only from packages/motor-valuacion (CLAUDE.md rule 2;
 * docs/reglas-valuacion.md section 3.6); this module never computes an area or a value itself, it only
 * passes the vertices on and turns the engine's errors into words for the reader.
 */

import { toFixed } from '../../../../../packages/motor-valuacion/src/decimal.ts';
import {
  estimacionSinFactores,
  superficieDibujada,
  type PuntoGeografico,
} from '../../../../../packages/motor-valuacion/src/superficie-dibujada.ts';

/** Most vertices of a drawn polygon (product decision, session 18): past it the drawing is closed. */
export const VERTICES_MAXIMOS = 50;
/** From this many vertices on, the page reminds the reader to close the polygon. */
export const VERTICES_AVISO = 40;

export type Forma = 'rectangulo' | 'poligono';
export type EstadoConteo = 'normal' | 'cerca' | 'limite';

/** How close the drawing is to the vertex limit. */
export function estadoConteo(vertices: number): EstadoConteo {
  if (vertices >= VERTICES_MAXIMOS) return 'limite';
  if (vertices >= VERTICES_AVISO) return 'cerca';
  return 'normal';
}

/**
 * The four corners of a rectangle aligned with the meridians, from two opposite corners, in the order
 * a ring is drawn (first corner, then around). The engine measures it like any other polygon.
 */
export function rectanguloDesdeEsquinas(a: PuntoGeografico, b: PuntoGeografico): PuntoGeografico[] {
  return [
    { lon: a.lon, lat: a.lat },
    { lon: b.lon, lat: a.lat },
    { lon: b.lon, lat: b.lat },
    { lon: a.lon, lat: b.lat },
  ];
}

/**
 * Adds a vertex to a drawing, following the shape: a rectangle takes two corners and becomes four
 * vertices; a polygon takes one more vertex until the limit. Returns the same array when the drawing
 * cannot take another vertex.
 */
export function agregarVertice(
  forma: Forma,
  vertices: readonly PuntoGeografico[],
  esquinaPendiente: PuntoGeografico | null,
  punto: PuntoGeografico,
): { vertices: readonly PuntoGeografico[]; esquinaPendiente: PuntoGeografico | null } {
  if (forma === 'rectangulo') {
    if (vertices.length > 0) return { vertices, esquinaPendiente };
    if (esquinaPendiente === null) return { vertices, esquinaPendiente: punto };
    return { vertices: rectanguloDesdeEsquinas(esquinaPendiente, punto), esquinaPendiente: null };
  }
  if (vertices.length >= VERTICES_MAXIMOS) return { vertices, esquinaPendiente: null };
  return { vertices: [...vertices, punto], esquinaPendiente: null };
}

/** What the engine returned for a drawing, as text, or why it refused it. */
export type Resultado =
  | { readonly ok: true; readonly superficieM2: string; readonly valorUnitario: string; readonly estimacion: string }
  | { readonly ok: false; readonly motivo: MotivoRechazo };

export type MotivoRechazo = 'pocos-vertices' | 'lado-nulo' | 'se-cruza' | 'fuera-de-zona' | 'mayor-a-5-ha' | 'otro';

/** The engine's RangeError, classified by the condition it names (section 3.6, «Validación del dibujo»). */
export function motivoDelError(error: unknown): MotivoRechazo {
  const texto = error instanceof Error ? error.message : '';
  if (/at least 3/.test(texto)) return 'pocos-vertices';
  if (/repeated|no length/.test(texto)) return 'lado-nulo';
  if (/cross|overlap/.test(texto)) return 'se-cruza';
  if (/zone 14|UTM band|finite/.test(texto)) return 'fuera-de-zona';
  if (/cap of 50000/.test(texto)) return 'mayor-a-5-ha';
  return 'otro';
}

/**
 * Surface and estimate of a drawing with the unit value of the chosen homogeneous area (VUS, as Decree
 * 386 publishes it). Both figures are the engine's, written with two decimals.
 */
export function estimar(vertices: readonly PuntoGeografico[], valorUnitario: string): Resultado {
  try {
    const superficie = superficieDibujada(vertices);
    const r = estimacionSinFactores(superficie, valorUnitario);
    return {
      ok: true,
      superficieM2: toFixed(r.superficieDibujadaM2, 2),
      valorUnitario: toFixed(r.valorUnitarioSuelo, 2),
      estimacion: toFixed(r.estimacion, 2),
    };
  } catch (error) {
    if (error instanceof RangeError) return { ok: false, motivo: motivoDelError(error) };
    throw error;
  }
}

/** The drawn surface of a closed footprint, from the engine, or why it was refused. */
export function medir(
  vertices: readonly PuntoGeografico[],
): { readonly ok: true; readonly superficieM2: string } | { readonly ok: false; readonly motivo: MotivoRechazo } {
  try {
    return { ok: true, superficieM2: toFixed(superficieDibujada(vertices), 2) };
  } catch (error) {
    if (error instanceof RangeError) return { ok: false, motivo: motivoDelError(error) };
    throw error;
  }
}
