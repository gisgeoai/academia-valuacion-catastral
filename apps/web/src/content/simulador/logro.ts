/**
 * Wording of the moment a step is solved, in es-MX (DESIGN.md section 9, `logro-paso`).
 *
 * Built on the hook model, kept sober for professional training: the check is the trigger and the
 * action; a short praise, chosen from a few variants, is the variable reward; the progress line says
 * what the student now knows; the link to what follows is the investment. The praise depends on how
 * the step was solved (`Logro`): it never pretends that a revealed answer was found alone, and never
 * scolds. No exclamation marks, no hype (tere-textos). Owners: ines-instruccional (pedagogy) and
 * tere-textos (wording); reviewed by both in session 12.
 */

import type { Logro } from '../../components/simulador/maquina.ts';

export const ELOGIOS: Readonly<Record<Logro, readonly string[]>> = {
  'a-la-primera': ['Bien hecho, a la primera.', 'Exacto, a la primera.', 'Muy bien: lo resolviste a la primera.'],
  'con-intentos': [
    'Bien hecho: revisaste la regla y lo corregiste.',
    'Muy bien. Cada intento te acercó a la regla.',
    'Lo lograste: así se aprende la regla.',
  ],
  'con-ayuda': ['Listo. Ya viste cómo se resuelve.', 'Listo. Ahora conoces la regla.'],
};

export const LOGRO = {
  /** What the student just mastered, with the progress in words. */
  avance: {
    ubicar: 'Paso 1 de 5 listo. Ya sabes de dónde sale el VUS de un predio.',
    detenido: 'Paso 1 de 5 listo. Ya sabes reconocer cuándo la tabla no basta para tomar un VUS; este caso termina aquí.',
    medir: 'Paso 2 de 5 listo. Ya sabes cuándo el frente, el fondo y la superficie bajan el valor.',
    suelo: 'Paso 3 de 5 listo. Ya sabes convertir las medidas de un predio en el valor de su terreno.',
  },
  /** Only after a revealed answer: the practice that turns help into mastery. */
  invitacion: 'En el siguiente caso, inténtalo sin ver la respuesta.',
  /** The next action. */
  siguientePaso: 'Sigue con el paso 2: medir el predio',
  siguientePasoSuelo: 'Sigue con el paso 3: calcular el valor del terreno',
  /** Followed by the title and the key of the next case. */
  siguienteCaso: 'Siguiente caso:',
  otroCaso: 'Elige otro caso de la lista',
} as const;
