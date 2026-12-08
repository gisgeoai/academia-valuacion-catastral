import { describe, expect, it } from 'vitest';

import { toFixed } from '../src/decimal.ts';
import {
  coeficienteDemeritoAnual,
  factorAplicableConstruccion,
  factorConservacion,
  factorEdad,
  factorNiveles,
  factoresConstruccion,
  valorConstruccion,
  valorUnidadConstructiva,
  VIDAS_UTILES,
  type UnidadConstructiva,
} from '../src/construccion.ts';

function unidad(overrides: Partial<UnidadConstructiva> = {}): UnidadConstructiva {
  return {
    cantidad: '120.00',
    unidad: 'M2',
    valorUnitarioConstruccion: '5000.00',
    anios: 20,
    vidaUtilAnios: 40,
    conservacion: 'normal',
    niveles: 2,
    ...overrides,
  };
}

describe('coeficienteDemeritoAnual (RCAT art. 48 fr. I)', () => {
  it('has the six useful lives the Reglamento publishes, and their CDA', () => {
    expect([...VIDAS_UTILES]).toEqual([15, 20, 40, 60, 70, 80]);
    expect(toFixed(coeficienteDemeritoAnual(15), 5)).toBe('0.02667');
    expect(toFixed(coeficienteDemeritoAnual(20), 5)).toBe('0.02000');
    expect(toFixed(coeficienteDemeritoAnual(40), 5)).toBe('0.01000');
    expect(toFixed(coeficienteDemeritoAnual(60), 5)).toBe('0.00667');
    expect(toFixed(coeficienteDemeritoAnual(70), 5)).toBe('0.00571');
    expect(toFixed(coeficienteDemeritoAnual(80), 5)).toBe('0.00500');
  });

  it('refuses a useful life the Reglamento does not list', () => {
    expect(() => coeficienteDemeritoAnual(50)).toThrow(/15, 20, 40, 60, 70, 80/);
  });
});

describe('factorEdad · the four examples printed in the Manual (IV.4.2.1 num. 1)', () => {
  it('12 years of a 40-year typology (HB3): 0.88000', () => {
    expect(toFixed(factorEdad({ anios: 12, vidaUtilAnios: 40 }), 5)).toBe('0.88000');
  });

  it('55 years of a 60-year typology (QG3): 0.63315', () => {
    expect(toFixed(factorEdad({ anios: 55, vidaUtilAnios: 60 }), 5)).toBe('0.63315');
  });

  it('53 years of a 40-year typology (CA3): 0.47000 printed, 0.60000 applicable', () => {
    expect(toFixed(factorEdad({ anios: 53, vidaUtilAnios: 40 }), 5)).toBe('0.60000');
  });

  it('78 years of an 80-year typology (CE1): 0.61000', () => {
    expect(toFixed(factorEdad({ anios: 78, vidaUtilAnios: 80 }), 5)).toBe('0.61000');
  });
});

describe('factorEdad · its floor and its edges', () => {
  it('is 1.00000 for a construction of the year', () => {
    expect(toFixed(factorEdad({ anios: 0, vidaUtilAnios: 40 }), 5)).toBe('1.00000');
  });

  it('never goes below 0.60000, whatever the age', () => {
    expect(toFixed(factorEdad({ anios: 500, vidaUtilAnios: 15 }), 5)).toBe('0.60000');
  });

  // The CDA is 0.40 / useful life rounded to five decimals, so at exactly the useful life the
  // factor lands on 0.60000 only for the lives that divide 0.40 exactly. For 15 and 60 years it
  // falls just below and the floor catches it; for 70 it lands just above, at 0.60030.
  it('at exactly the useful life: 0.60000 for 20, 40 and 80 years', () => {
    expect(toFixed(factorEdad({ anios: 20, vidaUtilAnios: 20 }), 5)).toBe('0.60000');
    expect(toFixed(factorEdad({ anios: 40, vidaUtilAnios: 40 }), 5)).toBe('0.60000');
    expect(toFixed(factorEdad({ anios: 80, vidaUtilAnios: 80 }), 5)).toBe('0.60000');
  });

  it('at exactly the useful life: the floor catches 15 and 60 years', () => {
    expect(toFixed(factorEdad({ anios: 15, vidaUtilAnios: 15 }), 5)).toBe('0.60000');
    expect(toFixed(factorEdad({ anios: 60, vidaUtilAnios: 60 }), 5)).toBe('0.60000');
  });

  it('at exactly the useful life: 70 years lands above the floor, at 0.60030', () => {
    expect(toFixed(factorEdad({ anios: 70, vidaUtilAnios: 70 }), 5)).toBe('0.60030');
  });

  it('refuses an age that is not a whole number of years, or is negative', () => {
    expect(() => factorEdad({ anios: 12.5, vidaUtilAnios: 40 })).toThrow(RangeError);
    expect(() => factorEdad({ anios: -1, vidaUtilAnios: 40 })).toThrow(RangeError);
  });
});

describe('factorConservacion (Manual IV.4.2.1 num. 2; RCAT art. 48 fr. II)', () => {
  it('has the five grades of the table', () => {
    expect(toFixed(factorConservacion('bueno'), 5)).toBe('1.00000');
    expect(toFixed(factorConservacion('normal'), 5)).toBe('0.90000');
    expect(toFixed(factorConservacion('regular'), 5)).toBe('0.75000');
    expect(toFixed(factorConservacion('malo'), 5)).toBe('0.40000');
    expect(toFixed(factorConservacion('ruinoso'), 5)).toBe('0.08000');
  });

  it('refuses a grade that is not in the table', () => {
    // @ts-expect-error the type forbids it; a lesson could still pass a string from a form.
    expect(() => factorConservacion('pesimo')).toThrow(RangeError);
  });
});

describe('factorNiveles (Manual IV.4.2.1 num. 3)', () => {
  it('reproduces the table the Manual prints', () => {
    const esperado: readonly [number, string][] = [
      [1, '1.00000'],
      [2, '1.00000'],
      [3, '1.00200'],
      [4, '1.00400'],
      [5, '1.00600'],
      [6, '1.00800'],
      [7, '1.01000'],
      [8, '1.01200'],
      [9, '1.01400'],
      [10, '1.01600'],
      [20, '1.03600'],
      [30, '1.05600'],
    ];

    for (const [niveles, factor] of esperado) {
      expect(toFixed(factorNiveles(niveles), 5)).toBe(factor);
    }
  });

  it('reproduces the three examples printed in the Manual', () => {
    expect(toFixed(factorNiveles(4), 5)).toBe('1.00400');
    expect(toFixed(factorNiveles(9), 5)).toBe('1.01400');
    expect(toFixed(factorNiveles(23), 5)).toBe('1.04200');
  });

  it('has no cap: it grows with every level', () => {
    expect(toFixed(factorNiveles(60), 5)).toBe('1.11600');
  });

  it('refuses a number of levels that is not a whole number of at least one', () => {
    expect(() => factorNiveles(0)).toThrow(RangeError);
    expect(() => factorNiveles(2.5)).toThrow(RangeError);
  });
});

describe('factorAplicableConstruccion (Manual IV.4.2.1, final paragraph)', () => {
  it('is the product of the three factors, to five decimals', () => {
    const resultado = factorAplicableConstruccion({
      edad: '0.63315',
      conservacion: '0.90000',
      niveles: '1.01400',
    });

    // 0.63315 × 0.90000 × 1.01400 = 0.57781269, to five decimals.
    expect(toFixed(resultado.producto, 5)).toBe('0.57781');
    expect(resultado.pisoAplicado).toBe(false);
  });

  it('applies the floor of 0.40000 to a product below it', () => {
    const resultado = factorAplicableConstruccion({
      edad: '0.60000',
      conservacion: '0.60000',
      niveles: '1.00000',
    });

    expect(toFixed(resultado.producto, 5)).toBe('0.36000');
    expect(toFixed(resultado.aplicable, 5)).toBe('0.40000');
    expect(resultado.pisoAplicado).toBe(true);
  });

  it('does not apply the floor when the grade of conservation already replaced the factors', () => {
    const resultado = factorAplicableConstruccion(
      { edad: '1.00000', conservacion: '0.08000', niveles: '1.00000' },
      { sinPiso: true },
    );

    expect(toFixed(resultado.aplicable, 5)).toBe('0.08000');
    expect(resultado.pisoAplicado).toBe(false);
  });
});

describe('factoresConstruccion', () => {
  it('reproduces the construction case of section 9.1', () => {
    const factores = factoresConstruccion(unidad());

    expect(toFixed(factores.edad, 5)).toBe('0.80000');
    expect(toFixed(factores.conservacion, 5)).toBe('0.90000');
    expect(toFixed(factores.niveles, 5)).toBe('1.00000');
    expect(toFixed(factores.aplicable, 5)).toBe('0.72000');
    expect(factores.pisoAplicado).toBe(false);
    expect(factores.sinEdadNiNiveles).toBe(false);
  });

  it('cancels age and levels with a bad grade, and does not apply the floor', () => {
    const factores = factoresConstruccion(
      unidad({ conservacion: 'malo', anios: 55, vidaUtilAnios: 60, niveles: 8 }),
    );

    expect(toFixed(factores.edad, 5)).toBe('1.00000');
    expect(toFixed(factores.niveles, 5)).toBe('1.00000');
    expect(toFixed(factores.aplicable, 5)).toBe('0.40000');
    expect(factores.sinEdadNiNiveles).toBe(true);
    expect(factores.pisoAplicado).toBe(false);
  });

  it('reproduces the ruinous building of section 9.1: 0.08000, with no floor', () => {
    const factores = factoresConstruccion(
      unidad({ conservacion: 'ruinoso', anios: 20, niveles: 8 }),
    );

    expect(toFixed(factores.edad, 5)).toBe('1.00000');
    expect(toFixed(factores.niveles, 5)).toBe('1.00000');
    expect(toFixed(factores.aplicable, 5)).toBe('0.08000');
    expect(factores.sinEdadNiNiveles).toBe(true);
  });

  // FEC floors at 0.60000, the lowest FGC outside malo and ruinoso is 0.75000, and FN is never below
  // 1.00000, so the lowest product the published tables can reach is 0.45000. The 0.40000 floor of
  // the Manual is therefore unreachable: the only grades that would cross it are precisely the two
  // the same paragraph excludes from it.
  it('reaches 0.45000 at most demerit, so the 0.40000 floor never binds', () => {
    const factores = factoresConstruccion(
      unidad({ conservacion: 'regular', anios: 99, vidaUtilAnios: 40, niveles: 2 }),
    );

    expect(toFixed(factores.edad, 5)).toBe('0.60000');
    expect(toFixed(factores.aplicable, 5)).toBe('0.45000');
    expect(factores.pisoAplicado).toBe(false);
  });
});

describe('valorUnidadConstructiva', () => {
  it('reproduces the construction case of section 9.1 end to end', () => {
    const valor = valorUnidadConstructiva(unidad());

    expect(toFixed(valor.valorUnitarioAplicable, 2)).toBe('3600.00');
    expect(toFixed(valor.valor, 2)).toBe('432000.00');
    expect(valor.unidadDeMedida).toBe('M2');
  });

  it('measures the quantity in the unit of its typology, to two decimals', () => {
    const valor = valorUnidadConstructiva(
      unidad({ cantidad: '12.345', unidad: 'ML', valorUnitarioConstruccion: '1000.00' }),
    );

    // 12.345 normalizes to 12.35 before any calculation (section 5).
    expect(toFixed(valor.cantidad, 2)).toBe('12.35');
    expect(toFixed(valor.valor, 2)).toBe('8892.00');
    expect(valor.unidadDeMedida).toBe('ML');
  });

  it('refuses a unit value that is not positive, so a typology published as 0.0 is never valued', () => {
    expect(() => valorUnidadConstructiva(unidad({ valorUnitarioConstruccion: '0.00' }))).toThrow(
      RangeError,
    );
  });

  it('refuses a quantity that is not positive', () => {
    expect(() => valorUnidadConstructiva(unidad({ cantidad: '0.00' }))).toThrow(RangeError);
  });

  it('carries the typology when the caller declares it, for the lesson to cite', () => {
    expect(valorUnidadConstructiva(unidad({ tipologia: 'HB3' })).tipologia).toBe('HB3');
    expect(valorUnidadConstructiva(unidad()).tipologia).toBeUndefined();
  });
});

describe('valorConstruccion', () => {
  it('is the sum of the units, each one valued apart', () => {
    const resultado = valorConstruccion([
      unidad({ tipologia: 'HB3' }),
      unidad({
        tipologia: 'HA1',
        cantidad: '40.00',
        valorUnitarioConstruccion: '1475.00',
        anios: 10,
        vidaUtilAnios: 15,
        conservacion: 'bueno',
        niveles: 1,
      }),
    ]);

    const [vivienda, cobertizo] = resultado.unidades;
    expect(resultado.unidades).toHaveLength(2);
    if (vivienda === undefined || cobertizo === undefined) return;
    expect(toFixed(vivienda.valor, 2)).toBe('432000.00');
    // FEC = 1 − 10 × 0.02667 = 0.73330; × 1.00000 × 1.00000 = 0.73330
    expect(toFixed(cobertizo.factores.aplicable, 5)).toBe('0.73330');
    // 1475.00 × 0.73330 = 1081.6175 -> 1081.62; × 40.00 = 43264.80
    expect(toFixed(cobertizo.valorUnitarioAplicable, 2)).toBe('1081.62');
    expect(toFixed(cobertizo.valor, 2)).toBe('43264.80');
    expect(toFixed(resultado.valorCatastralConstruccion, 2)).toBe('475264.80');
  });

  it('is zero for a parcel with no construction', () => {
    const resultado = valorConstruccion([]);

    expect(resultado.unidades).toEqual([]);
    expect(toFixed(resultado.valorCatastralConstruccion, 2)).toBe('0.00');
  });
});
