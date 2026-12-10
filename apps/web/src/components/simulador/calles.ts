/**
 * The four streets around the block of the sketch: which name goes on each side and which bands the
 * table publishes on it. One entry per street, not per record: a street with two bands is one strip.
 *
 * The table does not say where a street runs, so the side is a drawing decision: the main access on
 * the access side of the parcel, the other streets with a band on the sides left, the longest name
 * first because the north and south sides are the long ones.
 */

import type { RegistroBanda } from '../../lib/casos.ts';
import type { Lado, Punto, Rect } from './croquis.ts';

export interface Calle {
  readonly lado: Lado;
  /** As printed in the table, or null when the case names no street on this side. */
  readonly nombre: string | null;
  readonly acceso: boolean;
  readonly bandas: readonly RegistroBanda[];
}

/** The strip of a band on each side: along the street, from corner to corner of the block. */
export const FRANJAS: Readonly<Record<Lado, Rect>> = {
  norte: { x: 40, y: -2, ancho: 240, alto: 36 },
  sur: { x: 40, y: 197, ancho: 240, alto: 30 },
  oeste: { x: 10, y: 40, ancho: 24, alto: 150 },
  este: { x: 286, y: 40, ancho: 24, alto: 150 },
};

/** Center and turn of the street name. On the north side it sits above the access mark. */
const NOMBRES: Readonly<Record<Lado, Punto & { readonly giro: number }>> = {
  norte: { x: 160, y: 12, giro: 0 },
  sur: { x: 160, y: 212, giro: 0 },
  oeste: { x: 22, y: 115, giro: -90 },
  este: { x: 298, y: 115, giro: 90 },
};

/** Where the text of a street goes. «Calle», which is short, leaves the middle of a side to the access mark. */
export function lugarDelNombre({ lado, nombre }: Calle): Punto & { readonly giro: number } {
  const lugar = NOMBRES[lado];
  return nombre === null && lugar.giro !== 0 ? { ...lugar, y: 160 } : lugar;
}

const LADOS: readonly Lado[] = ['norte', 'sur', 'este', 'oeste'];

export function callesDelCroquis(acceso: Lado, calleDelAcceso: string | null, bandas: readonly RegistroBanda[]): readonly Calle[] {
  const otras = [...new Set(bandas.map((b) => b.street))]
    .filter((calle) => calle !== calleDelAcceso)
    .sort((a, b) => b.length - a.length);
  const libres = LADOS.filter((lado) => lado !== acceso);
  if (otras.length > libres.length) throw new Error(`the sketch has no side for ${otras.length} streets besides the access`);
  const nombres = new Map<Lado, string | null>([[acceso, calleDelAcceso], ...otras.map((calle, i) => [libres[i] as Lado, calle] as const)]);
  return LADOS.map((lado) => {
    const nombre = nombres.get(lado) ?? null;
    return { lado, nombre, acceso: lado === acceso, bandas: nombre === null ? [] : bandas.filter((b) => b.street === nombre) };
  });
}

/** True when the table publishes the street with different values and does not say where each applies. */
export function tieneBandasDistintas(calle: Calle): boolean {
  return new Set(calle.bandas.map((b) => b.unit_value)).size > 1;
}
