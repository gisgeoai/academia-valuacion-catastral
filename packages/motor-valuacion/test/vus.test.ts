import { describe, expect, it } from 'vitest';

import { toFixed } from '../src/decimal.ts';
import { tablasEnMemoria } from '../src/adaptadores/tablas-en-memoria.ts';
import { normalizaCalle, ubicarVus } from '../src/vus.ts';
import { valorTerreno } from '../src/terreno.ts';
import type { EdicionTablas } from '../src/puertos/publicacion.ts';
import type { AreaHomogenea, BandaValor } from '../src/puertos/tablas-suelo.ts';

// Invented municipality and figures (docs/reglas-valuacion.md section 9.1): the engine is tested
// against the sequence of the document, never against institutional data.
const MUNICIPIO = '001';
const EJERCICIO = 2027;

function area(overrides: Partial<AreaHomogenea> = {}): AreaHomogenea {
  return {
    municipio: MUNICIPIO,
    ejercicio: EJERCICIO,
    zona: '01',
    codigo: '004',
    tipo: 'H3',
    frenteBaseM: '8.00',
    fondoBaseM: '25.00',
    areaBaseM2: '200.00',
    valorUnitarioM2: '1800.00',
    manzanas: ['019', '022'],
    ...overrides,
  };
}

function banda(overrides: Partial<BandaValor> = {}): BandaValor {
  return {
    municipio: MUNICIPIO,
    ejercicio: EJERCICIO,
    zona: '01',
    codigo: '306',
    calle: 'AVENIDA DE LOS FRESNOS',
    valorUnitarioM2: '3411.00',
    manzanas: ['019'],
    ...overrides,
  };
}

const EN_VIGOR: EdicionTablas = { ejercicio: EJERCICIO, estado: 'in_force' };

function tablas(input: {
  readonly ediciones?: readonly EdicionTablas[];
  readonly areas?: readonly AreaHomogenea[];
  readonly bandas?: readonly BandaValor[];
}) {
  return tablasEnMemoria({
    ediciones: input.ediciones ?? [EN_VIGOR],
    areas: input.areas ?? [area()],
    bandas: input.bandas ?? [],
  });
}

const MANZANA = { municipio: MUNICIPIO, ejercicio: EJERCICIO, zona: '01', manzana: '019' } as const;

describe('normalizaCalle', () => {
  it('ignores case, accents and repeated spaces', () => {
    expect(normalizaCalle('  Avenida  de los Fresnos ')).toBe('AVENIDA DE LOS FRESNOS');
    expect(normalizaCalle('Avenida Cuauhtémoc')).toBe('AVENIDA CUAUHTEMOC');
  });

  it('keeps the punctuation the decree prints', () => {
    expect(normalizaCalle('avenida sebastian lerdo de tejada ote.')).toBe(
      'AVENIDA SEBASTIAN LERDO DE TEJADA OTE.',
    );
  });
});

describe('ubicarVus · the area of the block', () => {
  it('takes the VUS and the lot base of the area that lists the block', () => {
    const resultado = ubicarVus(MANZANA, tablas({}));

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.ubicacion.origen).toBe('area');
    expect(toFixed(resultado.ubicacion.valorUnitarioSuelo, 2)).toBe('1800.00');
    expect(resultado.ubicacion.area.codigo).toBe('004');
    expect(resultado.ubicacion.area.tipo).toBe('H3');
    expect(toFixed(resultado.ubicacion.loteBase.fondoBaseM, 2)).toBe('25.00');
    expect(toFixed(resultado.ubicacion.loteBase.areaBaseM2, 2)).toBe('200.00');
    expect(resultado.ubicacion.banda).toBeUndefined();
    expect(resultado.ubicacion.avisos).toEqual([]);
  });

  it('refuses a block that the tables do not publish (section 9.1)', () => {
    const resultado = ubicarVus({ ...MANZANA, manzana: '999' }, tablas({}));

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('manzana-fuera-de-tabla');
    expect(resultado.error.mensaje).toContain('999');
  });

  it('does not take a block of another zone', () => {
    const resultado = ubicarVus({ ...MANZANA, zona: '02' }, tablas({}));

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('manzana-fuera-de-tabla');
  });

  it('refuses to appraise a row published without a value (quarantine, section 6)', () => {
    const resultado = ubicarVus(MANZANA, tablas({ areas: [area({ valorUnitarioM2: '0.0' })] }));

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('sin-valor-publicado');
  });
});

describe('ubicarVus · the band of the main access', () => {
  it('takes the VUS of the band of the declared street, for the whole surface', () => {
    const resultado = ubicarVus(
      { ...MANZANA, calleAccesoPrincipal: 'avenida de los fresnos' },
      tablas({ bandas: [banda()] }),
    );

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.ubicacion.origen).toBe('banda');
    expect(toFixed(resultado.ubicacion.valorUnitarioSuelo, 2)).toBe('3411.00');
    expect(resultado.ubicacion.banda?.codigos).toEqual(['306']);
    expect(resultado.ubicacion.banda?.calle).toBe('AVENIDA DE LOS FRESNOS');
    // The lot base stays the one of the area that contains the block (section 3.3).
    expect(toFixed(resultado.ubicacion.loteBase.fondoBaseM, 2)).toBe('25.00');
    expect(resultado.ubicacion.avisos).toEqual([]);
  });

  it('ignores a band that does not reach the block', () => {
    const resultado = ubicarVus(
      { ...MANZANA, calleAccesoPrincipal: 'AVENIDA DE LOS FRESNOS' },
      tablas({ bandas: [banda({ manzanas: ['022'] })] }),
    );

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.ubicacion.origen).toBe('area');
    expect(resultado.ubicacion.avisos).toEqual([
      { codigo: 'calle-sin-banda', calle: 'AVENIDA DE LOS FRESNOS', callesConBanda: [] },
    ]);
  });

  it('applies the area and names the published streets when the declared one has no band', () => {
    const resultado = ubicarVus(
      { ...MANZANA, calleAccesoPrincipal: 'CALLE NOGAL' },
      tablas({ bandas: [banda()] }),
    );

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.ubicacion.origen).toBe('area');
    expect(resultado.ubicacion.avisos).toEqual([
      {
        codigo: 'calle-sin-banda',
        calle: 'CALLE NOGAL',
        callesConBanda: ['AVENIDA DE LOS FRESNOS'],
      },
    ]);
  });

  it('warns when the block has bands and no main access was declared', () => {
    const resultado = ubicarVus(MANZANA, tablas({ bandas: [banda()] }));

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.ubicacion.origen).toBe('area');
    expect(resultado.ubicacion.avisos).toEqual([
      { codigo: 'acceso-no-declarado', callesConBanda: ['AVENIDA DE LOS FRESNOS'] },
    ]);
  });

  it('accepts two bands of the same street in the block when they publish the same value', () => {
    const resultado = ubicarVus(
      { ...MANZANA, calleAccesoPrincipal: 'AVENIDA DE LOS FRESNOS' },
      tablas({ bandas: [banda(), banda({ codigo: '311' })] }),
    );

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(toFixed(resultado.ubicacion.valorUnitarioSuelo, 2)).toBe('3411.00');
    expect(resultado.ubicacion.banda?.codigos).toEqual(['306', '311']);
    expect(resultado.ubicacion.avisos).toEqual([
      { codigo: 'banda-repetida', calle: 'AVENIDA DE LOS FRESNOS', codigos: ['306', '311'] },
    ]);
  });

  it('refuses to choose between two bands of the same street with different values', () => {
    const resultado = ubicarVus(
      { ...MANZANA, calleAccesoPrincipal: 'AVENIDA DE LOS FRESNOS' },
      tablas({ bandas: [banda(), banda({ codigo: '311', valorUnitarioM2: '1962.00' })] }),
    );

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('banda-ambigua');
    expect(resultado.error).toMatchObject({
      candidatos: [
        { codigo: '306', valorUnitarioM2: '3411.00' },
        { codigo: '311', valorUnitarioM2: '1962.00' },
      ],
    });
  });

  it('takes the band the caller picked, even where the street is ambiguous', () => {
    const resultado = ubicarVus(
      { ...MANZANA, calleAccesoPrincipal: 'AVENIDA DE LOS FRESNOS', codigoBanda: '311' },
      tablas({ bandas: [banda(), banda({ codigo: '311', valorUnitarioM2: '1962.00' })] }),
    );

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(toFixed(resultado.ubicacion.valorUnitarioSuelo, 2)).toBe('1962.00');
    expect(resultado.ubicacion.banda?.codigos).toEqual(['311']);
    expect(resultado.ubicacion.avisos).toEqual([]);
  });

  it('takes a band picked by code with no street declared', () => {
    const resultado = ubicarVus({ ...MANZANA, codigoBanda: '306' }, tablas({ bandas: [banda()] }));

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.ubicacion.origen).toBe('banda');
    expect(resultado.ubicacion.avisos).toEqual([]);
  });

  // A code is matched trimmed on both sides: the one the caller types and the one the table holds.
  // Mutation testing asked for this one, and it is the realistic case — the text layer of the
  // decree pads its columns, so a table built by hand from it can carry a padded code.
  it('matches a band code trimmed, both in the query and in the table', () => {
    const conEspacios = tablas({ bandas: [{ ...banda(), codigo: ' 306 ' }] });

    expect(ubicarVus({ ...MANZANA, codigoBanda: ' 306 ' }, tablas({ bandas: [banda()] })).ok).toBe(
      true,
    );
    expect(ubicarVus({ ...MANZANA, codigoBanda: '306' }, conEspacios).ok).toBe(true);
  });

  it('refuses a band code that the block does not have', () => {
    const resultado = ubicarVus({ ...MANZANA, codigoBanda: '399' }, tablas({ bandas: [banda()] }));

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('banda-desconocida');
    expect(resultado.error).toMatchObject({ codigosPublicados: ['306'] });
  });

  it('refuses a band code that belongs to another street of the block', () => {
    const resultado = ubicarVus(
      { ...MANZANA, calleAccesoPrincipal: 'AVENIDA DE LOS FRESNOS', codigoBanda: '307' },
      tablas({ bandas: [banda(), banda({ codigo: '307', calle: 'CALLE NOGAL' })] }),
    );

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('banda-desconocida');
  });

  it('refuses a band published without a value', () => {
    const resultado = ubicarVus(
      { ...MANZANA, codigoBanda: '306' },
      tablas({ bandas: [banda({ valorUnitarioM2: '0.00' })] }),
    );

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('sin-valor-publicado');
    expect(resultado.error).toMatchObject({ origen: 'banda', registro: '306' });
  });
});

describe('ubicarVus · a block created during the year (CFEM art. 198 Bis)', () => {
  it('applies the VUS of the area declared as the one that contains it', () => {
    const resultado = ubicarVus(
      { ...MANZANA, manzana: '999', manzanaNueva: { codigoArea: '004' } },
      tablas({}),
    );

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(toFixed(resultado.ubicacion.valorUnitarioSuelo, 2)).toBe('1800.00');
    expect(resultado.ubicacion.area.codigo).toBe('004');
    expect(resultado.ubicacion.avisos).toEqual([{ codigo: 'manzana-nueva', codigoArea: '004' }]);
  });

  it('refuses an area code that the municipality does not publish', () => {
    const resultado = ubicarVus(
      { ...MANZANA, manzana: '999', manzanaNueva: { codigoArea: '777' } },
      tablas({}),
    );

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('area-contenedora-desconocida');
  });

  it('refuses the declaration when the block is already published', () => {
    const resultado = ubicarVus({ ...MANZANA, manzanaNueva: { codigoArea: '004' } }, tablas({}));

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('manzana-ya-publicada');
  });

  it('does not look for a band of a block that is not in the tables', () => {
    const resultado = ubicarVus(
      {
        ...MANZANA,
        manzana: '999',
        calleAccesoPrincipal: 'AVENIDA DE LOS FRESNOS',
        manzanaNueva: { codigoArea: '004' },
      },
      tablas({ bandas: [banda({ manzanas: ['999'] })] }),
    );

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.ubicacion.origen).toBe('area');
  });
});

describe('ubicarVus · the state of the edition (section 9 num. 1)', () => {
  it('appraises with an edition in force', () => {
    expect(ubicarVus(MANZANA, tablas({})).ok).toBe(true);
  });

  it('refuses a draft edition', () => {
    const resultado = ubicarVus(
      MANZANA,
      tablas({ ediciones: [{ ejercicio: EJERCICIO, estado: 'draft' }] }),
    );

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('edicion-no-vigente');
    expect(resultado.error).toMatchObject({ estado: 'draft' });
  });

  it('refuses a validated edition outside practice mode', () => {
    const resultado = ubicarVus(
      MANZANA,
      tablas({ ediciones: [{ ejercicio: EJERCICIO, estado: 'validated' }] }),
    );

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('edicion-no-vigente');
  });

  it('accepts a validated edition in explicit practice mode, and says so', () => {
    const resultado = ubicarVus(
      MANZANA,
      tablas({ ediciones: [{ ejercicio: EJERCICIO, estado: 'validated' }] }),
      { modoPractica: true },
    );

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.ubicacion.avisos).toEqual([
      { codigo: 'edicion-en-practica', ejercicio: EJERCICIO, estado: 'validated' },
    ]);
  });

  it('does not warn about an edition in force in practice mode', () => {
    const resultado = ubicarVus(MANZANA, tablas({}), { modoPractica: true });

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.ubicacion.avisos).toEqual([]);
  });

  it('refuses a draft edition even in practice mode', () => {
    const resultado = ubicarVus(
      MANZANA,
      tablas({ ediciones: [{ ejercicio: EJERCICIO, estado: 'draft' }] }),
      { modoPractica: true },
    );

    expect(resultado.ok).toBe(false);
  });

  it('refuses a fiscal year with no tables', () => {
    const resultado = ubicarVus({ ...MANZANA, ejercicio: 2026 }, tablas({}));

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('ejercicio-sin-tablas');
  });
});

describe('ubicarVus feeds valorTerreno', () => {
  it('reproduces the first test case of section 9.1 end to end', () => {
    const resultado = ubicarVus(MANZANA, tablas({}));
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;

    const valor = valorTerreno(
      {
        superficieM2: '250.00',
        frenteM: '8.00',
        fondoM: '31.25',
        posicion: 'intermedio',
        loteBase: resultado.ubicacion.loteBase,
      },
      resultado.ubicacion.valorUnitarioSuelo,
    );

    expect(toFixed(valor.factores.aplicable, 5)).toBe('0.86480');
    expect(toFixed(valor.valorUnitarioAplicable, 2)).toBe('1556.64');
    expect(toFixed(valor.valorCatastralTerreno, 2)).toBe('389160.00');
  });
});
