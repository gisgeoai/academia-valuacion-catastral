/**
 * The icon set of the site (DESIGN.md section 8, D-05): our own, 24 px, 1.5 px stroke, one color. An icon
 * always goes next to its word and means one thing on every page. `trazo` is stroked; `relleno` is filled.
 * The six `posicion-*` icons are the block seen from above with the parcel filled, as in the sketch.
 */

import type { PosicionEnManzana } from '../../../../packages/motor-valuacion/src/terreno.ts';

export interface Icono {
  readonly trazo: string;
  readonly relleno?: string;
}

const MANZANA = 'M2.5 5h19v14h-19z';

export const ICONOS = {
  sol: { trazo: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4' },
  luna: { trazo: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z' },
  reiniciar: { trazo: 'M4.5 12a7.5 7.5 0 1 0 2.5-5.6L4.5 8.700M4.5 4v4.700h4.700' },
  mapa: { trazo: 'M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20zM9 4v13.5M15 6.5V20' },
  predio: { trazo: 'M3 20.5h18M5.5 20.5V11L12 5l6.5 6v9.5M10 20.5V15h4v5.5' },
  ubicar: { trazo: 'M12 21.5s7-6.200 7-11.5a7 7 0 1 0-14 0c0 5.300 7 11.5 7 11.5zM12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z' },
  medir: { trazo: 'M2.5 8h19v8h-19zM6.5 8v3.5M10.200 8v5M13.800 8v3.5M17.5 8v5' },
  suelo: { trazo: 'M12 4 2.5 9 12 14l9.5-5zM2.5 13.5l9.5 5 9.5-5' },
  construccion: { trazo: 'M5 21V3.5h9V21M14 9.5h5V21M2.5 21h19M8 7.5h3M8 11.5h3M8 15.5h3' },
  total: { trazo: 'M5 2.5h14v19H5zM8 6h8v3.5H8zM8.5 13.5h.01M12 13.5h.01M15.5 13.5h.01M8.5 17.5h.01M12 17.5h.01M15.5 17.5h.01' },
  areas: { trazo: 'M3.5 3.5h7v7h-7zM13.5 3.5h7v7h-7zM3.5 13.5h7v7h-7zM13.5 13.5h7v7h-7z' },
  bandas: { trazo: 'M7 21 10 3M17 21 14 3M12 4.5v3M12 10.5v3M12 16.5v3' },
  bajo: { trazo: 'M12 4v15M6 13l6 6 6-6' },
  alto: { trazo: 'M12 20V5M6 11l6-6 6 6' },
  glosario: { trazo: 'M12 6.5C10 5 6.5 4.5 3 5v13.5c3.5-.5 7 0 9 1.5 2-1.5 5.5-2 9-1.5V5c-3.5-.5-7 0-9 1.5zM12 6.5V20' },
  norma: { trazo: 'M6 2.5h8.5L19 7v14.5H6zM14.5 2.5V7H19M9 11.5h7M9 15h7' },
  tabla: { trazo: 'M3 4.5h18v15H3zM3 9.5h18M3 14.5h18M9.5 4.5v15' },
  fecha: { trazo: 'M3.5 5.5h17v15h-17zM3.5 10h17M8 3v4.5M16 3v4.5' },
  aviso: { trazo: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5.5M12 7.5h.01' },
  correo: { trazo: 'M3 5.5h18v13H3zM3 6.5l9 7 9-7' },
  buscar: { trazo: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.300 15.300 20.5 20.5' },
  candado: { trazo: 'M5.5 11h13v10h-13zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11M12 15v2.5' },
  // Construction typologies (RCAT art. 48): one per use, and the special classes a reader may look for.
  'tipo-habitacional': { trazo: 'M3.5 11 12 4l8.5 7M5.5 9.5V20.5h13V9.5M10 20.5v-5h4v5' },
  'tipo-comercial': { trazo: 'M3.5 9.5 5 4.5h14l1.5 5zM3.5 9.5a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 2 2.4M5 12v8.5h14V12M10 20.5v-5h4v5' },
  'tipo-industrial': { trazo: 'M2.5 20.5V10l5 3v-3l5 3v-3l5 3V4h3v16.5zM2.5 20.5h19M7 17h2M12 17h2' },
  'tipo-equipamiento': { trazo: 'M3 9 12 4l9 5zM5 9.5v9M9.5 9.5v9M14.5 9.5v9M19 9.5v9M3 20.5h18' },
  'tipo-especial': { trazo: 'm12 3.5 2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z' },
  'tipo-alberca': { trazo: 'M8 13V4.5M14 13V4.5M8 7.5h6M8 10.5h6M3 16c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1M3 20c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1' },
  'tipo-barda': { trazo: 'M2.5 20.5h19M4.5 20.5V6M9.5 20.5V6M14.5 20.5V6M19.5 20.5V6M2.5 10h19M2.5 15.5h19' },
  'tipo-cancha': { trazo: 'M3 5.5h18v13H3zM12 5.5v13M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z' },
  'tipo-elevador': { trazo: 'M5.5 2.5h13v19h-13zM12 2.5v19M8.5 8.5 7 11h3zM15.5 15.5 17 13h-3z' },
  'tipo-antena': { trazo: 'M12 8.5v13M8 21.5l4-13 4 13M9.5 5a3.5 3.5 0 0 1 5 0M7.5 2.8a6.5 6.5 0 0 1 9 0' },
  'tipo-pavimento': { trazo: 'M8.5 3.5 4 20.5M15.5 3.5l4.5 17M12 4.5V7M12 10v3M12 16.5v4' },
  'tipo-cobertizo': { trazo: 'M2.5 10 12 5l9.5 5M5 9v11.5M19 9v11.5M2.5 20.5h19' },
  'posicion-intermedio': { trazo: MANZANA, relleno: 'M9 5h6v7H9z' },
  'posicion-esquinero': { trazo: MANZANA, relleno: 'M2.5 5h6.5v7H2.5z' },
  'posicion-cabecero': { trazo: MANZANA, relleno: 'M2.5 5h6.5v14H2.5z' },
  'posicion-manzanero': { trazo: MANZANA, relleno: 'M2.5 5h19v14h-19z' },
  'posicion-frentes-no-contiguos': { trazo: MANZANA, relleno: 'M9 5h6v14H9z' },
  'posicion-interior': { trazo: MANZANA, relleno: 'M9 9h6v6H9z' },
} as const satisfies Readonly<Record<string, Icono>> & Readonly<Record<`posicion-${PosicionEnManzana}`, Icono>>;

export type NombreIcono = keyof typeof ICONOS;

/** The icon of each step of the simulator, in order. */
export const ICONOS_PASOS: readonly NombreIcono[] = ['ubicar', 'medir', 'suelo', 'construccion', 'total'];

