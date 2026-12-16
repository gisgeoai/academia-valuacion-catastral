/**
 * Wording of the State of Mexico map of the home page, in es-MX. Owner: tere-textos
 * (session 12). The entry says, in two lines on a computer, what the student sees and why it matters.
 * The credit under the map names the source and says what INEGI's terms of free use ask for: the
 * outlines were simplified here and are not official boundaries (session 16: the long home notice is
 * gone, so this moved into the credit).
 */

export const MAPA_TEXTOS = {
  titulo: 'El suelo de tu municipio',
  entrada:
    'Mira cuánto cambia el valor de suelo por m² en tu municipio, del más bajo al más alto de las tablas 2027. ' +
    'Con ese valor empieza el cálculo de cada terreno.',
  etiquetaLista: 'Municipio',
  opcionVacia: 'Elige un municipio',
  sinSeleccion: 'Son 125 municipios: elige el tuyo en el mapa o en la lista.',
  areas: 'Áreas homogéneas',
  bandas: 'Bandas de valor',
  masBajo: 'Suelo: valor más bajo',
  masAlto: 'Suelo: valor más alto',
  /** The name of the state, written on the map itself. */
  estado: 'Estado de México',
  /** The same name in two lines, for screens narrower than a computer. */
  estadoEnDosLineas: ['Estado de', 'México'],
  /** What follows «Fuente: INEGI,» in the credit line. */
  creditoResto: 'Marco Geoestadístico 2024; contornos simplificados, no oficiales.',
  /** Product page of the Marco Geoestadístico; checked on 10-dic-2026. */
  enlaceInegi: 'https://www.inegi.org.mx/temas/mg/',
  tituloMapa: 'Mapa de los 125 municipios del Estado de México',
  descMapa:
    'Contornos de los municipios y, alrededor, los estados colindantes: Querétaro, Hidalgo, Tlaxcala, ' +
    'Puebla, Ciudad de México, Morelos, Guerrero y Michoacán. Al elegir un municipio se muestran sus datos ' +
    'publicados; la misma consulta está en la lista de municipios.',
} as const;
