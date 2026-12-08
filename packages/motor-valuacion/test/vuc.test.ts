import { describe, expect, it } from 'vitest';

import { tablasEnMemoria } from '../src/adaptadores/tablas-en-memoria.ts';
import { valorUnidadConstructiva } from '../src/construccion.ts';
import { toFixed } from '../src/decimal.ts';
import { normalizaTipologia, ubicarVuc } from '../src/vuc.ts';
import type { EdicionTablas } from '../src/puertos/publicacion.ts';
import type { ValorUnitarioConstruccion } from '../src/puertos/tablas-construccion.ts';

const EJERCICIO = 2027;

/** Public figures of the Decreto 386, pág. 722 (Gaceta del Gobierno, 2-dic-2026). */
function valor(overrides: Partial<ValorUnitarioConstruccion> = {}): ValorUnitarioConstruccion {
  return {
    ejercicio: EJERCICIO,
    tipologia: 'HA1',
    categoria: 'BAJA',
    unidad: 'M2',
    valorUnitario: '1475.00',
    fuente: { pagina: 722 },
    ...overrides,
  };
}

const EN_VIGOR: EdicionTablas = { ejercicio: EJERCICIO, estado: 'in_force' };

function tablas(input: {
  readonly ediciones?: readonly EdicionTablas[];
  readonly valoresConstruccion?: readonly ValorUnitarioConstruccion[];
}) {
  return tablasEnMemoria({
    ediciones: input.ediciones ?? [EN_VIGOR],
    areas: [],
    bandas: [],
    valoresConstruccion: input.valoresConstruccion ?? [valor()],
  });
}

describe('normalizaTipologia', () => {
  it('ignores case and surrounding spaces, and nothing else', () => {
    expect(normalizaTipologia(' hb3 ')).toBe('HB3');
    expect(normalizaTipologia('HA1')).toBe('HA1');
  });
});

describe('ubicarVuc', () => {
  it('takes the published value, its category and its unit of measurement', () => {
    const resultado = ubicarVuc({ ejercicio: EJERCICIO, tipologia: 'HA1' }, tablas({}));

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(toFixed(resultado.ubicacion.valorUnitarioConstruccion, 2)).toBe('1475.00');
    expect(resultado.ubicacion.tipologia).toBe('HA1');
    expect(resultado.ubicacion.categoria).toBe('BAJA');
    expect(resultado.ubicacion.unidad).toBe('M2');
    expect(resultado.ubicacion.fuente?.pagina).toBe(722);
    expect(resultado.ubicacion.avisos).toEqual([]);
  });

  it('finds the typology however the caller wrote the code', () => {
    const resultado = ubicarVuc({ ejercicio: EJERCICIO, tipologia: ' ha1 ' }, tablas({}));

    expect(resultado.ok).toBe(true);
  });

  it('carries the category with the notes the decree prints', () => {
    const resultado = ubicarVuc(
      { ejercicio: EJERCICIO, tipologia: 'IK3' },
      tablas({
        valoresConstruccion: [
          valor({
            tipologia: 'IK3',
            categoria: 'ALTA (Elevado concreto)',
            unidad: 'M3',
            valorUnitario: '16789.00',
            fuente: { pagina: 723 },
          }),
        ],
      }),
    );

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.ubicacion.categoria).toBe('ALTA (Elevado concreto)');
    expect(resultado.ubicacion.unidad).toBe('M3');
  });

  it('works with a table that carries no source, as a fixture of a lesson does', () => {
    const resultado = ubicarVuc(
      { ejercicio: EJERCICIO, tipologia: 'HA1' },
      tablasEnMemoria({
        ediciones: [EN_VIGOR],
        areas: [],
        bandas: [],
        valoresConstruccion: [
          {
            ejercicio: EJERCICIO,
            tipologia: 'HA1',
            categoria: 'BAJA',
            unidad: 'M2',
            valorUnitario: '1475.00',
          },
        ],
      }),
    );

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    // The property is absent, not present and undefined: with exactOptionalPropertyTypes those are
    // different things, and a lesson that prints «page undefined» is a bug.
    expect('fuente' in resultado.ubicacion).toBe(false);
  });

  it('refuses a typology the table does not list', () => {
    const resultado = ubicarVuc({ ejercicio: EJERCICIO, tipologia: 'ZZ9' }, tablas({}));

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('tipologia-fuera-de-tabla');
    expect(resultado.error.mensaje).toContain('ZZ9');
  });

  it('refuses an edition with no construction values loaded', () => {
    const resultado = ubicarVuc(
      { ejercicio: EJERCICIO, tipologia: 'HA1' },
      tablasEnMemoria({ ediciones: [EN_VIGOR], areas: [], bandas: [] }),
    );

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('tipologia-fuera-de-tabla');
  });

  it('refuses a typology published without a value', () => {
    const resultado = ubicarVuc(
      { ejercicio: EJERCICIO, tipologia: 'HA1' },
      tablas({ valoresConstruccion: [valor({ valorUnitario: '0.00' })] }),
    );

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('sin-valor-publicado');
  });
});

describe('ubicarVuc · the state of the edition is the same rule as for land', () => {
  it('refuses a draft edition', () => {
    const resultado = ubicarVuc(
      { ejercicio: EJERCICIO, tipologia: 'HA1' },
      tablas({ ediciones: [{ ejercicio: EJERCICIO, estado: 'draft' }] }),
    );

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('edicion-no-vigente');
  });

  it('accepts a validated edition in practice mode, and says so', () => {
    const resultado = ubicarVuc(
      { ejercicio: EJERCICIO, tipologia: 'HA1' },
      tablas({ ediciones: [{ ejercicio: EJERCICIO, estado: 'validated' }] }),
      { modoPractica: true },
    );

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.ubicacion.avisos).toEqual([
      { codigo: 'edicion-en-practica', ejercicio: EJERCICIO, estado: 'validated' },
    ]);
  });

  it('refuses a fiscal year with no tables', () => {
    const resultado = ubicarVuc({ ejercicio: 2026, tipologia: 'HA1' }, tablas({}));

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('ejercicio-sin-tablas');
  });
});

describe('ubicarVuc feeds valorUnidadConstructiva', () => {
  it('values a unit with the located VUC and the published unit of measurement', () => {
    const resultado = ubicarVuc({ ejercicio: EJERCICIO, tipologia: 'HA1' }, tablas({}));
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;

    const valorUnidad = valorUnidadConstructiva({
      cantidad: '60.00',
      unidad: resultado.ubicacion.unidad,
      valorUnitarioConstruccion: resultado.ubicacion.valorUnitarioConstruccion,
      tipologia: resultado.ubicacion.tipologia,
      anios: 5,
      vidaUtilAnios: 15,
      conservacion: 'bueno',
      niveles: 1,
    });

    // FEC = 1 − 5 × 0.02667 = 0.86665; 1475.00 × 0.86665 = 1278.308... -> 1278.31
    expect(toFixed(valorUnidad.factores.aplicable, 5)).toBe('0.86665');
    expect(toFixed(valorUnidad.valorUnitarioAplicable, 2)).toBe('1278.31');
    expect(toFixed(valorUnidad.valor, 2)).toBe('76698.60');
    expect(valorUnidad.tipologia).toBe('HA1');
  });
});

describe('tablasEnMemoria · construction values', () => {
  it('lists every typology of the edition, in published order', () => {
    const tabla = tablas({
      valoresConstruccion: [valor(), valor({ tipologia: 'HA2', valorUnitario: '2175.00' })],
    });

    expect(tabla.tipologiasPublicadas(EJERCICIO).map((v) => v.tipologia)).toEqual(['HA1', 'HA2']);
    expect(tabla.tipologiasPublicadas(2026)).toEqual([]);
  });

  it('refuses the same typology twice in one edition', () => {
    expect(() => tablas({ valoresConstruccion: [valor(), valor()] })).toThrow(/HA1/);
  });

  it('accepts the same typology in two editions', () => {
    const tabla = tablasEnMemoria({
      ediciones: [EN_VIGOR, { ejercicio: 2028, estado: 'draft' }],
      areas: [],
      bandas: [],
      valoresConstruccion: [valor(), valor({ ejercicio: 2028, valorUnitario: '1600.00' })],
    });

    expect(tabla.valorUnitarioConstruccion({ ejercicio: 2028, tipologia: 'HA1' })?.valorUnitario).toBe(
      '1600.00',
    );
  });
});
