/**
 * Every visible text of the pilot «Estima tu terreno» (owner: tere-textos; rules: vale-valuadora).
 * The rules behind the wording are in docs/reglas-valuacion.md section 3.6: a drawn surface is not the
 * land surface of a valuation, the estimate omits the seven factors (criterio), the cap is 5 ha and one
 * drawing covers one block.
 */

import type { MotivoRechazo } from '../../components/estima/dibujo.ts';

export const ESTIMA = {
  titulo: 'Estima tu terreno',
  etiqueta: 'Piloto · Tablas 2027',
  descripcion:
    'Dibuja tu terreno sobre el mapa, elige su área homogénea y obtén una estimación aproximada del valor del suelo con las tablas 2027.',
  resumen:
    'Dibuja tu terreno sobre el mapa y elige el área homogénea de tu manzana. Te damos una estimación aproximada del valor del suelo con las tablas 2027. No es tu valor catastral.',

  paso1: 'Elige dónde está tu terreno',
  municipio: 'Municipio',
  elegirMunicipio: 'Elige un municipio',
  lugar: 'Colonia o localidad',
  elegirLugar: 'Elige una colonia o localidad',
  ayudaLugar: 'Sirve para centrar el mapa. Si no aparece la tuya, elige la más cercana.',
  cargando: 'Cargando los datos del municipio…',
  errorCarga: 'No pudimos cargar los datos del municipio. Revisa tu conexión y vuelve a elegirlo.',
  verMapa: 'Ver en el mapa',

  paso2: 'Dibuja tu terreno',
  forma: 'Forma del dibujo',
  rectangulo: 'Rectángulo',
  rectanguloAyuda: '2 esquinas, 4 vértices',
  poligono: 'Polígono',
  poligonoAyuda: 'hasta 50 vértices',
  comoDibujar: 'Cómo dibujar',
  mapaEtiqueta: 'Mapa base para dibujar tu terreno',
  agregarCentro: 'Agregar vértice en la cruz',
  deshacer: 'Deshacer vértice',
  cerrar: 'Cerrar polígono',
  borrar: 'Borrar dibujo',
  esquinaPendiente: 'Primera esquina marcada. Marca la esquina opuesta.',
  conteo: (n: number, max: number) => `${n} de ${max} vértices`,
  avisoCerca:
    'Tu dibujo ya tiene muchos vértices. Recuerda que es una estimación aproximada: cierra el polígono con la forma general de tu terreno.',
  avisoLimite: 'Llegaste a 50 vértices, el máximo. Cierra el polígono para continuar.',
  cerrado: 'Polígono cerrado.',
  verticesTitulo: (n: number) => `Vértices del dibujo (${n})`,
  sinMapa:
    'Tu navegador no pudo mostrar el mapa (necesita WebGL). Puedes intentarlo en otro navegador o equipo.',

  paso3: 'Tu área homogénea',
  unaManzana: 'Mi terreno está dentro de una sola manzana',
  unaManzanaAyuda: 'Si tu propiedad ocupa dos manzanas, son dos predios: estima cada uno por separado.',
  ubicacionTitulo: '¿Conoces la zona y la manzana de tu terreno?',
  conozco: 'Sí, las elijo',
  conozcoAyuda: 'Están en tu clave catastral: la zona son los dígitos 4.º y 5.º y la manzana, del 6.º al 8.º. Las encuentras en tu recibo del predial.',
  noConozco: 'No las conozco',
  zona: 'Zona',
  elegirZona: 'Elige la zona',
  manzana: 'Manzana',
  elegirManzana: 'Elige la manzana',
  areaAsignada: (cod: string, tipo: string, vus: string) => `Tu manzana está en el área homogénea ${cod} (${tipo}), con valor unitario de ${vus}.`,
  propuestaTitulo: 'Ubicamos tu dibujo en el mapa catastral',
  propuesta: (zona: string, manzana: string) => `Tu dibujo cae en la zona ${zona}, manzana ${manzana}.`,
  propuestaFuente: 'Según la capa «Manzanas 2025» del Atlas Cibernético del IGECEM. Compárala con tu recibo del predial si lo tienes a la mano.',
  propuestaVarias: 'Parte de tu dibujo toca otra manzana. Revisa que marcaste solo tu terreno.',
  aceptoPropuesta: 'Acepto la zona y la manzana asignadas con mi dibujo',
  avisoSinManzanaTitulo: 'No pudimos ubicar tu manzana con el dibujo',
  avisoSinManzana:
    'Tu dibujo no cae dentro de ninguna manzana del mapa catastral: puede estar sobre una calle, un parque o una zona aún sin manzanas. Si eliges el área de la lista sin conocer tu manzana, la estimación puede corresponder a otra área y su valor puede ser muy distinto.',
  aceptoSinManzana: 'Entiendo y quiero elegir el área de la lista sin conocer mi zona ni mi manzana',
  area: 'Área homogénea',
  elegirArea: 'Elige el área homogénea',
  opcionArea: (cod: string, zona: string, tipo: string, vus: string) => `Área ${cod} · zona ${zona} · ${tipo} · ${vus}`,
  areaSinCodigos: 'Elegida de la lista, sin zona ni manzana.',
  calcular: 'Calcular estimación',
  faltaDibujo: 'Primero cierra el dibujo de tu terreno en el mapa.',
  faltaManzana: 'Confirma que tu terreno está dentro de una sola manzana.',
  faltaUbicacion: 'Dinos si conoces la zona y la manzana de tu terreno.',
  faltaManzanaElegida: 'Elige la zona y la manzana de tu terreno.',
  faltaAceptar: 'Para elegir el área sin tu zona ni tu manzana, primero acepta el aviso.',
  faltaArea: 'Elige el área homogénea de tu manzana.',
  faltaAceptarPropuesta: 'Para usar la zona y la manzana de tu dibujo, primero acéptalas.',
  faltaCalle: 'Dinos a qué calle da el acceso principal de tu terreno.',
  faltaBanda: 'Elige cuál de los dos valores publicados para tu calle quieres usar.',
  fueraDeTabla: 'Esta manzana no aparece en las tablas 2027 de tu municipio. Elige otra o consulta a tu catastro municipal.',

  calleTitulo: '¿A qué calle da el acceso principal de tu terreno?',
  calleAyuda:
    'En tu manzana, el Decreto 386 publica un valor propio para algunas calles (banda de valor). Si el acceso principal de tu terreno da a una de ellas, ese valor se aplica a todo el terreno; si no, se usa el del área homogénea.',
  calleSugerida: ' (junto a tu dibujo)',
  calleOtra: 'A otra calle',
  bandaAmbiguaTitulo: 'El decreto publica dos valores para esta calle',
  bandaAmbigua:
    'En tu manzana, esta calle aparece en dos bandas con valores distintos y la regla no dice cuál aplica, así que no elegimos por ti. criterio: confirma con tu catastro municipal cuál corresponde a tu tramo de calle.',
  opcionBanda: (codigo: string, vus: string) => `Banda ${codigo} · ${vus}`,
  origenBanda: (codigos: string, calle: string) => `Banda ${codigos} · ${calle}`,
  origenArea: (cod: string, tipo: string) => `Área homogénea ${cod} (${tipo})`,
  ubicacionResultado: 'Ubicación',
  ubicacion: (zona: string, manzana: string) => `Zona ${zona}, manzana ${manzana}`,
  origenResultado: 'Valor de',

  resultado: 'Estimación aproximada',
  superficie: 'Superficie dibujada',
  valorUnitario: 'Valor unitario de suelo',
  estimacion: 'Estimación del suelo',
  fuente: (pagina: number) => `Decreto 386, tablas 2027, pág. ${pagina}`,
  pdfOficial: ' (PDF oficial, abre en otra pestaña)',
  avisoResultado:
    'Es una estimación aproximada, no tu valor catastral. Tu dibujo no es un levantamiento, y la estimación no aplica los factores de frente, fondo, forma, área, topografía, restricción ni posición, ni incluye construcciones.',
  criterioResultado:
    'criterio: estimar sin factores equivale a suponer que los siete valen 1.00000. Para un valor oficial acude al catastro de tu municipio.',

  ganchoTitulo: '¿Y cuánto vale en el mercado?',
  gancho: 'Tu terreno también tiene un valor comercial, distinto del catastral, y te lo piden al vender, donar o heredar. Pronto podrás compararlos aquí.',
  ganchoEnlace: 'Conoce el valor comercial',
  ganchoNota: 'Próximamente',
  instruccionesTitulo: 'Cómo dibujar tu terreno',
  instrucciones: [
    ['Elige la forma', 'Rectángulo si tu terreno es regular: marcas dos esquinas opuestas. Polígono si tiene más lados.'],
    ['Marca los vértices', 'Toca o haz clic en cada esquina, en orden, siguiendo el borde. Con teclado: mueve el mapa con las flechas y usa «Agregar vértice en la cruz».'],
    ['Cierra el polígono', 'Cuando marques el último vértice, usa «Cerrar polígono». Los lados no deben cruzarse.'],
    ['Basta la forma general', 'Es una estimación aproximada: no hace falta marcar cada detalle. El máximo es 50 vértices y 5 hectáreas.'],
    ['Un predio, una manzana', 'Dibuja solo lo que está dentro de una manzana. Si tu propiedad ocupa dos, son dos predios.'],
  ] as const,
  entendido: 'Entendido',

  creditos: 'Mapa: © colaboradores de OpenStreetMap (ODbL), Protomaps. Colonias: © colaboradores de OpenStreetMap (ODbL). Localidades y límites: INEGI, Marco Geoestadístico 2024.',
} as const;

/** Why the engine refused a drawing, said to the reader (section 3.6, «Validación del dibujo»). */
export const MOTIVO: Readonly<Record<MotivoRechazo, string>> = {
  'pocos-vertices': 'Tu dibujo necesita al menos 3 vértices distintos.',
  'lado-nulo': 'Dos vértices seguidos están en el mismo punto. Deshaz el último y márcalo de nuevo.',
  'se-cruza': 'Los lados de tu dibujo se cruzan. Bórralo y marca los vértices en orden, siguiendo el borde.',
  'fuera-de-zona': 'Un vértice quedó fuera del área que mide el piloto. Dibuja dentro del municipio.',
  'mayor-a-5-ha': 'Tu dibujo mide más de 5 hectáreas, el máximo del piloto, que es para lotes urbanos.',
  otro: 'No pudimos medir tu dibujo. Bórralo e inténtalo de nuevo.',
};
