/**
 * Which praise a solved step shows: one of a few variants, chosen from the case and the step so that it
 * varies from case to case (a variable reward) but is the same every time a case is replayed, and in
 * the tests. Not a figure: it only picks a sentence.
 */

import { ELOGIOS } from '../../content/simulador/logro.ts';
import type { Logro } from './maquina.ts';

/** A small, stable hash of a text (FNV-1a, 32 bits). */
function huella(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

export function elegirElogio(clave: string, paso: number, logro: Logro): string {
  const opciones = ELOGIOS[logro];
  return opciones[huella(`${clave}#${paso}`) % opciones.length]!;
}
