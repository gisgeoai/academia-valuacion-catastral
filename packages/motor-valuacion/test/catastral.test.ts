import { describe, expect, it } from 'vitest';

import { valorCatastral } from '../src/catastral.ts';
import { toFixed } from '../src/decimal.ts';
import type { UnidadConstructiva } from '../src/construccion.ts';
import type { Predio } from '../src/terreno.ts';

/** The parcel of the first test case of docs/reglas-valuacion.md section 9.1. Invented figures. */
const PREDIO: Predio = {
  superficieM2: '250.00',
  frenteM: '8.00',
  fondoM: '31.25',
  posicion: 'intermedio',
  loteBase: { fondoBaseM: '25.00', areaBaseM2: '200.00' },
};

/** The construction of the second test case of section 9.1. */
const CONSTRUCCION: UnidadConstructiva = {
  cantidad: '120.00',
  unidad: 'M2',
  valorUnitarioConstruccion: '5000.00',
  anios: 20,
  vidaUtilAnios: 40,
  conservacion: 'normal',
  niveles: 2,
};

describe('valorCatastral', () => {
  it('reproduces the third test case of section 9.1: VCT + VCC', () => {
    const resultado = valorCatastral(PREDIO, '1800.00', [CONSTRUCCION]);

    expect(toFixed(resultado.terreno.valorCatastralTerreno, 2)).toBe('389160.00');
    expect(toFixed(resultado.construccion.valorCatastralConstruccion, 2)).toBe('432000.00');
    expect(toFixed(resultado.valorCatastral, 2)).toBe('821160.00');
  });

  it('values a parcel with no construction, with no minimum', () => {
    const resultado = valorCatastral(PREDIO, '1800.00');

    expect(resultado.construccion.unidades).toEqual([]);
    expect(toFixed(resultado.construccion.valorCatastralConstruccion, 2)).toBe('0.00');
    expect(toFixed(resultado.valorCatastral, 2)).toBe('389160.00');
  });

  it('adds up every constructive unit of the parcel', () => {
    const resultado = valorCatastral(PREDIO, '1800.00', [
      CONSTRUCCION,
      { ...CONSTRUCCION, cantidad: '30.00', valorUnitarioConstruccion: '1000.00' },
    ]);

    // 1000.00 × 0.72000 = 720.00; × 30.00 = 21,600.00
    expect(toFixed(resultado.construccion.valorCatastralConstruccion, 2)).toBe('453600.00');
    expect(toFixed(resultado.valorCatastral, 2)).toBe('842760.00');
  });

  it('reproduces the cents case of section 9.1, with no minimum value', () => {
    // The case stipulates a factor of 0.86480 over 10,000.00 m² with a symbolic VUS. A parcel that
    // reaches it: depth 50.00 against a base depth of 33.10 gives FFo = 0.86480, and a base area of
    // 10,000.00 leaves FA at 1.00000.
    const resultado = valorCatastral(
      {
        superficieM2: '10000.00',
        frenteM: '8.00',
        fondoM: '50.00',
        posicion: 'intermedio',
        loteBase: { fondoBaseM: '33.10', areaBaseM2: '10000.00' },
      },
      '0.05',
    );

    expect(toFixed(resultado.terreno.factores.aplicable, 5)).toBe('0.86480');
    expect(toFixed(resultado.terreno.valorUnitarioAplicable, 2)).toBe('0.04');
    expect(toFixed(resultado.valorCatastral, 2)).toBe('400.00');
  });

  it('refuses to appraise with a unit value of land that is not positive', () => {
    expect(() => valorCatastral(PREDIO, '0.00')).toThrow(RangeError);
  });
});
