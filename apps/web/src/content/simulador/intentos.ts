/** Wording of the marks and the restart of every step of the simulator, in es-MX. Owner: tere-textos. */
export const INTENTOS = {
  correcta: 'Correcta',
  incorrecta: 'Incorrecta',
  sinLimite: 'Puedes intentarlo las veces que necesites.',
  reiniciar: (paso: number): string => `Reiniciar paso ${paso}`,
} as const;
