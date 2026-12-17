/**
 * Precision of the VUS lookup against the whole 2027 edition (docs/reglas-valuacion.md sections 3.1
 * and 3.2; Manual IV.4.1, pasos PRIMERO and SEGUNDO; CFEM arts. 189–191).
 *
 * Every zone and block the decree publishes, and every street with a band in each block, is asked to
 * `ubicarVus`. The oracle is built here from the raw text of the CSVs, without the engine's adapters
 * and without its street normalization, so the test does not grade the engine with its own reading:
 * - a block gives the VUS of the area that lists it, with that row's page and line;
 * - a street with a band in the block gives the band's VUS for the whole lot, never an average;
 * - where the same street of a block carries two different values, the engine refuses to choose
 *   (8 blocks in 2027, pending num. 4 of section 10), and where it repeats one value it gives it.
 * Expected result: 100 % of the published records located exactly, to the cent.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { leerAreasPublicadas, leerBandasPublicadas } from '../src/adaptadores/csv-tablas.ts';
import { tablasEnMemoria } from '../src/adaptadores/tablas-en-memoria.ts';
import { toFixed } from '../src/decimal.ts';
import { ubicarVus } from '../src/vus.ts';

const EJERCICIO = 2027;
const RAIZ = `../../data/land_values/${EJERCICIO}`;

function filas(texto: string): Record<string, string>[] {
  const [encabezado, ...resto] = texto.trim().split(/\r?\n/);
  const columnas = encabezado!.split(',');
  return resto.map((linea) => {
    // Street names carry no commas in these files (the pipeline quotes none); a quoted field would
    // break the count and fail the test, which is the point.
    const c = linea.split(',');
    if (c.length !== columnas.length) throw new Error(`unexpected row: ${linea}`);
    return Object.fromEntries(columnas.map((k, i) => [k, c[i]!]));
  });
}

/** Independent of the engine: case, accents and repeated spaces ignored, nothing expanded. */
function llaveCalle(calle: string): string {
  return calle.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().replace(/\s+/g, ' ').trim();
}

const carpetas = existsSync(RAIZ)
  ? readdirSync(RAIZ, { withFileTypes: true })
      .filter((e) => e.isDirectory() && existsSync(join(RAIZ, e.name, 'homogeneous_areas.csv')))
      .map((e) => e.name)
      .toSorted()
  : [];

const textosAreas = carpetas.map((c) => readFileSync(join(RAIZ, c, 'homogeneous_areas.csv'), 'utf8'));
const textosBandas = carpetas.map((c) => readFileSync(join(RAIZ, c, 'value_bands.csv'), 'utf8'));

const tablas = tablasEnMemoria({
  ediciones: [{ ejercicio: EJERCICIO, estado: 'in_force' }],
  areas: textosAreas.flatMap((t) => leerAreasPublicadas(t, EJERCICIO)),
  bandas: textosBandas.flatMap((t) => leerBandasPublicadas(t, EJERCICIO)),
});

interface EsperadoArea {
  readonly codigo: string;
  readonly vus: string;
  readonly pagina: number;
  readonly linea: number;
}

// Oracle of areas: municipality|zone|block → the row that lists the block.
const porManzana = new Map<string, EsperadoArea>();
for (const texto of textosAreas) {
  for (const f of filas(texto)) {
    for (const manzana of f['blocks']!.split('|').filter((m) => m !== '')) {
      porManzana.set(`${f['municipality_code']}|${f['zone']}|${manzana}`, {
        codigo: f['cod']!,
        vus: f['value_per_m2']!,
        pagina: Number(f['source_page']),
        linea: Number(f['source_line']),
      });
    }
  }
}

// Oracle of bands: municipality|zone|block|street → the published values (one per band row).
const porCalle = new Map<string, { calle: string; valores: Set<string>; codigos: Set<string> }>();
for (const texto of textosBandas) {
  for (const f of filas(texto)) {
    if (f['value_per_m2'] === '') continue;
    for (const manzana of f['blocks']!.split('|').filter((m) => m !== '')) {
      const llave = `${f['municipality_code']}|${f['zone']}|${manzana}|${llaveCalle(f['street_name']!)}`;
      const registro = porCalle.get(llave) ?? { calle: f['street_name']!, valores: new Set(), codigos: new Set() };
      registro.valores.add(f['value_per_m2']!);
      registro.codigos.add(f['cod']!);
      porCalle.set(llave, registro);
    }
  }
}

describe('precision of the VUS lookup over the whole 2027 edition', () => {
  it('has the whole edition to sweep', () => {
    expect(carpetas).toHaveLength(125);
    expect(porManzana.size).toBeGreaterThan(180_000);
    expect(porCalle.size).toBeGreaterThan(10_000);
  });

  it('locates the area VUS, to the cent, of every published block, with its page and line', () => {
    const fallas: string[] = [];
    for (const [llave, esperado] of porManzana) {
      const [municipio, zona, manzana] = llave.split('|') as [string, string, string];
      const r = ubicarVus({ municipio, ejercicio: EJERCICIO, zona, manzana }, tablas);
      if (!r.ok) {
        fallas.push(`${llave}: ${r.error.codigo}`);
        continue;
      }
      const u = r.ubicacion;
      if (
        u.origen !== 'area' ||
        u.area.codigo !== esperado.codigo ||
        toFixed(u.valorUnitarioSuelo, 2) !== esperado.vus ||
        u.fuente?.pagina !== esperado.pagina ||
        u.fuente?.linea !== esperado.linea
      ) {
        fallas.push(`${llave}: got ${u.origen} ${u.area.codigo} ${toFixed(u.valorUnitarioSuelo, 2)} p${u.fuente?.pagina}`);
      }
    }
    expect(fallas.slice(0, 20)).toEqual([]);
    expect(fallas).toHaveLength(0);
  });

  it('takes the band of the main access, to the cent, for every street with a band in every block', () => {
    const fallas: string[] = [];
    let ambiguas = 0;
    const manzanasAmbiguas = new Set<string>();
    for (const [llave, esperado] of porCalle) {
      const [municipio, zona, manzana] = llave.split('|') as [string, string, string];
      const r = ubicarVus(
        { municipio, ejercicio: EJERCICIO, zona, manzana, calleAccesoPrincipal: esperado.calle },
        tablas,
      );
      if (esperado.valores.size > 1) {
        // Two values for one street of one block: the engine must refuse, never average.
        if (r.ok || r.error.codigo !== 'banda-ambigua') fallas.push(`${llave}: should be ambiguous`);
        ambiguas += 1;
        manzanasAmbiguas.add(`${municipio}|${zona}|${manzana}`);
        continue;
      }
      if (!r.ok) {
        fallas.push(`${llave}: ${r.error.codigo}`);
        continue;
      }
      const [vus] = [...esperado.valores];
      const u = r.ubicacion;
      if (u.origen !== 'banda' || toFixed(u.valorUnitarioSuelo, 2) !== vus) {
        fallas.push(`${llave}: got ${u.origen} ${toFixed(u.valorUnitarioSuelo, 2)}, decree ${vus}`);
      }
      if ([...(u.banda?.codigos ?? [])].toSorted().join() !== [...esperado.codigos].toSorted().join()) {
        fallas.push(`${llave}: band codes ${u.banda?.codigos.join()} vs ${[...esperado.codigos].join()}`);
      }
      // The lot base stays the one of the area that contains the block (section 3.3).
      const area = porManzana.get(`${municipio}|${zona}|${manzana}`);
      if (area !== undefined && u.area.codigo !== area.codigo) fallas.push(`${llave}: lot base of area ${u.area.codigo}`);
    }
    expect(fallas.slice(0, 20)).toEqual([]);
    expect(manzanasAmbiguas.size).toBe(8);
    expect(ambiguas).toBeGreaterThanOrEqual(8);
  });

  it('gives the area VUS when the main access faces a street without a band, and says so', () => {
    // Cuautitlán, zone 01, block 028 has bands; a street the decree does not list keeps the area VUS.
    const r = ubicarVus(
      { municipio: '001', ejercicio: EJERCICIO, zona: '01', manzana: '028', calleAccesoPrincipal: 'CALLE QUE NO EXISTE' },
      tablas,
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.ubicacion.origen).toBe('area');
    expect(r.ubicacion.avisos.map((a) => a.codigo)).toContain('calle-sin-banda');
  });
});
