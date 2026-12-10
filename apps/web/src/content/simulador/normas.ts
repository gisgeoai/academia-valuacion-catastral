/**
 * The official texts each step of the simulator uses, with what each one settles in that step, in
 * plain words. References from docs/reglas-valuacion.md sections 3.1 and 3.2 (cotejadas). Owners:
 * vale-valuadora (references), ines-instruccional and tere-textos (wording). Draft of session 10.
 */

import type { ClaveNorma } from '../../lib/normas.ts';

export interface NormaDelPaso {
  readonly norma: ClaveNorma;
  readonly referencias: string;
  readonly paraQue: string;
}

export const NORMAS_PASO_MEDIR: readonly NormaDelPaso[] = [
  {
    norma: 'Manual',
    referencias: 'apartado IV.4.1.2, núms. 2 y 3',
    paraQue: 'Dice cómo se miden el frente y el fondo de un predio.',
  },
  {
    norma: 'Manual',
    referencias: 'apartado IV.4.1, paso TERCERO',
    paraQue: 'Pide tomar de la tabla el lote base del área: su frente, su fondo y su superficie.',
  },
  {
    norma: 'CFEM',
    referencias: 'art. 190',
    paraQue: 'Define el lote base como la referencia para comparar un predio con los de su área.',
  },
  {
    norma: 'Manual',
    referencias: 'apartado IV.4.1.1, núms. 1, 2, 4 y 6',
    paraQue: 'Dicen cuándo el frente, el fondo y la superficie bajan el valor, y por qué un predio interior no se compara.',
  },
];

export const NORMAS_PASO_UBICAR: readonly NormaDelPaso[] = [
  {
    norma: 'Manual',
    referencias: 'apartado IV.4.1, pasos PRIMERO y SEGUNDO',
    paraQue: 'Dice el orden: con la zona y la manzana se busca el área homogénea, y la banda si la calle del acceso tiene una.',
  },
  {
    norma: 'CFEM',
    referencias: 'arts. 187, 189 y 191',
    paraQue: 'Definen el área homogénea y la banda de valor, y que en esquina manda la calle del acceso principal.',
  },
  {
    norma: 'CFEM',
    referencias: 'art. 198 Bis',
    paraQue: 'Qué valor toma una manzana creada durante el año, que todavía no aparece en la tabla.',
  },
  {
    norma: 'Decreto386',
    referencias: 'tablas del municipio',
    paraQue: 'Es la tabla donde se buscan los renglones de la manzana y su valor por metro cuadrado.',
  },
];
