/**
 * The guide of each step of the simulator, in es-MX: ideas to understand it and its formulas in the
 * order they are applied. Teaching text only: no figure of a case and no result. The formulas are
 * those of the Manual Catastral (Gaceta del Gobierno, 29-may-2024), compared with its text on
 * 10-dic-2026, and guias.test.ts checks them against the engine. Owners: vale-valuadora (formulas and
 * citations), ines-instruccional and tere-textos (wording). Draft of session 11, pending their review.
 */

import type { Cita } from '../../../../../packages/motor-valuacion/src/ejercicio-ubicar.ts';

export const GUIA = {
  ideas: 'Ideas para entender este paso',
  formulas: 'Fórmulas de este paso, en orden',
  donde: 'Donde:',
  ruta: 'El cálculo en 5 pasos',
  rutaIntro: 'Cada paso usa lo que resolviste antes. Abre los que siguen para ver qué se hace y con qué fórmulas.',
  rutaDetenido: 'Así sigue el cálculo cuando sí hay un valor por metro cuadrado.',
  verGuia: 'Su guía está en el paso',
  sinPractica: 'aún sin práctica',
} as const;

export interface Idea {
  readonly titulo: string;
  readonly texto: string;
}

export interface Formula {
  readonly nombre: string;
  readonly expresion: string;
  readonly enPalabras: string;
  readonly cita: Cita;
}

/** Formulas that are solved together before going on to the next stage. */
export interface Etapa {
  readonly titulo: string;
  readonly formulas: readonly Formula[];
}

export interface GuiaDelPaso {
  readonly ideas: readonly Idea[];
  readonly etapas: readonly Etapa[];
}

export type NumeroDePaso = 1 | 2 | 3 | 4 | 5;

const manual = (referencia: string): Cita => ({ fuente: 'Manual', referencia });
const cfem = (referencia: string): Cita => ({ fuente: 'CFEM', referencia });

/** What each abbreviation means; the formulas take their «Donde» from here. */
export const SIMBOLOS: Readonly<Record<string, string>> = {
  VUS: 'valor unitario de suelo, en pesos por m²',
  Fe: 'frente del predio, en metros',
  Fo: 'fondo del predio, en metros',
  SP: 'superficie del predio, en m²',
  FeB: 'frente base del área, en metros',
  FoB: 'fondo base del área, en metros',
  AB: 'área base, en m²',
  AI: 'área inscrita: la parte regular del terreno, en m²',
  H: 'altura del desnivel respecto de la banqueta, en metros',
  AA: 'área aprovechable: la que queda sin restricción, en m²',
  FFe: 'factor de frente',
  FFo: 'factor de fondo',
  FI: 'factor de irregularidad',
  FA: 'factor de área',
  FT: 'factor de topografía',
  FP: 'factor de posición',
  FR: 'factor de restricción',
  VCT: 'valor catastral del terreno, en pesos',
  VUC: 'valor unitario de construcción, en pesos por unidad de medida',
  SC: 'superficie o cantidad construida, en la unidad que pide la tabla',
  ACI: 'años desde la construcción o la última remodelación',
  CDA: 'coeficiente de demérito anual: lo que baja el factor cada año',
  NN: 'número de niveles',
  FEC: 'factor de edad',
  FGC: 'factor de grado de conservación',
  FN: 'factor de número de niveles',
  VCC: 'valor catastral de la construcción, en pesos',
};

/** The abbreviations a formula uses on the right of its equals sign, in order and without repeating. */
export function simbolosDe(expresion: string): readonly string[] {
  const derecha = expresion.slice(expresion.indexOf('=') + 1);
  return [...new Set(derecha.match(/\p{L}+/gu) ?? [])].filter((s) => s in SIMBOLOS);
}

/**
 * What each step adds to the calculation, read from step 1 to step 5: the route of the case page.
 * `usa` names the earlier steps whose result it takes, so the order never goes backwards.
 */
export interface TramoDelCalculo {
  readonly paso: NumeroDePaso;
  readonly texto: string;
  readonly usa?: readonly NumeroDePaso[];
}

export const RUTA_DEL_CALCULO: readonly TramoDelCalculo[] = [
  { paso: 1, texto: 'Valor por m² del suelo, según la ubicación.' },
  { paso: 2, texto: 'Medidas del predio frente a su referencia.' },
  { paso: 3, texto: 'Valor del terreno = superficie × valor por m² × factores. Usa los pasos 1 y 2.', usa: [1, 2] },
  { paso: 4, texto: 'Valor de la construcción = cantidad construida × valor por unidad × factores.' },
  { paso: 5, texto: 'Valor catastral = terreno + construcción. Suma los pasos 3 y 4.', usa: [3, 4] },
];

export const GUIAS: Readonly<Record<NumeroDePaso, GuiaDelPaso>> = {
  1: {
    ideas: [
      {
        titulo: 'Empieza por la ubicación',
        texto: 'El valor por metro cuadrado no se inventa ni se negocia: se busca en una tabla oficial con la zona y la manzana del predio.',
      },
      {
        titulo: 'Piensa en una regla general y una excepción',
        texto: 'El área homogénea es la regla general para sus manzanas. La banda de valor es la excepción para un tramo de calle.',
      },
      {
        titulo: 'Manda la calle del acceso principal',
        texto: 'Aunque el predio toque varias calles, solo cuenta la de su entrada principal. Si esa calle tiene banda, su valor se usa para todo el terreno.',
      },
      {
        titulo: 'A veces no hay respuesta, y eso también es correcto',
        texto: 'Si la tabla no trae la manzana, o no deja claro cuál banda aplica, un buen valuador se detiene y pide el dato que falta.',
      },
    ],
    etapas: [
      {
        titulo: 'Buscar en la tabla',
        formulas: [
          {
            nombre: 'Encontrar el área',
            expresion: 'zona + manzana → área homogénea',
            enPalabras: 'Aquí el signo + no suma: junta dos datos de la clave catastral para encontrar el renglón.',
            cita: manual('IV.4.1, paso PRIMERO'),
          },
          {
            nombre: 'Revisar si hay banda',
            expresion: 'zona + manzana + calle del acceso → banda de valor',
            enPalabras: 'Si la calle del acceso principal tiene banda en esa manzana, se usa la banda. Si no, se queda el área.',
            cita: manual('IV.4.1, paso SEGUNDO'),
          },
        ],
      },
      {
        titulo: 'Tomar el valor',
        formulas: [
          {
            nombre: 'Valor unitario de suelo (VUS)',
            expresion: 'VUS = valor por m² del renglón encontrado',
            enPalabras: 'Se copia tal como está publicado. El paso 3 lo usa para calcular el valor del terreno.',
            cita: manual('IV.4.1, paso SEGUNDO'),
          },
        ],
      },
    ],
  },
  2: {
    ideas: [
      {
        titulo: 'El lote base es el predio de referencia',
        texto: 'Cada área tiene un lote típico, con su frente, su fondo y su superficie. El fondo y la superficie de tu predio se comparan con los de ese lote.',
      },
      {
        titulo: 'El frente tiene su propia regla',
        texto: 'No se compara con el lote base, sino con un mínimo fijo de 3.50 m, igual para todos los predios.',
      },
      {
        titulo: 'Igual a la referencia no baja',
        texto: 'El frente baja el valor cuando es menor que su mínimo. El fondo y la superficie, cuando son mayores que su base.',
      },
      {
        titulo: 'Baja el valor por metro, no siempre el total',
        texto: 'Un terreno más grande que el lote base puede valer menos por metro cuadrado y aun así valer más en total.',
      },
    ],
    etapas: [
      {
        titulo: 'Conocer la referencia',
        formulas: [
          {
            nombre: 'Área base (AB)',
            expresion: 'AB = FeB × FoB',
            enPalabras: 'La superficie del lote típico: su frente por su fondo. La tabla ya la trae calculada.',
            cita: manual('IV.4.1, paso TERCERO'),
          },
        ],
      },
      {
        titulo: 'Comparar cada medida',
        formulas: [
          {
            nombre: 'Frente',
            expresion: 'Fe < 3.50 m → baja el valor',
            enPalabras: 'Si el frente mide 3.50 m o más, no baja.',
            cita: manual('IV.4.1.1 núm. 1'),
          },
          {
            nombre: 'Fondo',
            expresion: 'Fo > FoB → baja el valor',
            enPalabras: 'Si el predio es cabecero, manzanero o con frentes no contiguos, se compara la mitad de su fondo: Fo ÷ 2.',
            cita: manual('IV.4.1.1 núm. 2'),
          },
          {
            nombre: 'Superficie',
            expresion: 'SP > AB → baja el valor',
            enPalabras: 'Si el predio mide lo mismo que el área base o menos, no baja.',
            cita: manual('IV.4.1.1 núm. 4'),
          },
        ],
      },
      {
        titulo: 'Revisar la excepción',
        formulas: [
          {
            nombre: 'Predio interior',
            expresion: 'sin acceso a la calle → no se compara',
            enPalabras: 'En un predio interior solo cuenta su posición. Las tres comparaciones quedan fuera.',
            cita: manual('IV.4.1.1 núm. 6, párrafo final'),
          },
        ],
      },
    ],
  },
  3: {
    ideas: [
      {
        titulo: 'Un factor es un ajuste',
        texto: 'El factor 1.00000 deja el valor igual. Uno menor lo baja y uno mayor lo sube. Por ejemplo, 0.90000 deja el 90\u00a0%.',
      },
      {
        titulo: 'Busca el patrón',
        texto: 'Cada factor compara el predio con una condición de referencia. Mientras más se aleja de ella, más baja, hasta un mínimo que fija el Manual.',
      },
      {
        titulo: 'Solo la posición puede subir el valor',
        texto: 'Un predio en esquina, cabecero, manzanero o con frentes no contiguos tiene un factor mayor que 1. Los otros seis factores nunca pasan de 1.',
      },
      {
        titulo: 'Los ajustes se multiplican, no se suman',
        texto: 'Cada factor actúa sobre lo que dejó el anterior. Por eso primero se calcula cada uno por separado y después se juntan.',
      },
    ],
    etapas: [
      {
        titulo: 'Calcular un factor por cada característica',
        formulas: [
          {
            nombre: 'Frente',
            expresion: 'FFe = Fe ÷ 3.50',
            enPalabras: 'Desde 3.50 m de frente vale 1.00000. Nunca baja de 0.50000.',
            cita: manual('IV.4.1.1 núm. 1'),
          },
          {
            nombre: 'Fondo',
            expresion: 'FFo = 0.60 + ((FoB ÷ Fo) × 0.40)',
            enPalabras:
              'Si el fondo no pasa del fondo base, vale 1.00000. Nunca baja de 0.60000. En predios cabeceros, manzaneros y con frentes no contiguos, Fo es la mitad del fondo.',
            cita: manual('IV.4.1.1 núm. 2'),
          },
          {
            nombre: 'Irregularidad',
            expresion: 'FI = 0.50 + ((AI ÷ 2) ÷ SP)',
            enPalabras: 'Un terreno de forma regular vale 1.00000. Nunca baja de 0.50000.',
            cita: manual('IV.4.1.1 núm. 3'),
          },
          {
            nombre: 'Área',
            expresion: 'FA = 0.70 + ((AB ÷ SP) × 0.30)',
            enPalabras: 'Si la superficie no pasa del área base, vale 1.00000. Nunca baja de 0.70000.',
            cita: manual('IV.4.1.1 núm. 4'),
          },
          {
            nombre: 'Topografía',
            expresion: 'FT = 1.00 − ((H ÷ 2) ÷ Fo)',
            enPalabras: 'Un terreno a nivel de la banqueta vale 1.00000. Nunca baja de 0.50000.',
            cita: manual('IV.4.1.1 núm. 5'),
          },
          {
            nombre: 'Posición',
            expresion: 'FP = factor de la tabla de posiciones',
            enPalabras:
              'Interior 0.50, intermedio 1.00, esquinero 1.10, frentes no contiguos 1.10, cabecero 1.20 y manzanero 1.30. Si es interior, los otros seis factores valen 1.00000.',
            cita: manual('IV.4.1.1 núm. 6'),
          },
          {
            nombre: 'Restricción',
            expresion: 'FR = 0.50 + ((AA ÷ 2) ÷ SP)',
            enPalabras: 'Solo se aplica con un documento oficial que limite el uso de una parte o de todo el terreno. Sin restricción, vale 1.00000.',
            cita: manual('IV.4.1.1 núm. 7'),
          },
        ],
      },
      {
        titulo: 'Juntar los factores',
        formulas: [
          {
            nombre: 'Factor aplicable del predio',
            expresion: 'factor del predio = FFe × FFo × FI × FA × FT × FP × FR',
            enPalabras: 'Se redondea a cinco decimales. Si el resultado es menor que 0.50000, se usa 0.50000.',
            cita: manual('IV.4.1, paso CUARTO'),
          },
        ],
      },
      {
        titulo: 'Llegar al valor del terreno',
        formulas: [
          {
            nombre: 'Valor por metro cuadrado ya ajustado',
            expresion: 'valor unitario aplicable = VUS × factor del predio',
            enPalabras: 'El valor de la tabla, ajustado a las características de este predio. Se redondea a dos decimales.',
            cita: manual('IV.4.1, paso CUARTO'),
          },
          {
            nombre: 'Valor catastral del terreno (VCT)',
            expresion: 'VCT = SP × valor unitario aplicable',
            enPalabras: 'Los metros cuadrados del predio por el valor ajustado de cada metro.',
            cita: manual('IV.4.1, paso CUARTO'),
          },
        ],
      },
    ],
  },
  4: {
    ideas: [
      {
        titulo: 'Es el mismo patrón que el terreno',
        texto: 'Se busca un valor en la tabla, se ajusta con factores y se multiplica por la cantidad. Cambian la tabla y los factores.',
      },
      {
        titulo: 'La tipología reemplaza a la ubicación',
        texto: 'El valor de la construcción depende de su uso, su clase y su categoría, no de la manzana. La tabla es la misma para todo el estado.',
      },
      {
        titulo: 'Cada construcción se valúa por separado',
        texto: 'Una casa, una bodega y una barda del mismo predio pueden tener tipologías distintas. Cada una lleva su cálculo y al final se suman.',
      },
      {
        titulo: 'El estado de conservación puede pesar más que la edad',
        texto: 'Si la construcción está en estado malo o ruinoso, la edad y los niveles ya no cuentan: solo se usa el factor de conservación.',
      },
    ],
    etapas: [
      {
        titulo: 'Buscar en la tabla',
        formulas: [
          {
            nombre: 'Valor unitario de construcción (VUC)',
            expresion: 'uso + clase + categoría → VUC',
            enPalabras: 'Los tres datos forman el código de la tipología, y con él se encuentra el valor. La tabla también dice si se mide en m², m³ o metros lineales.',
            cita: manual('IV.4.2, pasos PRIMERO a TERCERO'),
          },
        ],
      },
      {
        titulo: 'Calcular un factor por cada característica',
        formulas: [
          {
            nombre: 'Edad',
            expresion: 'FEC = 1.00 − (ACI × CDA)',
            enPalabras: 'Cada año baja un poco, según la vida útil de la tipología. Nunca baja de 0.60000.',
            cita: manual('IV.4.2.1 núm. 1'),
          },
          {
            nombre: 'Grado de conservación',
            expresion: 'FGC = factor de la tabla de conservación',
            enPalabras: 'Bueno 1.00000, normal 0.90000, regular 0.75000, malo 0.40000 y ruinoso 0.08000.',
            cita: manual('IV.4.2.1 núm. 2'),
          },
          {
            nombre: 'Número de niveles',
            expresion: 'FN = 1.00 + ((NN − 2) × 0.002)',
            enPalabras: 'Con uno o dos niveles vale 1.00000. Sube un poco a partir del tercero.',
            cita: manual('IV.4.2.1 núm. 3'),
          },
        ],
      },
      {
        titulo: 'Juntar los factores',
        formulas: [
          {
            nombre: 'Factor aplicable de la construcción',
            expresion: 'factor de la construcción = FEC × FGC × FN',
            enPalabras:
              'Se redondea a cinco decimales. Si es menor que 0.40000, se usa 0.40000, salvo en estado malo o ruinoso: ahí se usa directo el factor de conservación.',
            cita: manual('IV.4.2, paso QUINTO, y IV.4.2.1'),
          },
        ],
      },
      {
        titulo: 'Llegar al valor de las construcciones',
        formulas: [
          {
            nombre: 'Valor por unidad ya ajustado',
            expresion: 'valor unitario aplicable = VUC × factor de la construcción',
            enPalabras: 'Se redondea a dos decimales.',
            cita: manual('IV.4.2, paso QUINTO'),
          },
          {
            nombre: 'Valor de cada construcción',
            expresion: 'valor de una construcción = SC × valor unitario aplicable',
            enPalabras: 'La cantidad construida por el valor ajustado de cada unidad.',
            cita: manual('IV.4.2, paso QUINTO'),
          },
          {
            nombre: 'Valor catastral de la construcción (VCC)',
            expresion: 'VCC = suma del valor de cada construcción',
            enPalabras: 'Si el predio no tiene construcciones, esta parte no agrega nada.',
            cita: manual('IV.4.2, paso QUINTO'),
          },
        ],
      },
    ],
  },
  5: {
    ideas: [
      {
        titulo: 'Todo termina en una suma',
        texto: 'El valor catastral une dos cálculos independientes: el del terreno y el de las construcciones.',
      },
      {
        titulo: 'Lee el resultado al revés para revisarlo',
        texto: 'Desde el total puedes regresar a cada factor, cada medida y cada renglón de la tabla. Si algo no cuadra, así encuentras en qué paso está.',
      },
      {
        titulo: 'El valor catastral no es el impuesto predial',
        texto: 'El impuesto se calcula después, con una tarifa que usa el valor catastral como base.',
      },
    ],
    etapas: [
      {
        titulo: 'Reunir los dos valores',
        formulas: [
          {
            nombre: 'Terreno, en una sola fórmula',
            expresion: 'VCT = SP × VUS × (FFe × FFo × FI × FA × FT × FP × FR)',
            enPalabras: 'Resume los pasos 1, 2 y 3. Al calcular se respetan los redondeos y los mínimos del paso 3.',
            cita: cfem('art. 199'),
          },
          {
            nombre: 'Construcción, en una sola fórmula',
            expresion: 'VCC = SC × VUC × (FEC × FGC × FN)',
            enPalabras: 'Resume el paso 4. Se aplica a cada construcción y se suman los resultados.',
            cita: cfem('art. 200'),
          },
        ],
      },
      {
        titulo: 'Sumar',
        formulas: [
          {
            nombre: 'Valor catastral',
            expresion: 'valor catastral = VCT + VCC',
            enPalabras: 'El resultado va en pesos con centavos.',
            cita: cfem('art. 198'),
          },
        ],
      },
    ],
  },
};
