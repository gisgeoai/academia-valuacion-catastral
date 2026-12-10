/**
 * Wording of the case list of the simulator (/simulador/), in es-MX. Owner: tere-textos.
 *
 * Each case is titled with its own educational note (lib/casos.ts, partesDeLaNota): nothing is
 * written here per case. What a position is comes from DESCRIPCION_POSICION in croquis.ts, the same
 * words as the sketch of the case page, with the citation of the Manual (IV.4.1.1 num. 6).
 */

export const LISTA = {
  etiqueta: 'Simulador de predio',
  titulo: 'Elige un caso',
  resumen: 'Predios ficticios: ubica su valor unitario de suelo y mídelos.',
  leyendaFiltro: 'Posición del predio en la manzana',
  todas: 'Todas',
  /** Heading of the list when every position is shown. */
  todasLasPosiciones: 'Todas las posiciones',
  /** Said after the case of a position that has only one. */
  unicoCaso: 'Es el único caso con esta posición.',
  /** Said when a case ends at step 1 (its measure is null): there is no value to calculate. */
  terminaEnPaso1: 'Termina en el paso 1',
  pdfOficial: ' (PDF oficial, abre en otra pestaña)',
} as const;

export const conteoDeCasos = (n: number): string => (n === 1 ? '1 caso' : `${n} casos`);

export const dificultad = (n: number): string => `Dificultad ${n} de 5`;

/** The link back to every case, at the foot of a filtered list. */
export const verTodos = (n: number): string => `Ver los ${n} casos`;
