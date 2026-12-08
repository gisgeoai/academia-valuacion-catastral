/**
 * Integration check against the published tables of the 125 municipalities.
 *
 * The unit tests appraise with invented figures; this one feeds the adapters the real text of
 * `data/land_values/2027/` to prove three things about the whole edition: the CSV adapter reads
 * every row, the in-memory adapter can index them (so the invariants of V4 that the engine relies
 * on do hold in the published data), and the control record of the protocol locates its VUS.
 *
 * It is the only test that touches the file system, and it is the caller — not the engine — doing
 * the reading, with the Node surface that `test/node-minimo.d.ts` declares. The path is relative to
 * the package, which is where both `npm test` and the CI job run.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  leerAreasPublicadas,
  leerBandasPublicadas,
  leerValoresConstruccion,
} from '../src/adaptadores/csv-tablas.ts';
import { tablasEnMemoria } from '../src/adaptadores/tablas-en-memoria.ts';
import { UNIDADES_DE_MEDIDA, VIDAS_UTILES } from '../src/construccion.ts';
import { toFixed } from '../src/decimal.ts';
import { vidaUtilDeTipologia } from '../src/vida-util.ts';
import { ubicarVuc } from '../src/vuc.ts';
import { ubicarVus } from '../src/vus.ts';
import type { AreaHomogenea, BandaValor } from '../src/puertos/tablas-suelo.ts';

const EJERCICIO = 2027;
const RAIZ = `../../data/land_values/${EJERCICIO}`;
const CATALOGO = `../../data/catalogs/${EJERCICIO}/construction_unit_values.csv`;

/** Counts of the full sweep (data-pipeline/protocolo_validacion.md section 6). */
const AREAS_CARGABLES = 9092;
const BANDAS = 2987;
const MUNICIPIOS = 125;

function municipios(): readonly string[] {
  if (!existsSync(RAIZ)) {
    throw new Error(`the published tables are not at ${RAIZ}: run this test from the package`);
  }
  return readdirSync(RAIZ, { withFileTypes: true })
    .filter(
      (entrada) =>
        entrada.isDirectory() && existsSync(join(RAIZ, entrada.name, 'homogeneous_areas.csv')),
    )
    .map((entrada) => entrada.name)
    .toSorted();
}

describe('the published tables of the 2027 edition', () => {
  const carpetas = municipios();
  const areas: AreaHomogenea[] = [];
  const bandas: BandaValor[] = [];
  for (const carpeta of carpetas) {
    areas.push(
      ...leerAreasPublicadas(
        readFileSync(join(RAIZ, carpeta, 'homogeneous_areas.csv'), 'utf8'),
        EJERCICIO,
      ),
    );
    bandas.push(
      ...leerBandasPublicadas(
        readFileSync(join(RAIZ, carpeta, 'value_bands.csv'), 'utf8'),
        EJERCICIO,
      ),
    );
  }

  it('reads the whole edition: 125 municipalities, 9,092 areas and 2,987 bands', () => {
    expect(carpetas).toHaveLength(MUNICIPIOS);
    expect(areas).toHaveLength(AREAS_CARGABLES);
    expect(bandas).toHaveLength(BANDAS);
  });

  it('indexes without breaking an invariant of V4', () => {
    expect(() =>
      tablasEnMemoria({
        ediciones: [{ ejercicio: EJERCICIO, estado: 'validated' }],
        areas,
        bandas,
      }),
    ).not.toThrow();
  });

  it('locates the VUS of the control record: Cuautitlán, zone 01, block 019, page 3', () => {
    const tablas = tablasEnMemoria({
      ediciones: [{ ejercicio: EJERCICIO, estado: 'validated' }],
      areas,
      bandas,
    });

    const resultado = ubicarVus(
      { municipio: '001', ejercicio: EJERCICIO, zona: '01', manzana: '019' },
      tablas,
      { modoPractica: true },
    );

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.ubicacion.origen).toBe('area');
    expect(resultado.ubicacion.area.codigo).toBe('004');
    expect(resultado.ubicacion.area.tipo).toBe('H3');
    expect(toFixed(resultado.ubicacion.valorUnitarioSuelo, 2)).toBe('3263.00');
    expect(toFixed(resultado.ubicacion.loteBase.fondoBaseM, 2)).toBe('15.00');
    expect(toFixed(resultado.ubicacion.loteBase.areaBaseM2, 2)).toBe('105.00');
    expect(resultado.ubicacion.fuente?.pagina).toBe(3);
  });

  it('refuses the whole edition while it is not in force', () => {
    const tablas = tablasEnMemoria({
      ediciones: [{ ejercicio: EJERCICIO, estado: 'validated' }],
      areas,
      bandas,
    });

    const resultado = ubicarVus(
      { municipio: '001', ejercicio: EJERCICIO, zona: '01', manzana: '019' },
      tablas,
    );

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('edicion-no-vigente');
  });

  it('takes the band of the main access where the decree publishes one', () => {
    const tablas = tablasEnMemoria({
      ediciones: [{ ejercicio: EJERCICIO, estado: 'in_force' }],
      areas,
      bandas,
    });

    const resultado = ubicarVus(
      {
        municipio: '001',
        ejercicio: EJERCICIO,
        zona: '01',
        manzana: '028',
        calleAccesoPrincipal: 'avenida de los fresnos',
      },
      tablas,
    );

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.ubicacion.origen).toBe('banda');
    expect(resultado.ubicacion.banda?.codigos).toEqual(['306']);
    expect(toFixed(resultado.ubicacion.valorUnitarioSuelo, 2)).toBe('3411.00');
    // The lot base is still the one of the area that contains the block (section 3.3).
    expect(resultado.ubicacion.area.codigo).toBe('008');
  });

  it('refuses to choose where the same street of a block has two published values', () => {
    const tablas = tablasEnMemoria({
      ediciones: [{ ejercicio: EJERCICIO, estado: 'in_force' }],
      areas,
      bandas,
    });

    // Tepotzotlán, zone 01, block 005: AVENIDA INSURGENTES is published as band 300 at $1,790.00 and
    // as band 311 at $1,962.00 (pending num. 4 of docs/reglas-valuacion.md, section 10).
    const resultado = ubicarVus(
      {
        municipio: '006',
        ejercicio: EJERCICIO,
        zona: '01',
        manzana: '005',
        calleAccesoPrincipal: 'AVENIDA INSURGENTES',
      },
      tablas,
    );

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('banda-ambigua');
    expect(resultado.error).toMatchObject({
      candidatos: [
        { codigo: '300', valorUnitarioM2: '1790.00' },
        { codigo: '311', valorUnitarioM2: '1962.00' },
      ],
    });
  });
});

describe('the published table of construction values of the 2027 edition', () => {
  const valoresConstruccion = leerValoresConstruccion(readFileSync(CATALOGO, 'utf8'), EJERCICIO);
  const tablas = tablasEnMemoria({
    ediciones: [{ ejercicio: EJERCICIO, estado: 'in_force' }],
    areas: [],
    bandas: [],
    valoresConstruccion,
  });

  it('reads the 119 typologies the decree publishes, on pages 722 to 724', () => {
    expect(valoresConstruccion).toHaveLength(119);
    expect(new Set(valoresConstruccion.map((v) => v.fuente?.pagina))).toEqual(
      new Set([722, 723, 724]),
    );
    expect(tablas.tipologiasPublicadas(EJERCICIO)).toHaveLength(119);
  });

  it('publishes every value in one of the five units of measurement, and above zero', () => {
    for (const valor of valoresConstruccion) {
      expect(UNIDADES_DE_MEDIDA).toContain(valor.unidad);
      const ubicado = ubicarVuc({ ejercicio: EJERCICIO, tipologia: valor.tipologia }, tablas);
      expect(ubicado.ok).toBe(true);
    }
  });

  it('locates the first typology of the table: HA1, BAJA, M2, $1,475.00 on page 722', () => {
    const resultado = ubicarVuc({ ejercicio: EJERCICIO, tipologia: 'ha1' }, tablas);

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.ubicacion.tipologia).toBe('HA1');
    expect(resultado.ubicacion.categoria).toBe('BAJA');
    expect(resultado.ubicacion.unidad).toBe('M2');
    expect(toFixed(resultado.ubicacion.valorUnitarioConstruccion, 2)).toBe('1475.00');
    expect(resultado.ubicacion.fuente?.pagina).toBe(722);
  });

  // The cuadro of RCAT art. 48 fr. I (reforma 17-mar-2023) assigns a useful life to 110 typologies,
  // and the 2027 tables price 119. These nine are described in the Reglamento's catalogue of
  // typologies but left out of that cuadro, so their factor of age has no basis in the norm.
  it('prices nine typologies that RCAT art. 48 fr. I gives no useful life', () => {
    const sinVidaUtil = valoresConstruccion
      .filter((valor) => !vidaUtilDeTipologia(valor.tipologia).ok)
      .map((valor) => valor.tipologia)
      .toSorted();

    expect(sinVidaUtil).toEqual(['EQ1', 'EQ2', 'ER1', 'ER2', 'ES1', 'ES2', 'IK4', 'IQ2', 'QE3']);
    expect(valoresConstruccion).toHaveLength(119);
  });

  it('gives the other 110 priced typologies one of the six published useful lives', () => {
    for (const valor of valoresConstruccion) {
      const vida = vidaUtilDeTipologia(valor.tipologia);
      if (!vida.ok) continue;
      expect(UNIDADES_DE_MEDIDA).toContain(valor.unidad);
      expect(VIDAS_UTILES).toContain(vida.vidaUtilAnios);
    }
    expect(valoresConstruccion.filter((v) => vidaUtilDeTipologia(v.tipologia).ok)).toHaveLength(110);
  });

  it('locates EN1, the value the maintainer verified by hand on page 724', () => {
    const resultado = ubicarVuc({ ejercicio: EJERCICIO, tipologia: 'EN1' }, tablas);

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(toFixed(resultado.ubicacion.valorUnitarioConstruccion, 2)).toBe('5835.00');
    expect(resultado.ubicacion.fuente?.pagina).toBe(724);
  });
});
