/**
 * Wording of the site name, the home page and the practice note, in es-MX. Owner: tere-textos
 * (session 12): short, clear and direct, so the map and the simulator get the space.
 */

export const NOMBRE_SITIO = 'Aprende Valuación Catastral';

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
  aviso: [
    'Este sitio es solo para aprender: no emite avalúos ni valores catastrales oficiales.',
    'Todos los predios y condominios son ficticios; no usamos datos de personas ni de padrones institucionales.',
    'Las normas y tablas de valores citadas son públicas, con su fuente y fecha.',
  ],
} as const;
