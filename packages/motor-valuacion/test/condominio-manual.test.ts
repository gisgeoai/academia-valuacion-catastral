/**
 * The worked example of a mixed condominium printed in the Manual Catastral 2024, apartado
 * IV.4.3.4, págs. 67 to 73 of the Gaceta of 29-may-2024: 25 units, 20 in the vertical part and 5 in
 * the horizontal one, with seven common constructions.
 *
 * It is the only worked example of a condominium the Manual prints, and it is what settles which of
 * the two formulas of the indiviso operates in a mixed condominium (section 7.2).
 *
 * The engine reproduces exactly: the 25 indivisos, ΣTP, TC, the common land area of an apartment,
 * VCTP, the VCTC of an apartment, both private construction values and their total, and the whole
 * value of five of the seven common constructions. The figures that differ do so by cents, each for
 * a reason this file names: the published example is never corrected, and the difference is
 * documented in docs/reglas-valuacion.md section 5.1.
 */

import { describe, expect, it } from 'vitest';

import { toFixed } from '../src/decimal.ts';
import { factorEdad } from '../src/construccion.ts';
import { vidaUtilDeTipologia } from '../src/vida-util.ts';
import {
  indivisosPorValor,
  valorCondominio,
  type Condominio,
  type UnidadConstructiva,
  type UnidadPrivativa,
} from '../src/index.ts';

const VUS = '700';

/** HC1 at $2,560, 6 years old, good conservation, one level: FEC 0.94000 (40 years, CDA 0.01000). */
const DEPARTAMENTO: UnidadConstructiva = {
  cantidad: '72.00',
  unidad: 'M2',
  valorUnitarioConstruccion: '2560',
  tipologia: 'HC1',
  anios: 6,
  vidaUtilAnios: 40,
  conservacion: 'bueno',
  niveles: 1,
};

/** HE1 at $4,789, 6 years old, good conservation, one level: FEC 0.96574 (70 years, CDA 0.00571). */
const CASA: UnidadConstructiva = {
  cantidad: '98.00',
  unidad: 'M2',
  valorUnitarioConstruccion: '4789',
  tipologia: 'HE1',
  anios: 6,
  vidaUtilAnios: 70,
  conservacion: 'bueno',
  niveles: 1,
};

/**
 * The seven common constructions, each with the useful life that yields the factor the Manual
 * prints for it at six years of age, good conservation and one level.
 *
 * Six agree with the cuadro of RCAT art. 48 fr. I. **The cistern does not**: II1 has a useful life
 * of 40 years, which at six years gives 0.94000, and the Manual prints 0.88000, the factor of a
 * 20-year life. It is used here as printed, with 20 years, so the example can be reproduced; the
 * discrepancy is recorded in section 5.1 and the printed factor is not corrected.
 */
const COMUNES: readonly UnidadConstructiva[] = [
  { cantidad: '360', unidad: 'M2', valorUnitarioConstruccion: '2731', tipologia: 'II1', anios: 6, vidaUtilAnios: 20, conservacion: 'bueno', niveles: 1 },
  { cantidad: '151', unidad: 'M2', valorUnitarioConstruccion: '236', tipologia: 'EL2', anios: 6, vidaUtilAnios: 20, conservacion: 'bueno', niveles: 1 },
  { cantidad: '667', unidad: 'M2', valorUnitarioConstruccion: '176', tipologia: 'EL1', anios: 6, vidaUtilAnios: 15, conservacion: 'bueno', niveles: 1 },
  { cantidad: '193', unidad: 'M2', valorUnitarioConstruccion: '1033', tipologia: 'EC2', anios: 6, vidaUtilAnios: 20, conservacion: 'bueno', niveles: 1 },
  { cantidad: '21.8', unidad: 'M2', valorUnitarioConstruccion: '170', tipologia: 'EB1', anios: 6, vidaUtilAnios: 15, conservacion: 'bueno', niveles: 1 },
  { cantidad: '20', unidad: 'M2', valorUnitarioConstruccion: '2418', tipologia: 'IG2', anios: 6, vidaUtilAnios: 40, conservacion: 'bueno', niveles: 1 },
  { cantidad: '147', unidad: 'M2', valorUnitarioConstruccion: '2418', tipologia: 'IG2', anios: 6, vidaUtilAnios: 40, conservacion: 'bueno', niveles: 1 },
];

const DEPARTAMENTOS: readonly UnidadPrivativa[] = [
  '0101', '0102', '0103', '0104', '0201', '0202', '0203', '0204', '0301', '0302',
  '0303', '0304', '0401', '0402', '0403', '0404', '0501', '0502', '0503', '0504',
].map((clave) => ({
  identificador: `A${clave}`,
  parte: 'vertical' as const,
  construccionesPrivativas: [DEPARTAMENTO],
}));

const CASAS: readonly UnidadPrivativa[] = ['B', 'C', 'D', 'E', 'F'].map((edificio, i) => ({
  identificador: `${edificio}000${i + 1}`,
  parte: 'horizontal' as const,
  areaPrivativaTerrenoM2: '126.00',
  construccionesPrivativas: [CASA],
}));

const CONDOMINIO: Condominio = {
  modalidad: 'mixto',
  superficieTerrenoM2: '3824.80',
  unidades: [...DEPARTAMENTOS, ...CASAS],
  construccionesComunes: COMUNES,
};

const resultado = valorCondominio(CONDOMINIO, VUS);
if (!resultado.ok) {
  throw new Error(`the example of the Manual must appraise: ${resultado.error.codigo}`);
}
const valor = resultado.valor;
// Horizontal units come first (Manual IV.4.3.4 num. 2 fr. VIII), so a casa is unit 1 here.
const casa = valor.unidades[0];
const departamento = valor.unidades[5];
if (casa === undefined || departamento === undefined) throw new Error('25 units expected');

const pesos = (valores: readonly { toString(): string }[]): readonly string[] =>
  valores.map((valor_) => toFixed(valor_ as never, 2));

describe('the Manual example · indivisos (RCAT art. 63 fr. IV inciso c)', () => {
  it('computes 3.47826 % for each apartment and 6.08696 % for each house', () => {
    expect(toFixed(departamento.indiviso.porcentaje, 5)).toBe('3.47826');
    expect(toFixed(casa.indiviso.porcentaje, 5)).toBe('6.08696');
    expect(toFixed(departamento.indiviso.fraccion, 7)).toBe('0.0347826');
  });

  it('closes at exactly 100 %, as the printed table does', () => {
    expect(toFixed(valor.indivisos.suma, 5)).toBe('100.00000');
    expect(valor.indivisos.origen).toBe('autoridad-catastral');
  });

  // This is what the example settles. Every unit of this condominium has construction, so case III
  // of the Manual would divide CP by ΣCP and give 72 / 1,930 = 3.73057 % for an apartment. The
  // printed 3.47826 % is 72 / (630 + 1,440): the private land of the horizontal part plus the
  // private construction of the vertical part, which is the formula of the Reglamento.
  it('divides by ΣTP of the horizontal part plus ΣCP of the vertical part, not by ΣCP', () => {
    const delManual = valorCondominio(CONDOMINIO, VUS, { indivisoMixtoDelManual: true });
    expect(delManual.ok).toBe(true);
    if (!delManual.ok) return;

    const apartamento = delManual.valor.unidades.find((unidad) => unidad.parte === 'vertical');
    expect(toFixed(apartamento?.indiviso.porcentaje ?? valor.areaComunTerrenoM2, 5)).toBe('3.73057');
    expect(delManual.valor.avisos.map((aviso) => aviso.codigo)).toContain(
      'indiviso-mixto-del-manual',
    );
  });

  it('verifies the indivisos by value, as the authority may (PIN = VCU / ΣVCU x 100)', () => {
    const porValor = indivisosPorValor(valor.unidades);

    expect(porValor).toHaveLength(25);
    // By value a house weighs 7.75 %, more than its indiviso of 6.08696 % by area.
    expect(toFixed(porValor[0]?.porcentaje ?? valor.areaComunTerrenoM2, 5)).toBe('7.75062');
    expect(toFixed(porValor[5]?.porcentaje ?? valor.areaComunTerrenoM2, 5)).toBe('3.06235');
  });
});

describe('the Manual example · the factor of the cistern contradicts the cuadro', () => {
  // The example gives every common construction the year 1998, and six of the seven factors are
  // those of six years of age under the useful life the cuadro of RCAT art. 48 fr. I assigns to
  // their typology. The cistern's is not: at 40 years of useful life and six of age its factor is
  // 0.94000, and the Manual prints 0.88000, which is a 20-year life. One construction year cannot
  // produce both, so the printed row is not consistent with the other six.
  it('prints 0.88000 for II1, which has a useful life of 40 years', () => {
    const vida = vidaUtilDeTipologia('II1');

    expect(vida.ok).toBe(true);
    if (!vida.ok) return;
    expect(vida.vidaUtilAnios).toBe(40);
    expect(toFixed(factorEdad({ anios: 6, vidaUtilAnios: 40 }), 5)).toBe('0.94000');
    expect(toFixed(factorEdad({ anios: 6, vidaUtilAnios: 20 }), 5)).toBe('0.88000');
  });

  it('agrees with the cuadro on the six other common constructions', () => {
    const esperadas: readonly [string, number][] = [
      ['EL2', 20], ['EL1', 15], ['EC2', 20], ['EB1', 15], ['IG2', 40],
    ];

    for (const [tipologia, vidaUtilAnios] of esperadas) {
      const vida = vidaUtilDeTipologia(tipologia);
      expect(vida.ok).toBe(true);
      if (!vida.ok) continue;
      expect(vida.vidaUtilAnios).toBe(vidaUtilAnios);
    }
    // And the two private typologies of the example, HC1 and HE1.
    expect(vidaUtilDeTipologia('HC1')).toMatchObject({ vidaUtilAnios: 40 });
    expect(vidaUtilDeTipologia('HE1')).toMatchObject({ vidaUtilAnios: 70 });
  });
});

describe('the Manual example · surfaces', () => {
  it('derives TC = TT - ΣTP = 3,194.80 m2', () => {
    expect(toFixed(valor.superficieTerrenoM2, 2)).toBe('3824.80');
    expect(toFixed(valor.sumaAreasPrivativasTerrenoM2, 2)).toBe('630.00');
    expect(toFixed(valor.areaComunTerrenoM2, 2)).toBe('3194.80');
  });

  it('gives each apartment the 111.12 m2 of common land the table prints', () => {
    expect(toFixed(departamento.areaComunTerrenoM2, 2)).toBe('111.12');
  });

  // 3,194.80 x 6.08696 % = 194.46530, which is 194.47 rounded and 194.46 truncated. The Manual
  // prints **194.48**, which is neither: it is the figure that makes the column add up to exactly
  // 3,194.80 (20 x 111.12 + 5 x 194.48). So the printed example hands the residue of the rounding
  // to the houses. The engine computes each unit on its own and does not distribute a residue
  // nobody assigned: who absorbs it is pending num. 22, for a certified appraiser.
  it('computes each share of the common land on its own, leaving a residue of 5 cents', () => {
    expect(toFixed(casa.areaComunTerrenoM2, 2)).toBe('194.47');

    const suma = valor.unidades.reduce(
      (total, unidad) => total + Number(toFixed(unidad.areaComunTerrenoM2, 2)),
      0,
    );
    expect(suma.toFixed(2)).toBe('3194.75');
  });

  it('gives the apartments no private land area', () => {
    expect(toFixed(departamento.areaPrivativaTerrenoM2, 2)).toBe('0.00');
    expect(toFixed(casa.areaPrivativaTerrenoM2, 2)).toBe('126.00');
  });

  it('checks the identity CC = CT - ΣCP when the total construction is declared', () => {
    // 1,930.00 m2 of private construction and 1,559.80 m2 of common constructions.
    expect(toFixed(valor.areaComunConstruccionM2, 2)).toBe('1559.80');

    const conTotal = valorCondominio(
      { ...CONDOMINIO, superficieConstruccionTotalM2: '3489.80' },
      VUS,
    );
    expect(conTotal.ok).toBe(true);
  });
});

describe('the Manual example · cadastral values', () => {
  it('reproduces the land values of the printed table for an apartment', () => {
    expect(toFixed(departamento.valorTerrenoPrivativo, 2)).toBe('0.00');
    expect(toFixed(departamento.valorTerrenoComun, 2)).toBe('77784.00');
    expect(toFixed(departamento.valorTerreno, 2)).toBe('77784.00');
  });

  it('reproduces VCTP of a house, and its VCTC follows the 194.47 m2 above', () => {
    expect(toFixed(casa.valorTerrenoPrivativo, 2)).toBe('88200.00');
    // 194.47 x 700 = 136,129.00; the Manual prints 136,136.00, its 194.48 x 700.
    expect(toFixed(casa.valorTerrenoComun, 2)).toBe('136129.00');
    expect(toFixed(casa.valorTerreno, 2)).toBe('224329.00');
  });

  it('reproduces the private land sum of the table, $441,000.00', () => {
    const privativo = valor.unidades.reduce(
      (total, unidad) => total + Number(toFixed(unidad.valorTerrenoPrivativo, 2)),
      0,
    );
    expect(privativo.toFixed(2)).toBe('441000.00');
  });

  it('reproduces the private construction values, 173,260.80 and 453,243.14', () => {
    expect(toFixed(departamento.valorConstruccionPrivativa, 2)).toBe('173260.80');
    expect(toFixed(casa.valorConstruccionPrivativa, 2)).toBe('453243.14');

    const total = valor.unidades.reduce(
      (suma, unidad) => suma + Number(toFixed(unidad.valorConstruccionPrivativa, 2)),
      0,
    );
    expect(total.toFixed(2)).toBe('5731431.70');
  });

  it('reproduces the whole value of five of the seven common constructions', () => {
    const valores = pesos(valor.construccionesComunes.map((comun) => comun.valor));

    expect(valores[0]).toBe('865180.80'); // cisterna, with the printed factor of 0.88000
    expect(valores[1]).toBe('31359.68'); // andadores
    expect(valores[3]).toBe('175444.72'); // barda de tabique
    expect(valores[5]).toBe('45458.40'); // caseta de vigilancia
    expect(valores[6]).toBe('334119.24'); // salón de usos múltiples
  });

  // The Manual prints $98,606.93 for the parking and $3,112.97 for the chain-link wall. Both come
  // from multiplying by an applicable unit value that was **not** rounded to two decimals
  // (147.83648 and 142.79660), while the Manual's own table of private constructions does round it
  // (4,789 x 0.96574 = 4,624.93, x 98 = 453,243.14 exactly). The engine rounds every step to two
  // decimals (section 5), which gives 147.84 and 142.80.
  it('differs by pesos on the two common constructions the Manual did not round', () => {
    const valores = pesos(valor.construccionesComunes.map((comun) => comun.valor));

    expect(valores[2]).toBe('98609.28'); // the Manual prints 98,606.93
    expect(valores[4]).toBe('3113.04'); // the Manual prints 3,112.97
  });

  // The shares the Manual prints for an apartment are 30,093.23 · 1,090.77 · 3,429.80 · 6,102.42 ·
  // 108.28 · 1,581.16 · 11,621.54. Four of the seven match. The cistern's is 30,093.23769 exactly,
  // which the Manual truncates and the engine rounds (pending num. 1); the parking's follows the
  // peso above; the caseta and the salón match.
  it('shares out each common construction by indiviso', () => {
    const porUnidad = pesos(departamento.construccionesComunes);

    expect(porUnidad[0]).toBe('30093.24');
    expect(porUnidad[1]).toBe('1090.77');
    expect(porUnidad[2]).toBe('3429.89');
    expect(porUnidad[3]).toBe('6102.42');
    expect(porUnidad[4]).toBe('108.28');
    expect(porUnidad[5]).toBe('1581.16');
    expect(porUnidad[6]).toBe('11621.54');
  });

  // Printed: 54,027.20 and 305,072.00 for an apartment; 94,547.72 and 772,126.86 for a house. The
  // Manual itself prints 305,071.98 for apartment 2, which has exactly the same inputs as
  // apartment 1, so its own column is not self-consistent either (section 5.1).
  it('totals each unit within cents of the printed total', () => {
    expect(toFixed(departamento.valorConstruccionComun, 2)).toBe('54027.30');
    expect(toFixed(departamento.valorCatastral, 2)).toBe('305072.10');
    expect(toFixed(casa.valorConstruccionComun, 2)).toBe('94547.84');
    expect(toFixed(casa.valorCatastral, 2)).toBe('772119.98');
  });

  // Printed: $9,962,074.30. The difference of $32.40 is the sum of the three causes above.
  it('totals the condominium at $9,962,041.90, $32.40 from the printed sum', () => {
    expect(toFixed(valor.valorCatastralTotal, 2)).toBe('9962041.90');
  });

  it('values the 25 units, horizontal ones first', () => {
    expect(valor.unidades).toHaveLength(25);
    expect(valor.unidades.slice(0, 5).every((unidad) => unidad.parte === 'horizontal')).toBe(true);
    expect(valor.unidades.slice(5).every((unidad) => unidad.parte === 'vertical')).toBe(true);
    expect(valor.unidades[0]?.identificador).toBe('B0001');
    expect(valor.unidades[5]?.identificador).toBe('A0101');
  });
});

describe('the Manual example · the second form for the common areas', () => {
  // «La variación en los resultados es mínima, debido fundamentalmente al redondeo de las
  // superficies calculadas mediante el indiviso de cada unidad condominal» (Manual IV.4.3.4): here
  // $4.17 on $54,027.30, which is 0.008 %.
  it('values each share from its share of the area, within five pesos of the first form', () => {
    const porSuperficie = valorCondominio(CONDOMINIO, VUS, { areasComunesPorSuperficie: true });
    expect(porSuperficie.ok).toBe(true);
    if (!porSuperficie.ok) return;

    const unidad = porSuperficie.valor.unidades.find((u) => u.parte === 'vertical');
    expect(toFixed(unidad?.valorConstruccionComun ?? valor.valorCatastralTotal, 2)).toBe('54023.13');
    expect(porSuperficie.valor.avisos.map((aviso) => aviso.codigo)).toContain(
      'areas-comunes-por-superficie',
    );
  });
});
