import { describe, expect, it } from 'vitest';

import { tablasEnMemoria } from '../src/adaptadores/tablas-en-memoria.ts';
import type { AreaHomogenea, BandaValor } from '../src/puertos/tablas-suelo.ts';

const EJERCICIO = 2027;

function area(overrides: Partial<AreaHomogenea> = {}): AreaHomogenea {
  return {
    municipio: '001',
    ejercicio: EJERCICIO,
    zona: '01',
    codigo: '004',
    tipo: 'H3',
    frenteBaseM: '7.00',
    fondoBaseM: '15.00',
    areaBaseM2: '105.00',
    valorUnitarioM2: '3263.00',
    manzanas: ['019', '022'],
    ...overrides,
  };
}

function banda(overrides: Partial<BandaValor> = {}): BandaValor {
  return {
    municipio: '001',
    ejercicio: EJERCICIO,
    zona: '01',
    codigo: '306',
    calle: 'AVENIDA DE LOS FRESNOS',
    valorUnitarioM2: '3411.00',
    manzanas: ['028', '037'],
    ...overrides,
  };
}

function construir(input: {
  readonly areas?: readonly AreaHomogenea[];
  readonly bandas?: readonly BandaValor[];
}) {
  return tablasEnMemoria({
    ediciones: [{ ejercicio: EJERCICIO, estado: 'in_force' }],
    areas: input.areas ?? [area()],
    bandas: input.bandas ?? [banda()],
  });
}

describe('tablasEnMemoria · lookups', () => {
  it('answers with the edition of a fiscal year, and nothing for another', () => {
    const tablas = construir({});

    expect(tablas.edicion(EJERCICIO)).toEqual({ ejercicio: EJERCICIO, estado: 'in_force' });
    expect(tablas.edicion(2026)).toBeUndefined();
  });

  it('finds the area of a block of its zone', () => {
    const tablas = construir({});

    expect(
      tablas.areaDeManzana({ municipio: '001', ejercicio: EJERCICIO, zona: '01', manzana: '022' })
        ?.codigo,
    ).toBe('004');
    expect(
      tablas.areaDeManzana({ municipio: '001', ejercicio: EJERCICIO, zona: '02', manzana: '022' }),
    ).toBeUndefined();
    expect(
      tablas.areaDeManzana({ municipio: '002', ejercicio: EJERCICIO, zona: '01', manzana: '022' }),
    ).toBeUndefined();
    expect(
      tablas.areaDeManzana({ municipio: '001', ejercicio: 2026, zona: '01', manzana: '022' }),
    ).toBeUndefined();
  });

  it('finds an area by its code, with no zone', () => {
    const tablas = construir({});

    expect(tablas.areaPorCodigo({ municipio: '001', ejercicio: EJERCICIO, codigo: '004' })?.tipo).toBe(
      'H3',
    );
    expect(
      tablas.areaPorCodigo({ municipio: '001', ejercicio: EJERCICIO, codigo: '777' }),
    ).toBeUndefined();
  });

  it('answers a multizone area code, whose figures V4 forces to be identical', () => {
    const tablas = construir({
      areas: [area(), area({ zona: '02', manzanas: ['101'] })],
    });

    expect(
      tablas.areaPorCodigo({ municipio: '001', ejercicio: EJERCICIO, codigo: '004' })
        ?.valorUnitarioM2,
    ).toBe('3263.00');
    expect(
      tablas.areaDeManzana({ municipio: '001', ejercicio: EJERCICIO, zona: '02', manzana: '101' })
        ?.zona,
    ).toBe('02');
  });

  it('lists every band of a block, in published order', () => {
    const tablas = construir({
      bandas: [
        banda(),
        banda({ codigo: '307', calle: 'AVENIDA 20 DE NOVIEMBRE', manzanas: ['028'] }),
      ],
    });

    const bandas = tablas.bandasDeManzana({
      municipio: '001',
      ejercicio: EJERCICIO,
      zona: '01',
      manzana: '028',
    });

    expect(bandas.map((b) => b.codigo)).toEqual(['306', '307']);
    expect(
      tablas.bandasDeManzana({
        municipio: '001',
        ejercicio: EJERCICIO,
        zona: '01',
        manzana: '037',
      }).map((b) => b.codigo),
    ).toEqual(['306']);
    expect(
      tablas.bandasDeManzana({
        municipio: '001',
        ejercicio: EJERCICIO,
        zona: '01',
        manzana: '999',
      }),
    ).toEqual([]);
  });

  it('accepts the same block number in two zones', () => {
    const tablas = construir({
      areas: [area(), area({ zona: '02', codigo: '005', manzanas: ['019'] })],
    });

    expect(
      tablas.areaDeManzana({ municipio: '001', ejercicio: EJERCICIO, zona: '02', manzana: '019' })
        ?.codigo,
    ).toBe('005');
  });

  it('trims the keys it is given', () => {
    const tablas = construir({});

    expect(
      tablas.areaDeManzana({ municipio: ' 001', ejercicio: EJERCICIO, zona: '01 ', manzana: ' 022 ' })
        ?.codigo,
    ).toBe('004');
  });
});

describe('tablasEnMemoria · what it refuses to index', () => {
  it('refuses two editions of the same fiscal year', () => {
    expect(() =>
      tablasEnMemoria({
        ediciones: [
          { ejercicio: EJERCICIO, estado: 'in_force' },
          { ejercicio: EJERCICIO, estado: 'draft' },
        ],
        areas: [area()],
        bandas: [],
      }),
    ).toThrow(RangeError);
  });

  it('refuses the same area code twice in a zone (V4 error (a))', () => {
    expect(() => construir({ areas: [area(), area({ manzanas: ['030'] })] })).toThrow(/004/);
  });

  it('refuses an area code with different figures between zones (V4 error (b))', () => {
    expect(() =>
      construir({
        areas: [area(), area({ zona: '02', manzanas: ['101'], valorUnitarioM2: '3010.00' })],
      }),
    ).toThrow(/004/);
  });

  it('refuses an area code with a different land use between zones (V4 error (b))', () => {
    expect(() =>
      construir({ areas: [area(), area({ zona: '02', manzanas: ['101'], tipo: 'H4' })] }),
    ).toThrow(/004/);
  });

  it('accepts the same figures written with other decimals, because it compares values', () => {
    expect(() =>
      construir({
        areas: [
          area(),
          area({ zona: '02', manzanas: ['101'], frenteBaseM: '7.0', valorUnitarioM2: '3263' }),
        ],
      }),
    ).not.toThrow();
  });

  it('refuses a block listed by two areas of the same zone (V4 error (c))', () => {
    expect(() =>
      construir({ areas: [area(), area({ codigo: '005', manzanas: ['022', '030'] })] }),
    ).toThrow(/022/);
  });

  it('refuses a block listed twice by the same band code (V4 error (h))', () => {
    expect(() => construir({ bandas: [banda(), banda({ manzanas: ['037'] })] })).toThrow(/306/);
  });

  it('accepts the same band code in two zones, as the decree prints it', () => {
    const tablas = construir({ bandas: [banda(), banda({ zona: '02', manzanas: ['028'] })] });

    expect(
      tablas.bandasDeManzana({
        municipio: '001',
        ejercicio: EJERCICIO,
        zona: '02',
        manzana: '028',
      }).map((b) => b.codigo),
    ).toEqual(['306']);
  });
});
