/**
 * Wording of the State of Mexico map of the home page, in es-MX. Owner: tere-textos
 * (session 12). The credit under the map is one line; what INEGI's terms of free use also ask for (the
 * transformation made, and that the outlines are not official boundaries) is in the educational notice.
 */

export const MAPA_TEXTOS = {
  titulo: 'El suelo de tu municipio',
  entrada: 'Mira el valor de suelo por m² más bajo y el más alto de las tablas 2027.',
  etiquetaLista: 'Municipio',
  opcionVacia: 'Elige un municipio',
  sinSeleccion: 'Son 125 municipios: elige el tuyo en el mapa o en la lista.',
  areas: 'Áreas homogéneas',
  bandas: 'Bandas de valor',
  masBajo: 'Suelo: valor más bajo',
  masAlto: 'Suelo: valor más alto',
  /** Product page of the Marco Geoestadístico; checked on 10-dic-2026. */
  enlaceInegi: 'https://www.inegi.org.mx/temas/mg/',
  tituloMapa: 'Mapa de los 125 municipios del Estado de México',
  descMapa:
    'Contornos de los municipios. Al elegir uno se muestran sus datos publicados; la misma consulta ' +
    'está en la lista de municipios.',
} as const;
