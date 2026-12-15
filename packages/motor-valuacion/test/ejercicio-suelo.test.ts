/**
 * Step 3 of the parcel simulator, «suelo»: from the measures to the value of the land.
 *
 * The student writes each factor that is not 1.00000 by rule, the applicable factor, the applicable
 * unit value and the VCT. The engine gives the answer and names the rule each wrong figure broke.
 *
 * Every expected figure below is derived by hand from docs/reglas-valuacion.md sections 3.1, 3.4 and
 * 5 (Manual IV.4.1 and IV.4.1.1) with exact decimal arithmetic, and the derivation is in the comment.
 * The parcels P007, P010, P015 and P033 are the synthetic cases of data/synthetic/2027 with the lot
 * base and VUS the engine located for them in step 1.
 */

import { describe, expect, it } from 'vitest';

import {
  CAMPOS_SUELO,
  cambioPorcentual,
  evaluarSuelo,
  leerCifra,
  sueloEsperado,
  type CampoSuelo,
  type EvaluacionSuelo,
  type RespuestaSuelo,
  type SueloEsperado,
} from '../src/ejercicio-suelo.ts';
import { toText } from '../src/decimal.ts';
import type { Predio } from '../src/terreno.ts';

/** P033: esquinero, irregular, with a slope. The integrating case. */
const P033: Predio = {
  posicion: 'esquinero',
  forma: 'irregular',
  frenteM: '9.30',
  fondoM: '14.94',
  superficieM2: '169.51',
  areaInscritaM2: '138.94',
  alturaM: '2.14',
  loteBase: { fondoBaseM: '18.00', areaBaseM2: '180.00' },
};
const VUS_P033 = '1775.36';

/** P007: cabecero of 40 m on a base depth of 20 m. */
const P007: Predio = {
  posicion: 'cabecero',
  forma: 'regular',
  frenteM: '10.00',
  fondoM: '40.00',
  superficieM2: '400.00',
  loteBase: { fondoBaseM: '20.00', areaBaseM2: '200.00' },
};

/**
 * P010: interior. Its 2.06 m of «frontage» is the width of its passage, not a frontage on a street:
 * an interior parcel has none, which is why no factor of frontage applies to it.
 */
const P010: Predio = {
  posicion: 'interior',
  forma: 'regular',
  frenteM: '2.06',
  fondoM: '31.85',
  superficieM2: '609.00',
  loteBase: { fondoBaseM: '35.00', areaBaseM2: '700.00' },
};

/** P015: five demerits whose product falls below the floor. */
const P015: Predio = {
  posicion: 'intermedio',
  forma: 'irregular',
  frenteM: '2.05',
  fondoM: '77.48',
  superficieM2: '271.60',
  areaInscritaM2: '158.83',
  alturaM: '2.19',
  loteBase: { fondoBaseM: '26.00', areaBaseM2: '260.00' },
};

/** P005: deep and large; its product 0.6762880330 truncates to 0.67628 and rounds to 0.67629. */
const P005: Predio = {
  posicion: 'intermedio',
  forma: 'regular',
  frenteM: '33.40',
  fondoM: '40.32',
  superficieM2: '1346.69',
  loteBase: { fondoBaseM: '24.00', areaBaseM2: '480.00' },
};

const e033 = sueloEsperado(P033, VUS_P033);

/** The answer a student gets right: every editable factor and the three results, as the engine has them. */
function correcta(esperado: SueloEsperado): RespuestaSuelo {
  return {
    factores: Object.fromEntries(esperado.factores.filter((f) => f.dado === null && f.factor !== 'posicion').map((f) => [f.factor, f.valor])),
    posicion: esperado.posicion,
    factorAplicable: esperado.factorAplicable,
    valorUnitario: esperado.valorUnitarioAplicable,
    valorTerreno: esperado.valorTerreno,
  };
}

function con(esperado: SueloEsperado, cambios: Partial<Omit<RespuestaSuelo, 'factores'>> & { factores?: RespuestaSuelo['factores'] }): RespuestaSuelo {
  const base = correcta(esperado);
  return { ...base, ...cambios, factores: { ...base.factores, ...cambios.factores } };
}

const codigos = (r: EvaluacionSuelo) => r.errores.map((e) => [e.campo, e.codigo, e.contra]);
const SIN_NADA: EvaluacionSuelo = { avisos: [], errores: [], conTusValores: [] };

describe('sueloEsperado', () => {
  it('P033 (integrator): FI, FT and FP to write, the other four given by rule', () => {
    // FFe: 9.30 >= 3.50 -> 1.00000. FFo: 14.94 <= 18.00 -> 1.00000. FA: 169.51 <= 180.00 -> 1.00000.
    // FI = 0.50 + (138.94 / 2) / 169.51 = 0.9098283... -> 0.90983 (truncated 0.90982).
    // FT = 1.00 - (2.14 / 2) / 14.94 = 0.9283801... -> 0.92838 (truncating gives the same).
    // FP esquinero = 1.10. FR: no ruling -> 1.00000.
    expect(e033.factores.map((f) => [f.simbolo, f.valor, f.dado?.razon ?? null])).toEqual([
      ['FFe', '1.00000', 'frente-alcanza-el-minimo'],
      ['FFo', '1.00000', 'fondo-no-excede'],
      ['FI', '0.90983', null],
      ['FA', '1.00000', 'superficie-no-excede'],
      ['FT', '0.92838', null],
      ['FP', '1.10000', null],
      ['FR', '1.00000', 'sin-dictamen-de-restriccion'],
    ]);
    // 0.90983 x 0.92838 x 1.10 = 0.9291347729... -> 0.92913, above the floor.
    // 1775.36 x 0.92913 = 1649.5402368 -> 1649.54. VCT = 1649.54 x 169.51 = 279613.5254 -> 279613.53.
    expect(e033).toMatchObject({
      producto: '0.92913',
      pisoAplicado: false,
      factorAplicable: '0.92913',
      valorUnitarioSuelo: '1775.36',
      superficieM2: '169.51',
      valorUnitarioAplicable: '1649.54',
      valorTerreno: '279613.53',
    });
  });

  it('gives the inputs of each formula to write, never its result, and none for a given factor', () => {
    const porFactor = Object.fromEntries(e033.factores.map((f) => [f.factor, f]));
    expect(porFactor.irregularidad?.entradas).toEqual({ AI: '138.94', SP: '169.51' });
    expect(porFactor.topografia?.entradas).toEqual({ H: '2.14', Fo: '14.94' });
    // FP is chosen from the table, not computed: no inputs.
    expect(porFactor.posicion?.entradas).toBeNull();
    expect(porFactor.frente).toMatchObject({ entradas: null, minimo: null, truncado: null, empate: false, confusiones: [] });
    expect(porFactor.irregularidad).toMatchObject({ minimo: '0.50000', truncado: '0.90982', empate: false, confusiones: [] });
    // A truncation equal to the rounded value names no mistake.
    expect(porFactor.topografia?.truncado).toBeNull();
    expect(porFactor.posicion).toMatchObject({ minimo: null, truncado: null });
  });

  it('cites the rule of each factor and of each reason to give it', () => {
    const porFactor = Object.fromEntries(e033.factores.map((f) => [f.factor, f]));
    expect(porFactor.frente?.cita).toEqual({ fuente: 'Manual', referencia: 'IV.4.1.1 núm. 1' });
    expect(porFactor.restriccion?.cita).toEqual({ fuente: 'Manual', referencia: 'IV.4.1.1 núm. 7' });
    expect(porFactor.area?.dado?.cita).toEqual({ fuente: 'Manual', referencia: 'IV.4.1.1 núm. 4' });
    expect(porFactor.fondo?.dado?.cita).toEqual({ fuente: 'Manual', referencia: 'IV.4.1.1 núm. 2' });
  });

  it('cites the rule of each result, so that the page never writes a citation of its own', () => {
    // Manual IV.4.1, paso CUARTO: núm. 2 the product, núm. 3 the floor of 0.50000, núm. 4 the unit
    // value, núm. 5 the VCT. The Manual gives the VCT no decimals: two is the criterio of section 5.
    // The positions and their factors are the table of IV.4.1.1 núm. 6.
    const cuarto = (n: number) => ({ fuente: 'Manual', referencia: `IV.4.1, paso CUARTO, núm. ${n}` });
    expect(e033.citas).toEqual({
      producto: [cuarto(2)],
      piso: [cuarto(3)],
      unitario: [cuarto(4)],
      terreno: [cuarto(5), { fuente: 'criterio', referencia: 'docs/reglas-valuacion.md §5' }],
      posiciones: [{ fuente: 'Manual', referencia: 'IV.4.1.1 núm. 6' }],
    });
  });

  it('P007 (cabecero): FFo is 1.00000 with half of the depth, 20.00 m on a base of 20.00 m', () => {
    // FA = 0.70 + (200 / 400) x 0.30 = 0.85000. FP cabecero = 1.20. Product 1.02000.
    // 1471.00 x 1.02 = 1500.42. VCT = 1500.42 x 400.00 = 600168.00.
    const e = sueloEsperado(P007, '1471.00');
    expect(e.factores.map((f) => [f.simbolo, f.valor, f.dado?.razon ?? null])).toEqual([
      ['FFe', '1.00000', 'frente-alcanza-el-minimo'],
      ['FFo', '1.00000', 'mitad-del-fondo-no-excede'],
      ['FI', '1.00000', 'forma-regular'],
      ['FA', '0.85000', null],
      ['FT', '1.00000', 'a-nivel'],
      ['FP', '1.20000', null],
      ['FR', '1.00000', 'sin-dictamen-de-restriccion'],
    ]);
    expect(e).toMatchObject({ factorAplicable: '1.02000', valorUnitarioAplicable: '1500.42', valorTerreno: '600168.00' });
  });

  it('P010 (interior): only FP is written; the other six are 1.00000 by the final paragraph of num. 6', () => {
    // FP interior = 0.50 = product, not floored. 245.00 x 0.50 = 122.50. VCT = 122.50 x 609.00 = 74602.50.
    const e = sueloEsperado(P010, '245.00');
    const escritos = e.factores.filter((f) => f.dado === null).map((f) => f.simbolo);
    expect(escritos).toEqual(['FP']);
    for (const f of e.factores.filter((x) => x.dado !== null)) {
      expect(f.dado).toEqual({ razon: 'interior', cita: { fuente: 'Manual', referencia: 'IV.4.1.1 núm. 6, párrafo final' } });
      expect(f.valor).toBe('1.00000');
    }
    expect(e).toMatchObject({ producto: '0.50000', pisoAplicado: false, valorUnitarioAplicable: '122.50', valorTerreno: '74602.50' });
  });

  it('P015 (floor): the product 0.33165 is replaced by 0.50000', () => {
    // FFe = 2.05 / 3.50 = 0.58571. FFo = 0.60 + (26 / 77.48) x 0.40 = 0.73423. FI = 0.50 + 79.415 / 271.60
    // = 0.79240. FA = 0.70 + (260 / 271.60) x 0.30 = 0.98719. FT = 1 - 1.095 / 77.48 = 0.98587.
    // Product = 0.3316497... -> 0.33165 < 0.50000 -> 0.50000. 4360.00 x 0.50 = 2180.00; x 271.60 = 592088.00.
    const e = sueloEsperado(P015, '4360.00');
    expect(e.factores.map((f) => f.valor)).toEqual(['0.58571', '0.73423', '0.79240', '0.98719', '0.98587', '1.00000', '1.00000']);
    expect(e).toMatchObject({ producto: '0.33165', pisoAplicado: true, factorAplicable: '0.50000', valorUnitarioAplicable: '2180.00', valorTerreno: '592088.00' });
    // FP is never given, not even for an intermedio (design 2.1): the student chooses it.
    expect(e.factores[5]?.dado).toBeNull();
  });

  it('a parcel with no declared shape is regular (Manual IV.4.1.2 num. 1)', () => {
    const { forma: _, ...sinForma } = P007;
    expect(sueloEsperado(sinForma, '1471.00').factores[2]?.dado).toEqual({ razon: 'forma-regular', cita: { fuente: 'Manual', referencia: 'IV.4.1.1 núm. 3' } });
  });

  it('keeps the factor of depth the other reading of the position would give', () => {
    // Cabecero, 50 m on a base of 20 m: half is 25 m -> 0.60 + (20 / 25) x 0.40 = 0.92000;
    // the whole depth would give 0.60 + (20 / 50) x 0.40 = 0.76000.
    const cabecero = sueloEsperado({ ...P007, fondoM: '50.00', superficieM2: '500.00' }, '1000.00');
    expect(cabecero.factores[1]).toMatchObject({
      valor: '0.92000',
      entradas: { FoB: '20.00', Fo: '25.00' },
      confusiones: [{ codigo: 'fondo-completo-en-posicion', valores: ['0.76000'] }],
    });
    // Intermedio with the same depth: 0.76000, and half of it would give 0.92000.
    const intermedio = sueloEsperado({ ...P007, posicion: 'intermedio', fondoM: '50.00', superficieM2: '500.00' }, '1000.00');
    expect(intermedio.factores[1]).toMatchObject({ valor: '0.76000', confusiones: [{ codigo: 'mitad-del-fondo-sin-posicion', valores: ['0.92000'] }] });
  });

  it('gives FR only with a ruling, and FFe and FT their own inputs', () => {
    // FR = 0.50 + (61.24 / 2) / 105.58 = 0.7900170... -> 0.79002. FFe = 3.00 / 3.50 = 0.85714.
    const e = sueloEsperado(
      { ...P033, posicion: 'intermedio', forma: 'regular', frenteM: '3.00', alturaM: '0', superficieM2: '105.58', areaAprovechableM2: '61.24' },
      '100.00',
    );
    expect(e.factores.map((f) => [f.simbolo, f.valor, f.dado?.razon ?? null])).toEqual([
      ['FFe', '0.85714', null],
      ['FFo', '1.00000', 'fondo-no-excede'],
      ['FI', '1.00000', 'forma-regular'],
      ['FA', '1.00000', 'superficie-no-excede'],
      ['FT', '1.00000', 'a-nivel'],
      ['FP', '1.00000', null],
      ['FR', '0.79002', null],
    ]);
    expect(e.factores[0]?.entradas).toEqual({ Fe: '3.00' });
    expect(e.factores[6]?.entradas).toEqual({ AA: '61.24', SP: '105.58' });
  });

  it('a surface just above the base area is written even if its factor rounds to 1.00000', () => {
    // FA = 0.70 + (600.00 / 600.01) x 0.30 = 0.9999950... -> 1.00000, but the formula applies.
    const e = sueloEsperado({ ...P007, posicion: 'intermedio', fondoM: '20.00', superficieM2: '600.01', loteBase: { fondoBaseM: '20.00', areaBaseM2: '600.00' } }, '10.00');
    expect(e.factores[3]).toMatchObject({ valor: '1.00000', dado: null, entradas: { AB: '600.00', SP: '600.01' } });
  });
});

describe('sueloEsperado in other positions and edge figures', () => {
  it('P008 (manzanero): half of 70.80 m is 35.40 <= 40.00, FFo given; FA and FP to write', () => {
    // FA = 0.70 + (800 / 2350.56) x 0.30 = 0.8021033... -> 0.80210; x 1.30 = 1.04273.
    // 2608.00 x 1.04273 = 2719.43984 -> 2719.44; x 2350.56 = 6392206.89.
    const e = sueloEsperado(
      { posicion: 'manzanero', forma: 'regular', frenteM: '33.20', fondoM: '70.80', superficieM2: '2350.56', loteBase: { fondoBaseM: '40.00', areaBaseM2: '800.00' } },
      '2608.00',
    );
    expect(e.factores.map((f) => [f.simbolo, f.valor, f.dado?.razon ?? null])).toEqual([
      ['FFe', '1.00000', 'frente-alcanza-el-minimo'],
      ['FFo', '1.00000', 'mitad-del-fondo-no-excede'],
      ['FI', '1.00000', 'forma-regular'],
      ['FA', '0.80210', null],
      ['FT', '1.00000', 'a-nivel'],
      ['FP', '1.30000', null],
      ['FR', '1.00000', 'sin-dictamen-de-restriccion'],
    ]);
    expect(e).toMatchObject({ producto: '1.04273', valorUnitarioAplicable: '2719.44', valorTerreno: '6392206.89' });
  });

  it('P009 (frentes no contiguos): half of 42.00 m is 21.00 <= 30.00, FFo given', () => {
    // FA = 0.70 + (330 / 448.14) x 0.30 = 0.9209131... -> 0.92091; x 1.10 = 1.01300.
    // 1873.00 x 1.013 = 1897.349 -> 1897.35; x 448.14 = 850278.43.
    const e = sueloEsperado(
      { posicion: 'frentes-no-contiguos', forma: 'regular', frenteM: '10.67', fondoM: '42.00', superficieM2: '448.14', loteBase: { fondoBaseM: '30.00', areaBaseM2: '330.00' } },
      '1873.00',
    );
    expect(e.factores[1]?.dado?.razon).toBe('mitad-del-fondo-no-excede');
    expect(e).toMatchObject({ producto: '1.01300', valorUnitarioAplicable: '1897.35', valorTerreno: '850278.43' });
  });

  it('a symbolic VUS of $0.01 cannot leave the unit value at $0.00: the floor keeps it at 0.005 -> 0.01', () => {
    // Interior: 0.01 x 0.50 = 0.005, rounded half up to 0.01; VCT = 0.01 x 609.00 = 6.09.
    const e = sueloEsperado(P010, '0.01');
    expect(e).toMatchObject({ valorUnitarioAplicable: '0.01', valorTerreno: '6.09' });
  });

  it('half of a depth with odd centimetres is rounded to two decimals before the formula (criterio, section 5)', () => {
    // Cabecero of 40.01 m: half is 20.005 -> 20.01 m. FFo = 0.60 + (20 / 20.01) x 0.40 = 0.9998000... -> 0.99980.
    // Without that rounding it would be 0.60 + (20 / 20.005) x 0.40 = 0.99990.
    const e = sueloEsperado({ ...P007, fondoM: '40.01', superficieM2: '400.00' }, '1471.00');
    expect(e.factores[1]).toMatchObject({ valor: '0.99980', dado: null, entradas: { FoB: '20.00', Fo: '20.01' } });
  });
});

describe('the preview of the six positions', () => {
  const cifras = (e: SueloEsperado) =>
    e.vistaPrevia.map((v) => [v.posicion, v.factorPosicion, v.otrosFactores, v.cifras === null ? null : [v.cifras.producto, v.cifras.pisoAplicado, v.cifras.factorAplicable, v.cifras.valorUnitarioAplicable, v.cifras.valorTerreno]]);

  it('P033: the other six factors of the parcel with each FP of the table; interior excludes them', () => {
    // 0.90983 x 0.92838 = 0.8446681...; x FP, to five decimals; VUS 1775.36, SP 169.51.
    // interior: the other six are 1.00000 -> 0.50000; 887.68; 150470.64.
    // intermedio 0.84467 -> 1499.59 -> 254195.50. esquinero and frentes no contiguos 0.92913 -> 1649.54 -> 279613.53.
    // cabecero 1.01360 -> 1799.50 -> 305033.25. manzanero 1.09807 -> 1949.47 -> 330454.66.
    expect(cifras(e033)).toEqual([
      ['interior', '0.50000', 'excluidos-por-interior', ['0.50000', false, '0.50000', '887.68', '150470.64']],
      ['intermedio', '1.00000', 'del-predio', ['0.84467', false, '0.84467', '1499.59', '254195.50']],
      ['esquinero', '1.10000', 'del-predio', ['0.92913', false, '0.92913', '1649.54', '279613.53']],
      ['frentes-no-contiguos', '1.10000', 'del-predio', ['0.92913', false, '0.92913', '1649.54', '279613.53']],
      ['cabecero', '1.20000', 'del-predio', ['1.01360', false, '1.01360', '1799.50', '305033.25']],
      ['manzanero', '1.30000', 'del-predio', ['1.09807', false, '1.09807', '1949.47', '330454.66']],
    ]);
  });

  it('P015: every position stays under the floor except interior, which is exactly 0.50000', () => {
    // 0.58571 x 0.73423 x 0.79240 x 0.98719 x 0.98587 x FP: 1.00 -> 0.33165, 1.10 -> 0.36481, 1.20 -> 0.39798,
    // 1.30 -> 0.43114, all floored to 0.50000: 2180.00 and 592088.00 in every row.
    const e = sueloEsperado(P015, '4360.00');
    expect(e.vistaPrevia.map((v) => [v.posicion, v.cifras?.producto, v.cifras?.pisoAplicado, v.cifras?.valorTerreno])).toEqual([
      ['interior', '0.50000', false, '592088.00'],
      ['intermedio', '0.33165', true, '592088.00'],
      ['esquinero', '0.36481', true, '592088.00'],
      ['frentes-no-contiguos', '0.36481', true, '592088.00'],
      ['cabecero', '0.39798', true, '592088.00'],
      ['manzanero', '0.43114', true, '592088.00'],
    ]);
  });

  it('P010 (interior): only the interior row has figures; the others cannot be computed from its data', () => {
    // An interior parcel has no frontage on a street (its measure step shows none), so the factors a
    // non-interior position would need are not in the exercise.
    const e = sueloEsperado(P010, '245.00');
    expect(cifras(e)).toEqual([
      ['interior', '0.50000', 'excluidos-por-interior', ['0.50000', false, '0.50000', '122.50', '74602.50']],
      ['intermedio', '1.00000', 'no-calculables', null],
      ['esquinero', '1.10000', 'no-calculables', null],
      ['frentes-no-contiguos', '1.10000', 'no-calculables', null],
      ['cabecero', '1.20000', 'no-calculables', null],
      ['manzanero', '1.30000', 'no-calculables', null],
    ]);
  });

  const porcentajes = (e: SueloEsperado) => e.vistaPrevia.map((v) => [v.posicion, v.cambioPorcentual]);

  it('P001: each row carries its change of VCT against intermedio, in whole percent with sign', () => {
    // Python Decimal, (VCT / VCT intermedio - 1) x 100, rounded half away from zero to a whole percent:
    // 62900.00 / 125800.00 -> -50.0 -> -50; 138380.00 -> 10.0 -> +10; 150960.00 -> 20.0 -> +20; 163540.00 -> 30.0 -> +30.
    const P001: Predio = {
      posicion: 'intermedio',
      forma: 'regular',
      frenteM: '10.00',
      fondoM: '20.00',
      superficieM2: '200.00',
      loteBase: { fondoBaseM: '20.00', areaBaseM2: '200.00' },
    };
    expect(porcentajes(sueloEsperado(P001, '629.00'))).toEqual([
      ['interior', '-50'],
      ['intermedio', '0'],
      ['esquinero', '+10'],
      ['frentes-no-contiguos', '+10'],
      ['cabecero', '+20'],
      ['manzanero', '+30'],
    ]);
  });

  it('P006 (esquinero): the percent is on the rounded VCT, so the centavos leave it near but not on 10', () => {
    // VCT intermedio 169089.69. 84544.85 -> -49.99999704... -> -50; 185998.66 -> 10.00000059... -> +10;
    // 202907.63 -> 20.00000118... -> +20; 219816.60 -> 30.00000177... -> +30.
    const P006: Predio = {
      posicion: 'esquinero',
      forma: 'regular',
      frenteM: '9.81',
      fondoM: '10.66',
      superficieM2: '104.57',
      loteBase: { fondoBaseM: '13.00', areaBaseM2: '117.00' },
    };
    expect(porcentajes(sueloEsperado(P006, '1617.00'))).toEqual([
      ['interior', '-50'],
      ['intermedio', '0'],
      ['esquinero', '+10'],
      ['frentes-no-contiguos', '+10'],
      ['cabecero', '+20'],
      ['manzanero', '+30'],
    ]);
  });

  it('P007: interior drops the FA of 0.85000 too, so it is not -50 but -41', () => {
    // VCT intermedio 500140.00. 294200.00 -> -41.17647... -> -41; 550156.00 -> 10.00039988... -> +10;
    // 600168.00 -> 20.0 -> +20; 650184.00 -> 30.00039988... -> +30.
    expect(porcentajes(sueloEsperado(P007, '1471.00'))).toEqual([
      ['interior', '-41'],
      ['intermedio', '0'],
      ['esquinero', '+10'],
      ['frentes-no-contiguos', '+10'],
      ['cabecero', '+20'],
      ['manzanero', '+30'],
    ]);
  });

  it('P015: under the floor of 0.50000 every row gives the same VCT, so every change is 0 (expected)', () => {
    // 592088.00 / 592088.00 -> 0 in all six rows.
    expect(porcentajes(sueloEsperado(P015, '4360.00')).map(([, p]) => p)).toEqual(['0', '0', '0', '0', '0', '0']);
  });

  it('P033: the percents of the integrating case', () => {
    // VCT intermedio 254195.50. 150470.64 -> -40.80515194... -> -41; 279613.53 -> 9.99940203... -> +10;
    // 305033.25 -> 19.99946891... -> +20; 330454.66 -> 30.00020063... -> +30.
    expect(porcentajes(e033)).toEqual([
      ['interior', '-41'],
      ['intermedio', '0'],
      ['esquinero', '+10'],
      ['frentes-no-contiguos', '+10'],
      ['cabecero', '+20'],
      ['manzanero', '+30'],
    ]);
  });

  it('P010 (interior): with no intermedio figures there is nothing to compare against, so every row is null', () => {
    // The interior row has figures (74602.50) but no base: null too.
    expect(porcentajes(sueloEsperado(P010, '245.00')).map(([, p]) => p)).toEqual([null, null, null, null, null, null]);
  });

  it('a VCT of intermedio of 0.00 (symbolic VUS on a tiny lot) gives no percent: null in every row', () => {
    // VUS 0.01 x 1.00 = 0.01; x 0.40 m2 = 0.004 -> 0.00. Dividing by zero has no meaning.
    const diminuto: Predio = { ...P007, posicion: 'intermedio', fondoM: '20.00', superficieM2: '0.40' };
    const e = sueloEsperado(diminuto, '0.01');
    expect(e.vistaPrevia.find((v) => v.posicion === 'intermedio')?.cifras?.valorTerreno).toBe('0.00');
    expect(porcentajes(e).map(([, p]) => p)).toEqual([null, null, null, null, null, null]);
  });

  it('cambioPorcentual rounds a tie half away from zero and writes the sign', () => {
    // 201.00 / 200.00 -> +0.5 -> +1; 199.00 / 200.00 -> -0.5 -> -1; 200.80 -> +0.4 -> 0; 199.20 -> -0.4 -> 0 (no sign);
    // 301.00 -> +50.5 -> +51; 99.00 -> -50.5 -> -51; 0.00 -> -100.
    const base = '200.00';
    expect(['201.00', '199.00', '200.80', '199.20', '301.00', '99.00', '0.00', '200.00'].map((v) => cambioPorcentual(v, base))).toEqual([
      '+1', '-1', '0', '0', '+51', '-51', '-100', '0',
    ]);
    expect(cambioPorcentual('5.00', '0.00')).toBeNull();
  });

  it('the row of the parcel\'s own position is the expected answer', () => {
    for (const [predio, vus] of [[P033, VUS_P033], [P007, '1471.00'], [P010, '245.00'], [P015, '4360.00'], [P005, '1902.00']] as const) {
      const e = sueloEsperado(predio, vus);
      const propia = e.vistaPrevia.find((v) => v.posicion === predio.posicion);
      expect(propia?.cifras).toEqual({
        producto: e.producto,
        pisoAplicado: e.pisoAplicado,
        factorAplicable: e.factorAplicable,
        valorUnitarioAplicable: e.valorUnitarioAplicable,
        valorTerreno: e.valorTerreno,
      });
      expect(e.posicion).toBe(predio.posicion);
    }
  });
});

describe('leerCifra', () => {
  it('reads a point or a comma, and fewer decimals when exact', () => {
    expect(leerCifra('0.90983', 5)).toEqual({ ok: true, valor: expect.anything() });
    // A factor has no thousands: «1,000» is one with three decimals.
    const leidos = ['0,90983', '1.1', '1', ' 0.5 ', '1,000'].map((t) => leerCifra(t, 5));
    expect(leidos.map((l) => (l.ok ? toText(l.valor) : l.codigo))).toEqual(['0.90983', '1.1', '1', '0.5', '1']);
  });

  it('reads a comma as thousands and a point as decimals in pesos, as in es-MX: «1,775.50» is 1775.50', () => {
    const l = leerCifra('1,775.50', 2, { moneda: true });
    expect(l.ok && toText(l.valor)).toBe('1775.5');
    const conSigno = leerCifra('$1,775.50', 2, { moneda: true });
    expect(conSigno.ok && toText(conSigno.valor)).toBe('1775.5');
  });

  it('reads pesos with a sign and thousands separators', () => {
    const textos = ['$1,649.54', '$ 279,613.53', '279613.53', '1649,54', '1.649,54', '1,000,000', '1.000.000', '1,775', '$5', '12.345.678'];
    expect(textos.map((t) => leerCifra(t, 2, { moneda: true })).map((l) => (l.ok ? toText(l.valor) : l.codigo))).toEqual([
      '1649.54',
      '279613.53',
      '279613.53',
      '1649.54',
      '1649.54',
      '1000000',
      '1000000',
      '1775',
      '5',
      '12345678',
    ]);
    // A single «1.775» is a decimal point, as in es-MX: three decimals are too many for pesos.
    expect(leerCifra('1.775', 2, { moneda: true })).toEqual({ ok: false, codigo: 'demasiados-decimales' });
  });

  it('gives a notice, not a rule error, for empty text, text that is not a number, or too many decimals', () => {
    const casos: [string, number, boolean][] = [
      ['', 5, false],
      ['   ', 5, false],
      ['abc', 5, false],
      ['0.9a', 5, false],
      ['-0.5', 5, false],
      ['1.2.3', 5, false],
      ['$1.00', 5, false],
      ['0.909828', 5, false],
      ['1649.540', 2, true],
      ['1,64', 2, true],
      ['12,34,567', 2, true],
      ['$', 2, true],
      ['1$', 2, true],
      ['1,000.5x', 2, true],
      ['x1.000.000', 2, true],
      ['1.000.000x', 2, true],
    ];
    expect(casos.map(([t, d, moneda]) => leerCifra(t, d, { moneda }))).toEqual([
      { ok: false, codigo: 'vacio' },
      { ok: false, codigo: 'vacio' },
      { ok: false, codigo: 'no-es-numero' },
      { ok: false, codigo: 'no-es-numero' },
      { ok: false, codigo: 'no-es-numero' },
      { ok: false, codigo: 'no-es-numero' },
      { ok: false, codigo: 'no-es-numero' },
      { ok: false, codigo: 'demasiados-decimales' },
      { ok: false, codigo: 'demasiados-decimales' },
      { ok: true, valor: expect.anything() },
      { ok: false, codigo: 'no-es-numero' },
      { ok: false, codigo: 'no-es-numero' },
      { ok: false, codigo: 'no-es-numero' },
      { ok: false, codigo: 'no-es-numero' },
      { ok: false, codigo: 'no-es-numero' },
      { ok: false, codigo: 'no-es-numero' },
    ]);
  });
});

describe('evaluarSuelo', () => {
  it('the engine\'s own answer has no error, notice or mismatch', () => {
    for (const [predio, vus] of [[P033, VUS_P033], [P007, '1471.00'], [P010, '245.00'], [P015, '4360.00']] as const) {
      const e = sueloEsperado(predio, vus);
      expect(evaluarSuelo(correcta(e), e)).toEqual(SIN_NADA);
    }
  });

  it('accepts the same figures written with a comma, fewer decimals, a peso sign and thousands', () => {
    const r = con(e033, { factores: { irregularidad: '0,90983' }, valorUnitario: '$1,649.54', valorTerreno: '$ 279,613.53' });
    expect(evaluarSuelo(r, e033)).toEqual(SIN_NADA);
  });

  it('ignores what arrives for a given factor: the student cannot write it', () => {
    expect(evaluarSuelo(con(e033, { factores: { frente: '0.12345' } }), e033)).toEqual(SIN_NADA);
  });

  it('gives notices in the order of the fields, and evaluates nothing it cannot read', () => {
    const r = con(e033, { factores: { irregularidad: '' }, posicion: null, factorAplicable: '0.929134', valorTerreno: '1' });
    const ev = evaluarSuelo(r, e033);
    expect(ev.avisos).toEqual([
      { campo: 'irregularidad', codigo: 'vacio' },
      { campo: 'posicion', codigo: 'vacio' },
      { campo: 'factorAplicable', codigo: 'demasiados-decimales' },
    ]);
    expect(codigos(ev)).toEqual([['valorTerreno', 'terreno-incorrecto', 'valores-correctos']]);
  });

  it('a missing answer to a factor, the unit value or the VCT is a notice, and nothing after it cascades', () => {
    const r: RespuestaSuelo = { factores: {}, posicion: null, factorAplicable: e033.factorAplicable, valorUnitario: 'abc', valorTerreno: '' };
    const ev = evaluarSuelo(r, e033);
    expect(ev.avisos).toEqual([
      { campo: 'irregularidad', codigo: 'vacio' },
      { campo: 'topografia', codigo: 'vacio' },
      { campo: 'posicion', codigo: 'vacio' },
      { campo: 'valorUnitario', codigo: 'no-es-numero' },
      { campo: 'valorTerreno', codigo: 'vacio' },
    ]);
    expect(ev.errores).toEqual([]);
    // A VCT is still checked when the unit value cannot be read, against the correct one only.
    expect(codigos(evaluarSuelo({ ...r, valorTerreno: '1.00' }, e033))).toEqual([['valorTerreno', 'terreno-incorrecto', 'valores-correctos']]);
  });

  it('a factor or the applicable factor never carries a peso sign', () => {
    const ev = evaluarSuelo(con(e033, { factores: { topografia: '$0.92838' }, factorAplicable: '$0.92913' }), e033);
    expect(ev.avisos).toEqual([
      { campo: 'topografia', codigo: 'no-es-numero' },
      { campo: 'factorAplicable', codigo: 'no-es-numero' },
    ]);
  });

  it('lists the fields in the order of the screen', () => {
    expect(CAMPOS_SUELO).toEqual(['frente', 'fondo', 'irregularidad', 'area', 'topografia', 'posicion', 'restriccion', 'factorAplicable', 'valorUnitario', 'valorTerreno']);
  });

  describe('a factor', () => {
    const errorDe = (esperado: SueloEsperado, campo: CampoSuelo, texto: string) =>
      evaluarSuelo(con(esperado, { factores: { [campo]: texto } }), esperado).errores.find((x) => x.campo === campo);

    it('factor-fuera-de-formula: a value no specific mistake explains', () => {
      expect(errorDe(e033, 'irregularidad', '0.95000')).toEqual({
        campo: 'irregularidad',
        codigo: 'factor-fuera-de-formula',
        citas: [{ fuente: 'Manual', referencia: 'IV.4.1.1 núm. 3' }],
        contra: 'valores-correctos',
      });
    });

    it('factor-sin-redondeo: FI 0.9098283... cut to 0.90982 instead of rounded to 0.90983', () => {
      expect(errorDe(e033, 'irregularidad', '0.90982')).toEqual({
        campo: 'irregularidad',
        codigo: 'factor-sin-redondeo',
        citas: [
          { fuente: 'Manual', referencia: 'IV.4.1, paso CUARTO, núm. 1' }, { fuente: 'Manual', referencia: 'IV.4.1.1, encabezado' },
          // 0.9098283... is no tie at the sixth decimal: the criterio of the tie does not apply.
        ],
        contra: 'valores-correctos',
      });
    });

    it('fondo-completo-en-posicion: a cabecero of 50 m that compares the whole depth (0.76000, not 0.92000)', () => {
      const e = sueloEsperado({ ...P007, fondoM: '50.00', superficieM2: '500.00' }, '1000.00');
      expect(errorDe(e, 'fondo', '0.76')?.codigo).toBe('fondo-completo-en-posicion');
      expect(errorDe(e, 'fondo', '0.76')?.citas).toEqual([{ fuente: 'Manual', referencia: 'IV.4.1.1 núm. 2' }]);
    });

    it('mitad-del-fondo-sin-posicion: an intermedio of 50 m that compares half (0.92000, not 0.76000)', () => {
      const e = sueloEsperado({ ...P007, posicion: 'intermedio', fondoM: '50.00', superficieM2: '500.00' }, '1000.00');
      expect(errorDe(e, 'fondo', '0.92000')).toMatchObject({ codigo: 'mitad-del-fondo-sin-posicion', citas: [{ fuente: 'Manual', referencia: 'IV.4.1.1 núm. 2' }] });
      // An esquinero has no reduction either (Manual IV.4.1.1 num. 2): half of 30 m is 15 m <= 20 m -> 1.00000.
      const esquinero = sueloEsperado({ ...P007, posicion: 'esquinero', fondoM: '30.00', superficieM2: '300.00' }, '1000.00');
      expect(errorDe(esquinero, 'fondo', '1.00000')?.codigo).toBe('mitad-del-fondo-sin-posicion');
    });

    it('factor-bajo-su-minimo: 1.00 m of frontage gives 1.00 / 3.50 = 0.28571, below the floor of 0.50000', () => {
      const e = sueloEsperado({ ...P007, posicion: 'intermedio', frenteM: '1.00', fondoM: '20.00', superficieM2: '20.00' }, '1000.00');
      expect(e.factores[0]?.valor).toBe('0.50000');
      expect(errorDe(e, 'frente', '0.28571')).toMatchObject({ codigo: 'factor-bajo-su-minimo', citas: [{ fuente: 'Manual', referencia: 'IV.4.1.1 núm. 1' }] });
      // FFo of P015 below 0.60000 is the same mistake; exactly at the floor it is not below it.
      expect(errorDe(sueloEsperado(P015, '4360.00'), 'fondo', '0.59999')?.codigo).toBe('factor-bajo-su-minimo');
      expect(errorDe(sueloEsperado(P015, '4360.00'), 'fondo', '0.60000')?.codigo).toBe('factor-fuera-de-formula');
    });

    it('area-cociente-invertido: SP / AB instead of AB / SP, P007: 0.70 + (400 / 200) x 0.30 = 1.30000', () => {
      const e = sueloEsperado(P007, '1471.00');
      expect(errorDe(e, 'area', '1.30000')).toMatchObject({ codigo: 'area-cociente-invertido', citas: [{ fuente: 'Manual', referencia: 'IV.4.1.1 núm. 4' }] });
      // Rounded and cut are the same here: one figure.
      expect(e.factores[3]?.confusiones).toEqual([{ codigo: 'area-cociente-invertido', valores: ['1.30000'] }]);
      // Any other FA above 1.00000 is outside the formula, not a named mistake.
      expect(errorDe(e, 'area', '1.10000')?.codigo).toBe('factor-fuera-de-formula');
      expect(errorDe(e, 'area', '1.00000')?.codigo).toBe('factor-fuera-de-formula');
      expect(errorDe(e033, 'irregularidad', '1.20000')?.codigo).toBe('factor-fuera-de-formula');
    });

    it('area-cociente-invertido rounded or cut: 0.70 + (224.78 / 190.00) x 0.30 = 1.0549157... -> 1.05492 or 1.05491', () => {
      const e = sueloEsperado({ ...P007, posicion: 'intermedio', fondoM: '20.00', superficieM2: '224.78', loteBase: { fondoBaseM: '20.00', areaBaseM2: '190.00' } }, '100.00');
      expect(e.factores[3]?.confusiones).toEqual([{ codigo: 'area-cociente-invertido', valores: ['1.05492', '1.05491'] }]);
      expect(errorDe(e, 'area', '1.05492')?.codigo).toBe('area-cociente-invertido');
      expect(errorDe(e, 'area', '1.05491')?.codigo).toBe('area-cociente-invertido');
    });

    it('topografia-con-mitad-del-fondo: a manzanero takes half of the depth for FFo only, not for FT', () => {
      // Manzanero, Fo 40.00, H 4.00: FT = 1 - (4.00 / 2) / 40.00 = 0.95000; with half (20.00 m) 0.90000.
      const e = sueloEsperado({ ...P007, posicion: 'manzanero', alturaM: '4.00' }, '1471.00');
      expect(e.factores[4]).toMatchObject({ valor: '0.95000', confusiones: [{ codigo: 'topografia-con-mitad-del-fondo', valores: ['0.90000'] }] });
      expect(errorDe(e, 'topografia', '0.9')).toMatchObject({
        codigo: 'topografia-con-mitad-del-fondo',
        citas: [{ fuente: 'Manual', referencia: 'IV.4.1.1 núm. 5' }, { fuente: 'Manual', referencia: 'IV.4.1.1 núm. 2' }],
      });
      // An intermedio has no such confusion.
      expect(sueloEsperado({ ...P007, posicion: 'intermedio', alturaM: '4.00' }, '1471.00').factores[4]?.confusiones).toEqual([]);
    });

    it('FT under its floor: H 12.00 on 10.00 m gives 1 - 6 / 10 = 0.40000, floored to 0.50000', () => {
      const e = sueloEsperado({ ...P007, posicion: 'intermedio', fondoM: '10.00', superficieM2: '100.00', alturaM: '12.00' }, '100.00');
      expect(e.factores[4]?.valor).toBe('0.50000');
      expect(errorDe(e, 'topografia', '0.40000')).toMatchObject({ codigo: 'factor-bajo-su-minimo', citas: [{ fuente: 'Manual', referencia: 'IV.4.1.1 núm. 5' }] });
    });

    it('FR with no usable area (P014): 0.50000 is right, and below it is under the minimum of procedimiento núm. 4', () => {
      const e = sueloEsperado({ ...P007, posicion: 'intermedio', fondoM: '18.40', superficieM2: '189.52', areaAprovechableM2: '0.00' }, '1437.00');
      expect(e.factores[6]).toMatchObject({ valor: '0.50000', dado: null, entradas: { AA: '0.00', SP: '189.52' } });
      expect(errorDe(e, 'restriccion', '0.50000')).toBeUndefined();
      expect(errorDe(e, 'restriccion', '0')).toMatchObject({
        codigo: 'factor-bajo-su-minimo',
        citas: [{ fuente: 'Manual', referencia: 'IV.4.1.1 núm. 7, procedimiento núm. 4' }],
      });
    });

    it('cites the criterio of the tie only when the formula lands exactly on a 5 at the sixth decimal', () => {
      // FA with AB 3.00 and SP 160.00: 0.70 + (3 / 160) x 0.30 = 0.705625, exactly on a 5 at the sixth
      // decimal: rounds half up to 0.70563, cut 0.70562.
      const e = sueloEsperado({ ...P007, posicion: 'intermedio', fondoM: '1.00', superficieM2: '160.00', loteBase: { fondoBaseM: '1.00', areaBaseM2: '3.00' } }, '100.00');
      expect(e.factores[3]).toMatchObject({ valor: '0.70563', truncado: '0.70562', empate: true });
      expect(errorDe(e, 'area', '0.70562')?.citas).toEqual([
        { fuente: 'Manual', referencia: 'IV.4.1, paso CUARTO, núm. 1' },
        { fuente: 'Manual', referencia: 'IV.4.1.1, encabezado' },
        { fuente: 'criterio', referencia: 'docs/reglas-valuacion.md §5' },
      ]);
    });

    it('posicion-de-tabla: the chosen position is not the one of the parcel', () => {
      expect(evaluarSuelo(con(e033, { posicion: 'cabecero' }), e033).errores[0]).toEqual({
        campo: 'posicion',
        codigo: 'posicion-de-tabla',
        citas: [{ fuente: 'Manual', referencia: 'IV.4.1.1 núm. 6' }],
        contra: 'valores-correctos',
      });
      // P010: an interior parcel chosen as intermedio.
      const e = sueloEsperado(P010, '245.00');
      expect(codigos(evaluarSuelo(con(e, { posicion: 'intermedio' }), e))[0]).toEqual(['posicion', 'posicion-de-tabla', 'valores-correctos']);
    });

    it('frentes no contiguos for an esquinero is the wrong position, though both are 1.10', () => {
      const ev = evaluarSuelo(con(e033, { posicion: 'frentes-no-contiguos' }), e033);
      expect(codigos(ev)).toEqual([['posicion', 'posicion-de-tabla', 'valores-correctos']]);
      expect(ev.conTusValores).toEqual([]);
    });

    it('a text that arrives for FP among the factors is ignored: FP is chosen', () => {
      const r = con(e033, {});
      expect(evaluarSuelo({ ...r, factores: { ...r.factores, posicion: '9' } as RespuestaSuelo['factores'] }, e033)).toEqual(SIN_NADA);
    });

    it('the student\'s own product follows the chosen position', () => {
      // Chosen intermedio for P033: 0.90983 x 0.92838 x 1.00 = 0.84467; right with the student's choice.
      const intermedio = evaluarSuelo(con(e033, { posicion: 'intermedio', factorAplicable: '0.84467' }), e033);
      expect(codigos(intermedio)).toEqual([['posicion', 'posicion-de-tabla', 'valores-correctos']]);
      expect(intermedio.conTusValores).toEqual(['factorAplicable']);
      // Chosen interior: the other six are excluded (num. 6, final paragraph), so the product is 0.50000.
      const interior = evaluarSuelo(con(e033, { posicion: 'interior', factorAplicable: '0.50000' }), e033);
      expect(interior.conTusValores).toEqual(['factorAplicable']);
      // With interior chosen, a factor the student left unreadable does not matter: it is excluded.
      const sinLeer = evaluarSuelo(con(e033, { factores: { irregularidad: 'x' }, posicion: 'interior', factorAplicable: '0.50000' }), e033);
      expect(sinLeer.conTusValores).toEqual(['factorAplicable']);
      // 0.90983 x 0.92838 x 0.50 = 0.42233 is not the interior product: the other six do not count.
      expect(codigos(evaluarSuelo(con(e033, { posicion: 'interior', factorAplicable: '0.42233' }), e033))[1]).toEqual([
        'factorAplicable',
        'producto-incorrecto',
        'ambos',
      ]);
    });
  });

  describe('the applicable factor', () => {
    it('producto-incorrecto: neither the product of the correct factors nor of the student\'s', () => {
      const ev = evaluarSuelo(con(e033, { factorAplicable: '0.80000' }), e033);
      expect(ev.errores).toEqual([
        { campo: 'factorAplicable', codigo: 'producto-incorrecto', citas: [{ fuente: 'Manual', referencia: 'IV.4.1, paso CUARTO, núm. 2' }], contra: 'valores-correctos' },
      ]);
    });

    it('producto-sin-redondeo: P005, 0.6762880... cut to 0.67628', () => {
      // FFo = 0.60 + (24 / 40.32) x 0.40 = 0.83810; FA = 0.70 + (480 / 1346.69) x 0.30 = 0.80693.
      const e = sueloEsperado(P005, '1902.00');
      expect(e.factorAplicable).toBe('0.67629');
      expect(evaluarSuelo(con(e, { factorAplicable: '0.67628' }), e).errores).toEqual([
        {
          campo: 'factorAplicable',
          codigo: 'producto-sin-redondeo',
          citas: [{ fuente: 'Manual', referencia: 'IV.4.1, paso CUARTO, núm. 2' }],
          contra: 'valores-correctos',
        },
      ]);
    });

    it('falta-el-piso: P015 left at its product 0.33165, or at its truncation 0.33164', () => {
      const e = sueloEsperado(P015, '4360.00');
      for (const texto of ['0.33165', '0.33164']) {
        const ev = evaluarSuelo(con(e, { factorAplicable: texto }), e);
        expect(ev.errores).toEqual([
          { campo: 'factorAplicable', codigo: 'falta-el-piso', citas: [{ fuente: 'Manual', referencia: 'IV.4.1, paso CUARTO, núm. 3' }], contra: 'valores-correctos' },
        ]);
      }
      expect(codigos(evaluarSuelo(con(e, { factorAplicable: '0.40000' }), e))).toEqual([['factorAplicable', 'producto-incorrecto', 'valores-correctos']]);
    });

    it('piso-indebido: P033 raised to 0.50000 although its product is 0.92913', () => {
      expect(evaluarSuelo(con(e033, { factorAplicable: '0.5' }), e033).errores).toEqual([
        { campo: 'factorAplicable', codigo: 'piso-indebido', citas: [{ fuente: 'Manual', referencia: 'IV.4.1, paso CUARTO, núm. 3' }], contra: 'valores-correctos' },
      ]);
    });

    it('a product that rounds up to exactly 0.50000 is not below the floor: cutting it is producto-sin-redondeo', () => {
      // Correct: FFe = 1.00 / 3.50 -> 0.50000 (floor); FA = 0.70 + (200 / 400) x 0.30 = 0.85000; 0.42500 -> 0.50000.
      // The student's own: 0.50000 x 0.99999 = 0.499995 -> 0.50000 (rounded half up), cut 0.49999.
      const e = sueloEsperado({ ...P007, posicion: 'intermedio', frenteM: '1.00', fondoM: '20.00' }, '100.00');
      expect(e).toMatchObject({ producto: '0.42500', factorAplicable: '0.50000' });
      const ev = evaluarSuelo(con(e, { factores: { area: '0.99999' }, factorAplicable: '0.49999' }), e);
      expect(codigos(ev)).toEqual([
        ['area', 'factor-fuera-de-formula', 'valores-correctos'],
        ['factorAplicable', 'producto-sin-redondeo', 'tus-valores'],
      ]);
    });

    it('a product exactly at 0.50000 (P010) is not raised: 0.50000 is right', () => {
      const e = sueloEsperado(P010, '245.00');
      expect(evaluarSuelo(con(e, { factorAplicable: '0.50000' }), e)).toEqual(SIN_NADA);
    });

    it('does not cascade: a wrong factor and the right product of the student\'s own factors', () => {
      // With FI = 0.95000: 0.95 x 0.92838 x 1.10 = 0.9701571 -> 0.97016.
      // 1775.36 x 0.97016 = 1722.383... -> 1722.38; x 169.51 = 291,960.6338 -> 291960.63.
      const r = con(e033, { factores: { irregularidad: '0.95000' }, factorAplicable: '0.97016', valorUnitario: '1722.38', valorTerreno: '291960.63' });
      const ev = evaluarSuelo(r, e033);
      expect(codigos(ev)).toEqual([['irregularidad', 'factor-fuera-de-formula', 'valores-correctos']]);
      expect(ev.conTusValores).toEqual(['factorAplicable', 'valorUnitario', 'valorTerreno']);
    });

    it('names a mistake made on the student\'s own factors, and says so', () => {
      // Own factors of P033 with FI = 0.95000 give 0.97016; the floor cannot be wrong there, but
      // raising it is: 0.50000 is piso-indebido against both, the correct reference first.
      const r = con(e033, { factores: { irregularidad: '0.95000' }, factorAplicable: '0.50000' });
      expect(codigos(evaluarSuelo(r, e033))[1]).toEqual(['factorAplicable', 'piso-indebido', 'valores-correctos']);
      // P015 with FT = 0.99000 by mistake: 0.58571 x 0.73423 x 0.79240 x 0.98719 x 0.99000
      // = 0.3330390... -> 0.33304, below the floor. Leaving it there is falta-el-piso on the student's factors.
      const e = sueloEsperado(P015, '4360.00');
      const propio = evaluarSuelo(con(e, { factores: { topografia: '0.99000' }, factorAplicable: '0.33304' }), e);
      expect(codigos(propio)).toEqual([
        ['topografia', 'factor-fuera-de-formula', 'valores-correctos'],
        ['factorAplicable', 'falta-el-piso', 'tus-valores'],
      ]);
      const ambos = evaluarSuelo(con(e, { factores: { topografia: '0.99000' }, factorAplicable: '0.12345' }), e);
      expect(codigos(ambos)[1]).toEqual(['factorAplicable', 'producto-incorrecto', 'ambos']);
    });

    it('compares only with the correct factors while one of the student\'s cannot be read', () => {
      const ev = evaluarSuelo(con(e033, { factores: { irregularidad: 'x' }, factorAplicable: '0.12345' }), e033);
      expect(codigos(ev)).toEqual([['factorAplicable', 'producto-incorrecto', 'valores-correctos']]);
      const otro = evaluarSuelo(con(e033, { factores: { irregularidad: 'x' }, posicion: 'cabecero', factorAplicable: '0.12345' }), e033);
      expect(codigos(otro)).toEqual([
        ['posicion', 'posicion-de-tabla', 'valores-correctos'],
        ['factorAplicable', 'producto-incorrecto', 'valores-correctos'],
      ]);
    });
  });

  describe('the applicable unit value', () => {
    it('unitario-sin-factor: the VUS written as the applicable unit value', () => {
      const ev = evaluarSuelo(con(e033, { valorUnitario: '$1,775.36' }), e033);
      expect(ev.errores).toEqual([
        { campo: 'valorUnitario', codigo: 'unitario-sin-factor', citas: [{ fuente: 'Manual', referencia: 'IV.4.1, paso CUARTO, núm. 4' }], contra: 'valores-correctos' },
      ]);
    });

    it('unitario-sin-redondeo: 1001.00 x 0.85714 = 857.99714 cut to 857.99', () => {
      // Frontage 3.00 m: FFe = 3.00 / 3.50 = 0.85714, the only demerit.
      const e = sueloEsperado({ ...P007, posicion: 'intermedio', frenteM: '3.00', fondoM: '20.00', superficieM2: '60.00' }, '1001.00');
      expect(e.valorUnitarioAplicable).toBe('858.00');
      expect(codigos(evaluarSuelo(con(e, { valorUnitario: '857.99' }), e))).toEqual([['valorUnitario', 'unitario-sin-redondeo', 'valores-correctos']]);
      expect(evaluarSuelo(con(e, { valorUnitario: '857.99' }), e).errores[0]?.citas).toEqual([
        { fuente: 'Manual', referencia: 'IV.4.1, paso CUARTO, núm. 4' },
        // 857.99714 is no tie: rounding, not the criterio of the tie, decides it.
      ]);
    });

    it('unitario-incorrecto, and the student\'s own applicable factor is a reference too', () => {
      expect(evaluarSuelo(con(e033, { valorUnitario: '1000.00' }), e033).errores).toEqual([
        { campo: 'valorUnitario', codigo: 'unitario-incorrecto', citas: [{ fuente: 'Manual', referencia: 'IV.4.1, paso CUARTO, núm. 4' }], contra: 'valores-correctos' },
      ]);
      // With an applicable factor of 0.90000: 1775.36 x 0.90 = 1597.824 -> 1597.82 is right with it.
      const propio = evaluarSuelo(con(e033, { factorAplicable: '0.90000', valorUnitario: '1597.82', valorTerreno: '270846.46' }), e033);
      // 1597.82 x 169.51 = 270846.4682 -> 270846.47; 270846.46 is its truncation.
      expect(codigos(propio)).toEqual([
        ['factorAplicable', 'producto-incorrecto', 'valores-correctos'],
        ['valorTerreno', 'terreno-sin-redondeo', 'tus-valores'],
      ]);
      expect(propio.conTusValores).toEqual(['valorUnitario']);
      // 1597.83 is right with neither: a mistake against both.
      expect(codigos(evaluarSuelo(con(e033, { factorAplicable: '0.90000', valorUnitario: '1597.83' }), e033))[1]).toEqual([
        'valorUnitario',
        'unitario-incorrecto',
        'ambos',
      ]);
      // Truncating against the student's own factor: 1597.824 has nothing to cut at 2 decimals that
      // rounding does not; with 0.90001, 1775.36 x 0.90001 = 1597.8417... cut to 1597.84 is rounded too.
      // With 0.90003: 1597.877... -> rounds to 1597.88, cut 1597.87.
      expect(codigos(evaluarSuelo(con(e033, { factorAplicable: '0.90003', valorUnitario: '1597.87' }), e033))[1]).toEqual([
        'valorUnitario',
        'unitario-sin-redondeo',
        'tus-valores',
      ]);
    });
  });

  describe('more mistakes of the results', () => {
    it('unitario-sin-piso: P015, 4360.00 x 0.33165 = 1445.994 -> 1445.99, the product without its floor', () => {
      const e = sueloEsperado(P015, '4360.00');
      expect(evaluarSuelo(con(e, { valorUnitario: '1445.99' }), e).errores).toEqual([
        { campo: 'valorUnitario', codigo: 'unitario-sin-piso', citas: [{ fuente: 'Manual', referencia: 'IV.4.1, paso CUARTO, núm. 3' }], contra: 'valores-correctos' },
      ]);
      // Above the floor (P033) the same kind of figure is just wrong.
      expect(codigos(evaluarSuelo(con(e033, { valorUnitario: '1445.99' }), e033))).toEqual([['valorUnitario', 'unitario-incorrecto', 'valores-correctos']]);
    });

    it('terreno-con-unitario-sin-redondear: P033, 1775.36 x 0.92913 x 169.51 = 279613.5655... -> 279613.57 or .56', () => {
      for (const texto of ['279613.57', '279613.56']) {
        expect(evaluarSuelo(con(e033, { valorTerreno: texto }), e033).errores).toEqual([
          {
            campo: 'valorTerreno',
            codigo: 'terreno-con-unitario-sin-redondear',
            citas: [{ fuente: 'Manual', referencia: 'IV.4.1, paso CUARTO, núm. 4' }, { fuente: 'Manual', referencia: 'IV.4.1, paso CUARTO, núm. 5' }],
            contra: 'valores-correctos',
          },
        ]);
      }
    });

    it('terreno-con-unitario-sin-redondear also on the student\'s own applicable factor', () => {
      // Own factor 0.90000 and own unit 1597.82: 1775.36 x 0.90 x 169.51 = 270847.14624 -> 270847.15.
      const ev = evaluarSuelo(con(e033, { factorAplicable: '0.90000', valorUnitario: '1597.82', valorTerreno: '270847.15' }), e033);
      expect(codigos(ev)).toEqual([
        ['factorAplicable', 'producto-incorrecto', 'valores-correctos'],
        ['valorTerreno', 'terreno-con-unitario-sin-redondear', 'tus-valores'],
      ]);
    });

    it('with an applicable factor that cannot be read, the VCT is checked against the student\'s unit value only', () => {
      // Unit 1597.82 (own), factor unreadable: 1597.82 x 169.51 = 270846.4682 -> 270846.47 is right with it.
      const ev = evaluarSuelo(con(e033, { factorAplicable: 'x', valorUnitario: '1597.82', valorTerreno: '270846.47' }), e033);
      expect(ev.conTusValores).toEqual(['valorTerreno']);
      expect(codigos(evaluarSuelo(con(e033, { factorAplicable: 'x', valorUnitario: '1597.82', valorTerreno: '270847.15' }), e033))).toEqual([
        ['valorUnitario', 'unitario-incorrecto', 'valores-correctos'],
        ['valorTerreno', 'terreno-incorrecto', 'ambos'],
      ]);
    });

    it('the criterio of the tie is cited for a product or unit value exactly on a 5', () => {
      // Own FI 0.90985 and FT 1.00000: 0.90985 x 1.00000 x 1.10 = 1.000835, a tie -> 1.00084; cut 1.00083.
      const ev = evaluarSuelo(con(e033, { factores: { irregularidad: '0.90985', topografia: '1' }, factorAplicable: '1.00083' }), e033);
      expect(ev.errores[2]).toEqual({
        campo: 'factorAplicable',
        codigo: 'producto-sin-redondeo',
        citas: [{ fuente: 'Manual', referencia: 'IV.4.1, paso CUARTO, núm. 2' }, { fuente: 'criterio', referencia: 'docs/reglas-valuacion.md §5' }],
        contra: 'tus-valores',
      });
      // P007 with a VUS of 10.25: 10.25 x 1.02 = 10.455, a tie -> 10.46; cut 10.45.
      const e = sueloEsperado(P007, '10.25');
      expect(e.valorUnitarioAplicable).toBe('10.46');
      expect(evaluarSuelo(con(e, { valorUnitario: '10.45' }), e).errores[0]?.citas).toEqual([
        { fuente: 'Manual', referencia: 'IV.4.1, paso CUARTO, núm. 4' },
        { fuente: 'criterio', referencia: 'docs/reglas-valuacion.md §5' },
      ]);
    });
  });

  describe('the value of the land', () => {
    it('terreno-con-vus: 169.51 x 1775.36 = 300941.2736, rounded or cut', () => {
      for (const texto of ['300941.27', '$300,941.27']) {
        const ev = evaluarSuelo(con(e033, { valorTerreno: texto }), e033);
        expect(ev.errores).toEqual([
          { campo: 'valorTerreno', codigo: 'terreno-con-vus', citas: [{ fuente: 'Manual', referencia: 'IV.4.1, paso CUARTO, núm. 5' }], contra: 'valores-correctos' },
        ]);
      }
    });

    it('terreno-con-vus also when only the cut product matches: 169.51 x 1775.37 = 300942.9687', () => {
      const e = sueloEsperado(P033, '1775.37');
      for (const texto of ['300942.97', '300942.96']) {
        expect(codigos(evaluarSuelo(con(e, { valorTerreno: texto }), e))).toEqual([['valorTerreno', 'terreno-con-vus', 'valores-correctos']]);
      }
    });

    it('terreno-sin-redondeo: 279613.5254 cut to 279613.52', () => {
      expect(evaluarSuelo(con(e033, { valorTerreno: '279613.52' }), e033).errores).toEqual([
        {
          campo: 'valorTerreno',
          codigo: 'terreno-sin-redondeo',
          citas: [{ fuente: 'criterio', referencia: 'docs/reglas-valuacion.md §5' }],
          contra: 'valores-correctos',
        },
      ]);
    });

    it('terreno-incorrecto', () => {
      const ev = evaluarSuelo(con(e033, { valorTerreno: '279000.00' }), e033);
      expect(ev.errores).toEqual([
        { campo: 'valorTerreno', codigo: 'terreno-incorrecto', citas: [{ fuente: 'Manual', referencia: 'IV.4.1, paso CUARTO, núm. 5' }], contra: 'valores-correctos' },
      ]);
    });

    it('a VCT right with the student\'s own unit value does not cascade, and the VUS there is not terreno-con-vus', () => {
      // The student wrote the VUS as the unit value: the VCT 169.51 x 1775.36 = 300941.27 is right with it.
      const ev = evaluarSuelo(con(e033, { valorUnitario: '1775.36', valorTerreno: '300941.27' }), e033);
      expect(codigos(ev)).toEqual([['valorUnitario', 'unitario-sin-factor', 'valores-correctos']]);
      expect(ev.conTusValores).toEqual(['valorTerreno']);
    });

    it('a VUS that is the applicable unit value (factor 1.00000) is not a mistake', () => {
      // P001-like parcel with no demerit: 629.00 x 1.00000 = 629.00; VCT = 629.00 x 200.00 = 125800.00.
      const e = sueloEsperado({ ...P007, posicion: 'intermedio', fondoM: '20.00', superficieM2: '200.00' }, '629.00');
      expect(e.factores.filter((f) => f.dado === null).map((f) => f.simbolo)).toEqual(['FP']);
      expect(evaluarSuelo(con(e, {}), e)).toEqual(SIN_NADA);
      expect(codigos(evaluarSuelo(con(e, { valorUnitario: '629.01', valorTerreno: '125800.01' }), e))).toEqual([
        ['valorUnitario', 'unitario-incorrecto', 'valores-correctos'],
        ['valorTerreno', 'terreno-incorrecto', 'ambos'],
      ]);
    });
  });
});

/**
 * The choices of the three results (session 14): the page offers each result as a choice among the
 * figure of the rule and the figures of the named mistakes that apply to the parcel, never typed. A
 * mistake that lands on the figure of the rule, or on another choice, is left out.
 *
 * Every figure below is derived by hand with Python Decimal from the factors of the parcel
 * (exact product, VUS x factor, SP x unit value), not copied from the engine.
 */
describe('the choices of the three results', () => {
  const figuras = (opciones: readonly { valor: string; como: string }[]) => opciones.map((o) => [o.valor, o.como]);

  it('P033: the product 0.92913477294 rounds and truncates alike, so the applicable factor has one choice', () => {
    // FI 0.90983 x FT 0.92838 x FP 1.10 = 0.92913477294 -> rounded 0.92913, truncated 0.92913.
    // VUS x FA = 1775.36 x 0.92913 = 1649.5402368 -> 1649.54; truncated 1649.54 too; VUS alone 1775.36.
    // SP x VUA = 169.51 x 1649.54 = 279613.5254 -> 279613.53, truncated 279613.52;
    // SP x VUS = 300941.2736 -> 300941.27; SP x VUS x FA unrounded = 279613.565539968 -> 279613.57.
    const o = e033.opciones;
    expect(figuras(o.factorAplicable)).toEqual([['0.92913', 'regla']]);
    expect(figuras(o.valorUnitario)).toEqual([
      ['1649.54', 'regla'],
      ['1775.36', 'unitario-sin-factor'],
    ]);
    expect(figuras(o.valorTerreno)).toEqual([
      ['279613.52', 'terreno-sin-redondeo'],
      ['279613.53', 'regla'],
      ['279613.57', 'terreno-con-unitario-sin-redondear'],
      ['300941.27', 'terreno-con-vus'],
    ]);
  });

  it('P005: the product 0.676288033 truncates to 0.67628, a choice beside the rounded 0.67629', () => {
    // FFo 0.83810 x FA 0.80693 = 0.676288033 -> 0.67629; truncated 0.67628.
    // VUS x FA = 1902.00 x 0.67629 = 1286.30358 -> 1286.30, truncated 1286.30 (left out); VUS 1902.00.
    // SP x VUA = 1346.69 x 1286.30 = 1732247.347 -> 1732247.35, truncated 1732247.34;
    // SP x VUS = 2561404.38; SP x VUS x FA = 1732252.1681502 -> 1732252.17.
    const o = sueloEsperado(P005, '1902.00').opciones;
    expect(figuras(o.factorAplicable)).toEqual([
      ['0.67628', 'producto-sin-redondeo'],
      ['0.67629', 'regla'],
    ]);
    expect(figuras(o.valorUnitario)).toEqual([
      ['1286.30', 'regla'],
      ['1902.00', 'unitario-sin-factor'],
    ]);
    expect(figuras(o.valorTerreno)).toEqual([
      ['1732247.34', 'terreno-sin-redondeo'],
      ['1732247.35', 'regla'],
      ['1732252.17', 'terreno-con-unitario-sin-redondear'],
      ['2561404.38', 'terreno-con-vus'],
    ]);
  });

  it('P015 (floor): the product 0.33165 is the choice that forgets the floor, at the unit value too', () => {
    // Product 0.33164971610734... -> 0.33165 < 0.50000: the rule gives 0.50000 (CUARTO num. 3).
    // VUS x 0.50000 = 4360.00 x 0.5 = 2180.00; VUS x 0.33165 = 1445.994 -> 1445.99; VUS 4360.00.
    // SP x VUA = 271.60 x 2180.00 = 592088.00, exact: no truncated or unrounded choice; SP x VUS = 1184176.00.
    const o = sueloEsperado(P015, '4360.00').opciones;
    expect(figuras(o.factorAplicable)).toEqual([
      ['0.33165', 'falta-el-piso'],
      ['0.50000', 'regla'],
    ]);
    expect(figuras(o.valorUnitario)).toEqual([
      ['1445.99', 'unitario-sin-piso'],
      ['2180.00', 'regla'],
      ['4360.00', 'unitario-sin-factor'],
    ]);
    expect(figuras(o.valorTerreno)).toEqual([
      ['592088.00', 'regla'],
      ['1184176.00', 'terreno-con-vus'],
    ]);
  });

  it('P001: every factor is 1.00000, so each result has the one choice of the rule', () => {
    // Product 1.00000; VUS x 1 = 629.00 = VUS (left out); SP x VUA = 200.00 x 629.00 = 125800.00, exact.
    const P001: Predio = {
      posicion: 'intermedio',
      forma: 'regular',
      frenteM: '10.00',
      fondoM: '20.00',
      superficieM2: '200.00',
      loteBase: { fondoBaseM: '20.00', areaBaseM2: '200.00' },
    };
    const o = sueloEsperado(P001, '629.00').opciones;
    expect(figuras(o.factorAplicable)).toEqual([['1.00000', 'regla']]);
    expect(figuras(o.valorUnitario)).toEqual([['629.00', 'regla']]);
    expect(figuras(o.valorTerreno)).toEqual([['125800.00', 'regla']]);
  });

  it('each choice is what the evaluator says of it: no error for the rule, its own mistake otherwise', () => {
    const casos: [Predio, string][] = [
      [P033, VUS_P033],
      [P005, '1902.00'],
      [P015, '4360.00'],
      [P007, '1471.00'],
      [P010, '245.00'],
    ];
    const campos = ['factorAplicable', 'valorUnitario', 'valorTerreno'] as const;
    for (const [predio, vus] of casos) {
      const esperado = sueloEsperado(predio, vus);
      for (const campo of campos) {
        const valores = esperado.opciones[campo].map((o) => o.valor);
        expect(new Set(valores).size).toBe(valores.length);
        expect(valores.filter((v, i) => esperado.opciones[campo][i]?.como === 'regla')).toEqual([
          campo === 'factorAplicable' ? esperado.factorAplicable : campo === 'valorUnitario' ? esperado.valorUnitarioAplicable : esperado.valorTerreno,
        ]);
        for (const opcion of esperado.opciones[campo]) {
          const r = evaluarSuelo(con(esperado, { [campo]: opcion.valor }), esperado);
          expect(codigos(r)).toEqual(opcion.como === 'regla' ? [] : [[campo, opcion.como, 'valores-correctos']]);
        }
      }
    }
  });
});
