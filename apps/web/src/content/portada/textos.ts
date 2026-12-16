/**
 * Wording of the site name, the home page and the practice note, in es-MX. Owner: tere-textos
 * (session 12): short, clear and direct, so the map and the simulator get the space.
 */

export const NOMBRE_SITIO = 'Aprende Valuación Catastral';

/** The one educational notice of the site, in the footer of every page (session 16: no long notice). */
export const AVISO_PIE = 'Uso educativo: predios ficticios; no son avalúos ni valores catastrales oficiales.';

export const PORTADA = {
  resumen: '¿De dónde sale el valor de un predio? Practica y compruébalo.',
  descripcion:
    'Practica la valuación catastral del Estado de México con predios ficticios: ubica el valor del suelo, ' +
    'mide el predio y consulta la norma citada.',
  simulador: {
    titulo: 'Practica con un predio',
    entrada: (casos: number) => `Elige entre ${casos} predios ficticios; si fallas, ves la regla y su cita.`,
    boton: 'Elegir un caso',
  },
} as const;
