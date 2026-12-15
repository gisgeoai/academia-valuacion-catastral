import { describe, expect, it } from 'vitest';
import { decimal, toFixed, toText } from '../src/decimal.ts';
import {
  factorArea,
  factorFondo,
  factorFrente,
  factorIrregularidad,
  factorPosicion,
  factorRestriccion,
  factorTopografia,
  factoresTerreno,
  formulaArea,
  formulaFondo,
  formulaFrente,
  formulaIrregularidad,
  formulaRestriccion,
  formulaTopografia,
  MINIMO_DEL_FACTOR,
  valorConFactores,
  valorTerreno,
  type PosicionEnManzana,
  type Predio,
} from '../src/index.ts';

// Every expected value below comes from the formulas and the rounding of
// docs/reglas-valuacion.md sections 3.4 and 5 (Manual Catastral 2024, apartado IV.4.1.1), computed
// with exact decimal arithmetic. Where the Manual prints a different digit, section 5.1 of that
// document lists the case and the test says so: the engine follows the formula and the text,
// not the printed digit.

const loteBase = { fondoBaseM: '25.00', areaBaseM2: '200.00' } as const;

/** Predio intermedio, regular, a nivel, sin restricción: the complete example of section 9.1. */
const intermedio: Predio = {
  superficieM2: '250.00',
  frenteM: '8.00',
  fondoM: '31.25',
  posicion: 'intermedio',
  loteBase,
};

describe('factorFrente (FFe = Fe / 3.50)', () => {
  it('is 1.00000 from 3.50 m up', () => {
    expect(toFixed(factorFrente('3.50'), 5)).toBe('1.00000');
    expect(toFixed(factorFrente('8.00'), 5)).toBe('1.00000');
  });

  it('is 0.50000 from 0.01 m to 1.75 m', () => {
    expect(toFixed(factorFrente('0.01'), 5)).toBe('0.50000');
    expect(toFixed(factorFrente('1.75'), 5)).toBe('0.50000');
  });

  it.each([
    ['2.00', '0.57143'],
    ['2.42', '0.69143'],
    ['2.80', '0.80000'],
    ['2.90', '0.82857'],
    ['3.00', '0.85714'],
  ])('demerits a narrow frontage: %s m -> %s', (frente, expected) => {
    expect(toFixed(factorFrente(frente), 5)).toBe(expected);
  });

  it.each([
    ['1.80', '0.51429', '0.51428'],
    ['2.25', '0.64286', '0.64285'],
    ['2.50', '0.71429', '0.71428'],
  ])('rounds %s m to %s, where the Manual prints %s (section 5.1)', (frente, expected) => {
    expect(toFixed(factorFrente(frente), 5)).toBe(expected);
  });

  it('rejects a frontage that is not a positive measurement', () => {
    expect(() => factorFrente('0')).toThrow(RangeError);
    expect(() => factorFrente('-3.50')).toThrow(RangeError);
  });
});

describe('factorFondo (FFo = 0.60 + ((FoB / Fo) × 0.40))', () => {
  it('is 1.00000 when the depth does not exceed the base depth', () => {
    expect(toFixed(factorFondo({ fondoM: '25.00', fondoBaseM: '25.00', posicion: 'intermedio' }), 5)).toBe('1.00000');
    expect(toFixed(factorFondo({ fondoM: '10.00', fondoBaseM: '25.00', posicion: 'intermedio' }), 5)).toBe('1.00000');
  });

  it('matches the example of the Manual: Fo 45.73, FoB 35.00 -> 0.90614', () => {
    expect(toFixed(factorFondo({ fondoM: '45.73', fondoBaseM: '35.00', posicion: 'intermedio' }), 5)).toBe('0.90614');
  });

  it('gives 0.72628 for Fo 63.35 and FoB 20.00, where the Manual prints 0.72623 (section 5.1)', () => {
    expect(toFixed(factorFondo({ fondoM: '63.35', fondoBaseM: '20.00', posicion: 'intermedio' }), 5)).toBe('0.72628');
  });

  it.each([
    ['cabecero'],
    ['manzanero'],
    ['frentes-no-contiguos'],
  ] as const)('uses half of the depth for a %s', (posicion) => {
    // Fo 50.00 halved is 25.00, the base depth, so the factor is 1.00000.
    expect(toFixed(factorFondo({ fondoM: '50.00', fondoBaseM: '25.00', posicion }), 5)).toBe('1.00000');
    expect(toFixed(factorFondo({ fondoM: '50.00', fondoBaseM: '20.00', posicion }), 5)).toBe('0.92000');
  });

  it('does not halve the depth for a corner lot', () => {
    expect(toFixed(factorFondo({ fondoM: '50.00', fondoBaseM: '25.00', posicion: 'esquinero' }), 5)).toBe('0.80000');
  });

  it('never goes below 0.60000', () => {
    const factor = factorFondo({ fondoM: '9999.00', fondoBaseM: '7.00', posicion: 'intermedio' });
    expect(toFixed(factor, 5) >= '0.60000').toBe(true);
  });

  it('rejects measurements that are not positive', () => {
    expect(() => factorFondo({ fondoM: '0', fondoBaseM: '25.00', posicion: 'intermedio' })).toThrow(RangeError);
    expect(() => factorFondo({ fondoM: '25.00', fondoBaseM: '0', posicion: 'intermedio' })).toThrow(RangeError);
  });
});

describe('factorIrregularidad (FI = 0.50 + ((AI / 2) / SP))', () => {
  it('is 1.00000 for a regular shape, whatever the inscribed area', () => {
    expect(toFixed(factorIrregularidad({ superficieM2: '465.00', forma: 'regular' }), 5)).toBe('1.00000');
  });

  it.each([
    ['465.00', '403.50', '0.93387'],
    ['829.45', '509.30', '0.80701'],
  ])('matches the Manual: SP %s, AI %s -> %s', (superficieM2, areaInscritaM2, expected) => {
    expect(toFixed(factorIrregularidad({ superficieM2, areaInscritaM2, forma: 'irregular' }), 5)).toBe(expected);
  });

  it.each([
    ['551.70', '473.60', '0.92922', '0.92921'],
    ['3728.45', '74.55', '0.51000', '0.50999'],
  ])('rounds SP %s, AI %s to %s, where the Manual prints %s (section 5.1)',
    (superficieM2, areaInscritaM2, expected) => {
      expect(toFixed(factorIrregularidad({ superficieM2, areaInscritaM2, forma: 'irregular' }), 5)).toBe(expected);
    });

  it('needs the inscribed area when the shape is irregular', () => {
    expect(() => factorIrregularidad({ superficieM2: '465.00', forma: 'irregular' })).toThrow(RangeError);
  });

  it('rejects an inscribed area that is not smaller than the plot', () => {
    expect(() => factorIrregularidad({ superficieM2: '465.00', areaInscritaM2: '465.00', forma: 'irregular' }))
      .toThrow(RangeError);
  });
});

describe('factorArea (FA = 0.70 + ((AB / SP) × 0.30))', () => {
  it('is 1.00000 when the plot does not exceed the base area', () => {
    expect(toFixed(factorArea({ superficieM2: '200.00', areaBaseM2: '200.00' }), 5)).toBe('1.00000');
    expect(toFixed(factorArea({ superficieM2: '805.50', areaBaseM2: '900.00' }), 5)).toBe('1.00000');
  });

  it.each([
    ['4826.74', '1000.00', '0.76215'],
    ['250.00', '200.00', '0.94000'],
  ])('demerits a large plot: SP %s, AB %s -> %s', (superficieM2, areaBaseM2, expected) => {
    expect(toFixed(factorArea({ superficieM2, areaBaseM2 }), 5)).toBe(expected);
  });

  it('gives 0.71520 for SP 197,418.55 and AB 10,000.00, where the Manual prints 0.71519 (section 5.1)', () => {
    expect(toFixed(factorArea({ superficieM2: '197418.55', areaBaseM2: '10000.00' }), 5)).toBe('0.71520');
  });
});

describe('factorTopografia (FT = 1.00 − ((H / 2) / Fo))', () => {
  it('is 1.00000 for a plot at street level', () => {
    expect(toFixed(factorTopografia({ fondoM: '56.87' }), 5)).toBe('1.00000');
    expect(toFixed(factorTopografia({ fondoM: '56.87', alturaM: '0' }), 5)).toBe('1.00000');
  });

  it.each([
    ['23.42', '4.50', '0.90393'],
    ['80.00', '3.30', '0.97938'],
    ['22.90', '6.55', '0.85699'],
  ])('matches the Manual: Fo %s, H %s -> %s', (fondoM, alturaM, expected) => {
    expect(toFixed(factorTopografia({ fondoM, alturaM }), 5)).toBe(expected);
  });

  it('gives 0.96940 for Fo 56.87 and H 3.48, where the Manual prints 0.96941 (section 5.1)', () => {
    expect(toFixed(factorTopografia({ fondoM: '56.87', alturaM: '3.48' }), 5)).toBe('0.96940');
  });

  it('never goes below 0.50000', () => {
    expect(toFixed(factorTopografia({ fondoM: '10.00', alturaM: '40.00' }), 5)).toBe('0.50000');
  });

  it('rejects a negative height', () => {
    expect(() => factorTopografia({ fondoM: '56.87', alturaM: '-3.48' })).toThrow(RangeError);
  });
});

describe('factorPosicion (table of IV.4.1.1 num. 6)', () => {
  it.each([
    ['interior', '0.50000'],
    ['intermedio', '1.00000'],
    ['esquinero', '1.10000'],
    ['frentes-no-contiguos', '1.10000'],
    ['cabecero', '1.20000'],
    ['manzanero', '1.30000'],
  ] as const)('%s -> %s', (posicion, expected) => {
    expect(toFixed(factorPosicion(posicion), 5)).toBe(expected);
  });

  it('rejects a position that is not in the table', () => {
    expect(() => factorPosicion('orilla' as PosicionEnManzana)).toThrow(RangeError);
  });
});

describe('factorRestriccion (FR = 0.50 + ((AA / 2) / SP))', () => {
  it('is 1.00000 without an official restriction ruling', () => {
    expect(toFixed(factorRestriccion({ superficieM2: '465.00' }), 5)).toBe('1.00000');
  });

  it.each([
    ['465.00', '306.00', '0.82903'],
    ['854.40', '166.00', '0.59714'],
  ])('matches the Manual: SP %s, AA %s -> %s', (superficieM2, areaAprovechableM2, expected) => {
    expect(toFixed(factorRestriccion({ superficieM2, areaAprovechableM2 }), 5)).toBe(expected);
  });

  it('is 0.50000 when the whole plot is restricted', () => {
    expect(toFixed(factorRestriccion({ superficieM2: '465.00', areaAprovechableM2: '0' }), 5)).toBe('0.50000');
  });

  it('rejects an usable area that is not smaller than the plot', () => {
    expect(() => factorRestriccion({ superficieM2: '465.00', areaAprovechableM2: '465.00' })).toThrow(RangeError);
  });
});

describe('factoresTerreno', () => {
  it('multiplies the seven factors and rounds the product to five decimals', () => {
    const f = factoresTerreno(intermedio);
    expect(toFixed(f.frente, 5)).toBe('1.00000');
    expect(toFixed(f.fondo, 5)).toBe('0.92000');
    expect(toFixed(f.irregularidad, 5)).toBe('1.00000');
    expect(toFixed(f.area, 5)).toBe('0.94000');
    expect(toFixed(f.topografia, 5)).toBe('1.00000');
    expect(toFixed(f.posicion, 5)).toBe('1.00000');
    expect(toFixed(f.restriccion, 5)).toBe('1.00000');
    expect(toFixed(f.producto, 5)).toBe('0.86480');
    expect(toFixed(f.aplicable, 5)).toBe('0.86480');
    expect(f.pisoAplicado).toBe(false);
  });

  // Every optional input of a parcel at once: an irregular shape with its inscribed area, a slope
  // and an official restriction ruling. Mutation testing asked for this one: with each factor tested
  // on its own, nothing proved that `factoresTerreno` passes the three optional inputs down.
  it('passes every optional input down to the factor that needs it', () => {
    const f = factoresTerreno({
      superficieM2: '465.00',
      frenteM: '12.00',
      fondoM: '38.75',
      posicion: 'esquinero',
      loteBase: { fondoBaseM: '25.00', areaBaseM2: '200.00' },
      forma: 'irregular',
      areaInscritaM2: '372.00',
      alturaM: '2.50',
      areaAprovechableM2: '306.00',
    });

    expect(toFixed(f.frente, 5)).toBe('1.00000');
    expect(toFixed(f.fondo, 5)).toBe('0.85806');
    // FI = 0.50 + ((372.00 / 2) / 465.00) = 0.90000, which only arrives if `forma` and the inscribed
    // area were handed over.
    expect(toFixed(f.irregularidad, 5)).toBe('0.90000');
    expect(toFixed(f.area, 5)).toBe('0.82903');
    // FT = 1.00 - ((2.50 / 2) / 38.75) = 0.96774.
    expect(toFixed(f.topografia, 5)).toBe('0.96774');
    expect(toFixed(f.posicion, 5)).toBe('1.10000');
    // FR = 0.50 + ((306.00 / 2) / 465.00) = 0.82903.
    expect(toFixed(f.restriccion, 5)).toBe('0.82903');
    // The product of the seven, 0.56500, still clears the 0.50000 floor.
    expect(toFixed(f.producto, 5)).toBe('0.56500');
    expect(f.pisoAplicado).toBe(false);
    expect(toFixed(f.aplicable, 5)).toBe('0.56500');
  });

  it('applies the 0.50000 floor and says so', () => {
    const f = factoresTerreno({
      ...intermedio,
      superficieM2: '5000.00',
      frenteM: '2.00',
      fondoM: '200.00',
      forma: 'irregular',
      areaInscritaM2: '1000.00',
      alturaM: '20.00',
    });
    expect(toFixed(f.producto, 5) < '0.50000').toBe(true);
    expect(toFixed(f.aplicable, 5)).toBe('0.50000');
    expect(f.pisoAplicado).toBe(true);
  });

  it('an interior plot excludes every other factor of the land', () => {
    const f = factoresTerreno({
      ...intermedio,
      posicion: 'interior',
      superficieM2: '5000.00',
      frenteM: '1.00',
      fondoM: '200.00',
      forma: 'irregular',
      areaInscritaM2: '1000.00',
      alturaM: '20.00',
      areaAprovechableM2: '100.00',
    });
    expect(toFixed(f.frente, 5)).toBe('1.00000');
    expect(toFixed(f.fondo, 5)).toBe('1.00000');
    expect(toFixed(f.irregularidad, 5)).toBe('1.00000');
    expect(toFixed(f.area, 5)).toBe('1.00000');
    expect(toFixed(f.topografia, 5)).toBe('1.00000');
    expect(toFixed(f.restriccion, 5)).toBe('1.00000');
    expect(toFixed(f.posicion, 5)).toBe('0.50000');
    expect(toFixed(f.aplicable, 5)).toBe('0.50000');
    expect(f.pisoAplicado).toBe(false);
  });

  it('a cabecero with a long depth can go above one, with no cap', () => {
    const f = factoresTerreno({
      superficieM2: '200.00',
      frenteM: '10.00',
      fondoM: '50.00',
      posicion: 'cabecero',
      loteBase,
    });
    expect(toFixed(f.fondo, 5)).toBe('1.00000');
    expect(toFixed(f.aplicable, 5)).toBe('1.20000');
  });
});

describe('valorTerreno', () => {
  it('computes the complete example of section 9.1', () => {
    const result = valorTerreno(intermedio, '1800.00');
    expect(toFixed(result.factores.aplicable, 5)).toBe('0.86480');
    expect(toFixed(result.valorUnitarioAplicable, 2)).toBe('1556.64');
    expect(toFixed(result.valorCatastralTerreno, 2)).toBe('389160.00');
  });

  it('rounds the unit value to centavos before multiplying by the surface', () => {
    // A symbolic value of a special area: $0.05 × 0.86480 = 0.04324 -> $0.04/m².
    // The base area grows with the plot so that the factor is the same 0.86480 of section 9.1.
    const result = valorTerreno({
      ...intermedio,
      superficieM2: '10000.00',
      loteBase: { fondoBaseM: '25.00', areaBaseM2: '8000.00' },
    }, '0.05');
    expect(toFixed(result.factores.aplicable, 5)).toBe('0.86480');
    expect(toFixed(result.valorUnitarioAplicable, 2)).toBe('0.04');
    expect(toFixed(result.valorCatastralTerreno, 2)).toBe('400.00');
  });

  it('an interior plot is worth exactly half of the unit value', () => {
    const result = valorTerreno({ ...intermedio, posicion: 'interior' }, '1800.00');
    expect(toFixed(result.valorUnitarioAplicable, 2)).toBe('900.00');
    expect(toFixed(result.valorCatastralTerreno, 2)).toBe('225000.00');
  });

  it('normalizes measurements to two decimals before calculating (section 5)', () => {
    const asIs = valorTerreno(intermedio, '1800.00');
    const withExtraDecimals = valorTerreno({ ...intermedio, fondoM: '31.2501', superficieM2: '250.004' }, '1800.00');
    expect(toText(withExtraDecimals.valorCatastralTerreno)).toBe(toText(asIs.valorCatastralTerreno));
  });

  it('rejects a unit value that is not positive', () => {
    // A row published as 0.0 stays in quarantine and is never appraised
    // (docs/reglas-valuacion.md section 6: Tultitlán zona 01 COD 060).
    expect(() => valorTerreno(intermedio, '0')).toThrow(RangeError);
  });
});

describe('the formulas before rounding, floor and cap', () => {
  // The step-3 evaluator of the simulator compares a student's figure with these to recognize a
  // truncated factor or a forgotten floor. Each value is the formula of docs/reglas-valuacion.md
  // section 3.4 with exact arithmetic, and the factor is that value rounded, floored and capped.
  it('FFe = Fe / 3.50, below its floor too: 1.00 / 3.50 = 0.285714...', () => {
    expect(toFixed(formulaFrente('1.00'), 10)).toBe('0.2857142857');
    expect(toFixed(factorFrente('2.00'), 5)).toBe(toFixed(formulaFrente('2.00'), 5));
  });

  it('FFo = 0.60 + (FoB / Fo) x 0.40 with the depth of the position', () => {
    // 0.60 + 20 / 50 x 0.40 = 0.76; a cabecero compares 25 m: 0.60 + 20 / 25 x 0.40 = 0.92.
    expect(toText(formulaFondo({ fondoM: '50.00', fondoBaseM: '20.00', posicion: 'intermedio' }))).toBe('0.76');
    expect(toText(formulaFondo({ fondoM: '50.00', fondoBaseM: '20.00', posicion: 'cabecero' }))).toBe('0.92');
  });

  it('FI = 0.50 + (AI / 2) / SP: 0.50 + 69.47 / 169.51 = 0.909828...', () => {
    expect(toFixed(formulaIrregularidad({ superficieM2: '169.51', areaInscritaM2: '138.94' }), 7)).toBe('0.9098283');
  });

  it('FA = 0.70 + (AB / SP) x 0.30, above its cap when SP < AB: 0.70 + 2 x 0.30 = 1.30', () => {
    expect(toText(formulaArea({ superficieM2: '100.00', areaBaseM2: '200.00' }))).toBe('1.3');
  });

  it('FT = 1.00 - (H / 2) / Fo: 1 - 1.07 / 14.94 = 0.928380...', () => {
    expect(toFixed(formulaTopografia({ fondoM: '14.94', alturaM: '2.14' }), 7)).toBe('0.9283802');
  });

  it('FR = 0.50 + (AA / 2) / SP: 0.50 + 30.62 / 105.58 = 0.790017...', () => {
    expect(toFixed(formulaRestriccion({ superficieM2: '105.58', areaAprovechableM2: '61.24' }), 7)).toBe('0.7900170');
  });

  it('names the measurement it refuses', () => {
    expect(() => formulaFrente('0')).toThrow(/frenteM/);
    expect(() => formulaFondo({ fondoM: '10', fondoBaseM: '0', posicion: 'intermedio' })).toThrow(/fondoBaseM/);
    expect(() => formulaIrregularidad({ superficieM2: '0', areaInscritaM2: '1' })).toThrow(/superficieM2/);
    expect(() => formulaIrregularidad({ superficieM2: '10', areaInscritaM2: '0' })).toThrow(/areaInscritaM2/);
    expect(() => formulaArea({ superficieM2: '0', areaBaseM2: '1' })).toThrow(/superficieM2/);
    expect(() => formulaArea({ superficieM2: '10', areaBaseM2: '0' })).toThrow(/areaBaseM2/);
    expect(() => formulaTopografia({ fondoM: '10', alturaM: '-1' })).toThrow(/alturaM/);
    expect(() => formulaTopografia({ fondoM: '0', alturaM: '1' })).toThrow(/fondoM/);
    expect(() => formulaRestriccion({ superficieM2: '0', areaAprovechableM2: '1' })).toThrow(/superficieM2/);
    expect(() => formulaRestriccion({ superficieM2: '10', areaAprovechableM2: '-1' })).toThrow(/areaAprovechableM2/);
  });

  it('the minimum of each factor, and none for the table of positions', () => {
    expect(Object.fromEntries(Object.entries(MINIMO_DEL_FACTOR).map(([k, v]) => [k, v === null ? null : toFixed(v, 2)]))).toEqual({
      frente: '0.50',
      fondo: '0.60',
      irregularidad: '0.50',
      area: '0.70',
      topografia: '0.50',
      posicion: null,
      restriccion: '0.50',
    });
  });
});

describe('valorConFactores: the sequence of Manual IV.4.1 from seven given factors', () => {
  // Used by the preview of step 3, which swaps FP and keeps the other six factors.
  const sieteDe = (fp: string) => ({
    frente: decimal('1'), fondo: decimal('1'), irregularidad: decimal('0.90983'), area: decimal('1'),
    topografia: decimal('0.92838'), posicion: decimal(fp), restriccion: decimal('1'),
  });

  it('P033 as intermedio: 0.90983 x 0.92838 = 0.8446681... -> 0.84467; 1775.36 x 0.84467 = 1499.59; x 169.51 = 254195.50', () => {
    const v = valorConFactores(sieteDe('1.00'), '1775.36', '169.51');
    expect([v.factores.producto, v.factores.aplicable, v.valorUnitarioAplicable, v.valorCatastralTerreno].map((x) => toText(x))).toEqual([
      '0.84467', '0.84467', '1499.59', '254195.5',
    ]);
    expect(v.factores.pisoAplicado).toBe(false);
  });

  it('applies the floor: x 0.50 = 0.42233 -> 0.50000; 1775.36 x 0.50 = 887.68; x 169.51 = 150470.64', () => {
    const v = valorConFactores(sieteDe('0.50'), '1775.36', '169.51');
    expect([v.factores.producto, v.factores.aplicable, v.valorUnitarioAplicable, v.valorCatastralTerreno].map((x) => toText(x))).toEqual([
      '0.42233', '0.5', '887.68', '150470.64',
    ]);
    expect(v.factores.pisoAplicado).toBe(true);
  });

  it('agrees with valorTerreno for a whole parcel', () => {
    const v = valorTerreno(intermedio, '1000.00');
    const { producto: _p, aplicable: _a, pisoAplicado: _f, ...siete } = v.factores;
    expect(valorConFactores(siete, '1000.00', intermedio.superficieM2)).toEqual(v);
  });
});
