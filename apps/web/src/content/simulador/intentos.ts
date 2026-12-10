/** Wording of the marks, the reveal and the restart of every step of the simulator, in es-MX. Owner: tere-textos. */
export const INTENTOS = {
  correcta: 'Correcta',
  incorrecta: 'Incorrecta',
  sinLimite: 'Puedes intentarlo las veces que necesites.',
  reiniciar: (paso: number): string => `Reiniciar paso ${paso}`,
  /** The control offered after a wrong check. In step 2 a hidden suffix names the measure (medir.ts). */
  verRespuesta: 'Ver la respuesta correcta',
  /** The mark of the right option once revealed: not the student's own «Correcta». */
  respuestaCorrecta: 'Respuesta correcta',
  /** Epigraph of the box that explains the revealed answer. */
  epigrafeRespuesta: 'RESPUESTA',
  /** Revealing does not skip the step: what the student does next. */
  eligeYComprueba: 'Elige la opción marcada y comprueba para seguir.',
} as const;
