/**
 * The cases of the parcel simulator, against the engine of today.
 *
 * Promises: the committed `simulator_cases.json` is exactly what the engine writes now; the location
 * the student sees never gives the answer away; the answer of step 1 is always among the published
 * records shown; and the engine accepts that answer. Like casos-sinteticos.test.ts it reads `data/`,
 * so it is left out of the mutation run.
 */

import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { evaluarMedidas, evaluarSuelo, evaluarUbicacion, type RespuestaUbicacion, type UbicacionEsperada } from '../src/index.ts';
import { tablasEnMemoria } from '../src/adaptadores/tablas-en-memoria.ts';
import { casosDelSimulador, manzanasDeAlrededor, rutaCasosDelSimulador, ubicacionEsperada } from '../scripts/casos-simulador.ts';
import {
  EDICION_2027,
  leerCasos,
  renderizar,
  resultadosEsperados,
  tablasPublicadas,
  versionDelMotor,
  type ResultadoCaso,
} from '../scripts/casos-sinteticos.ts';

const tablas = tablasPublicadas(EDICION_2027);
const casos = leerCasos(EDICION_2027.ejercicio);
const resultados = resultadosEsperados(casos, tablas, EDICION_2027, versionDelMotor());
const simulador = casosDelSimulador(casos, resultados, tablas);

/** The student's answer that matches the engine's. */
function respuestaCorrecta(esperada: UbicacionEsperada): RespuestaUbicacion {
  switch (esperada.tipo) {
    case 'area':
      return { tipo: 'area', codigo: esperada.codigo };
    case 'banda':
      return { tipo: 'banda', codigo: esperada.codigos[0] as string };
    case 'banda-ambigua':
      return { tipo: 'banda-ambigua' };
    case 'manzana-fuera-de-tabla':
      return { tipo: 'manzana-fuera-de-tabla' };
  }
}

describe('the surrounding blocks of the sketch', () => {
  const area = { municipio: '001', ejercicio: 2027, codigo: '010', tipo: 'H2', frenteBaseM: '7', fondoBaseM: '15', areaBaseM2: '105', valorUnitarioM2: '100.00' };
  const sinteticas = tablasEnMemoria({
    ediciones: [],
    areas: [
      { ...area, zona: '01', manzanas: ['001', '002', '003', '004', '005', '006', '007'] },
      { ...area, zona: '02', manzanas: ['101', '102'] },
    ],
    bandas: [],
  });
  const alrededor = (zona: string, manzana: string, contenedora: string | null = null) =>
    manzanasDeAlrededor(sinteticas, { municipio: '001', ejercicio: 2027, zona, manzana }, contenedora);

  it('takes two before and two after, and fills from the other side at the ends', () => {
    expect(alrededor('01', '004')).toEqual(['002', '003', '005', '006']);
    expect(alrededor('01', '001')).toEqual(['002', '003', '004', '005']);
    expect(alrededor('01', '002')).toEqual(['001', '003', '004', '005']);
    expect(alrededor('01', '007')).toEqual(['003', '004', '005', '006']);
  });

  it('gives what there is in a short area, and nothing off the table', () => {
    expect(alrededor('02', '102')).toEqual(['101']);
    expect(alrededor('02', '999')).toEqual([]);
  });

  it('takes the first four for a new block, never from the record of another zone', () => {
    expect(alrededor('01', '999', '010')).toEqual(['001', '002', '003', '004']);
    expect(alrededor('02', '999', '010')).toEqual([]);
  });
});

describe('the cases of the parcel simulator', () => {
  it('commits exactly the cases the engine writes today', () => {
    expect(readFileSync(rutaCasosDelSimulador(EDICION_2027.ejercicio), 'utf8')).toBe(renderizar(simulador));
  });

  it('names no file of the repository: a criterio travels with its public key (seccion-N-tema, pendiente-N)', () => {
    const texto = renderizar(simulador);
    expect(texto).not.toMatch(/reglas-valuacion|\.md\b|docs\//);
    const claves = new Set([...texto.matchAll(/"fuente": "criterio",\s*"referencia": "([^"]+)"/g)].map((m) => m[1]));
    expect([...claves].every((c) => /^(seccion-\d+-[a-z]+|pendiente-\d+)$/.test(c ?? ''))).toBe(true);
    expect(claves.size).toBeGreaterThan(0);
  });

  it('has one case per synthetic parcel, in the same order', () => {
    expect(simulador.cases.map((c) => c.synthetic_key)).toEqual(casos.parcels.map((p) => p.synthetic_key));
  });

  it('never shows the area code of the parcel, which is the answer of step 1', () => {
    for (const caso of simulador.cases) expect(caso.location).not.toHaveProperty('area_code');
  });

  it('carries the position and shape of each parcel for the block sketch, exactly as the exercise declares them', () => {
    const porClave = new Map(casos.parcels.map((p) => [p.synthetic_key, p.land]));
    for (const caso of simulador.cases) {
      const terreno = porClave.get(caso.synthetic_key);
      expect(caso.sketch).toMatchObject({ position: terreno?.position, shape: terreno?.shape });
    }
  });

  it('gives the sketch no measurement: frontage, depth and area belong to step 2', () => {
    for (const caso of simulador.cases) {
      expect(Object.keys(caso.sketch).sort()).toEqual(['position', 'shape', 'surrounding_blocks']);
      for (const manzana of caso.sketch.surrounding_blocks) expect(manzana).toMatch(/^\d{3}$/);
    }
  });

  it('surrounds each block only with other published blocks of its own area and zone', () => {
    for (const { synthetic_key, location: u, locate, sketch } of simulador.cases) {
      expect(sketch.surrounding_blocks, synthetic_key).not.toContain(u.block);
      for (const manzana of sketch.surrounding_blocks) {
        const area = tablas.areaDeManzana({ municipio: u.municipality_code, ejercicio: simulador.fiscal_year, zona: u.zone, manzana });
        expect(area?.codigo, `${synthetic_key} ${manzana}`).toBe(locate.area?.code);
      }
    }
  });

  it('has no surrounding blocks off the table (P023) or in an area of a single block (P030)', () => {
    const vacios = simulador.cases.filter((c) => c.sketch.surrounding_blocks.length === 0).map((c) => c.synthetic_key);
    expect(vacios).toEqual(['SYN-2027-P023', 'SYN-2027-P030']);
  });

  it('writes every published figure as text', () => {
    expect(renderizar(simulador)).not.toContain('[object ');
  });

  for (const caso of simulador.cases) {
    it(`${caso.synthetic_key}: the answer of step 1 is among the records shown, and the engine accepts it`, () => {
      const esperada = caso.locate.expected;
      if (esperada.tipo === 'area') expect(caso.locate.area?.code).toBe(esperada.codigo);
      if (esperada.tipo === 'banda' || esperada.tipo === 'banda-ambigua') {
        const mostradas = caso.locate.bands.map((b) => b.code);
        for (const codigo of esperada.codigos) expect(mostradas).toContain(codigo);
      }
      if (esperada.tipo === 'manzana-fuera-de-tabla') {
        expect(caso.locate.area).toBeNull();
        expect(caso.locate.bands).toEqual([]);
      }
      expect(evaluarUbicacion(respuestaCorrecta(esperada), esperada)).toEqual({ correcta: true });
    });
  }

  it('covers the four answers of step 1', () => {
    expect(new Set(simulador.cases.map((c) => c.locate.expected.tipo))).toEqual(
      new Set(['area', 'banda', 'banda-ambigua', 'manzana-fuera-de-tabla']),
    );
  });

  it('has step 2 exactly when the engine located a VUS, and never invents a lot base', () => {
    const porClave = new Map(resultados.results.map((r) => [r.synthetic_key, r]));
    expect(simulador.cases.filter((c) => c.measure === null).map((c) => c.locate.expected.tipo).sort()).toEqual(['banda-ambigua', 'manzana-fuera-de-tabla']);
    for (const { synthetic_key, locate, measure } of simulador.cases) {
      const r = porClave.get(synthetic_key);
      if (measure === null || r?.outcome !== 'ok' || !('land' in r)) {
        expect([measure, r?.outcome === 'ok'], synthetic_key).toEqual([null, false]);
        continue;
      }
      expect(measure.lot_base, synthetic_key).toMatchObject({ ...r.land.lot_base, area_code: locate.area?.code, source: locate.area?.source });
      expect(evaluarMedidas(measure.expected, measure.expected)).toEqual([]);
    }
  });

  it('step 2 agrees with the factors of the expected results', () => {
    const porClave = new Map(resultados.results.map((r) => [r.synthetic_key, r]));
    for (const { synthetic_key, measure } of simulador.cases) {
      const r = porClave.get(synthetic_key);
      if (measure === null || r === undefined || !('land' in r)) continue;
      const { frontage, depth, area } = r.land.factors;
      const baja = [measure.expected.frente, measure.expected.fondo, measure.expected.superficie].map((x) => x === 'con-demerito');
      expect(baja, synthetic_key).toEqual([frontage, depth, area].map((f) => f !== '1.00000'));
    }
  });

  it('an interior parcel shows no frontage', () => {
    for (const c of simulador.cases) if (c.measure !== null) expect(c.measure.parcel.frontage_m === null).toBe(c.sketch.position === 'interior');
  });

  it('has step 3 exactly when it has step 2', () => {
    for (const c of simulador.cases) expect(c.land === null, c.synthetic_key).toBe(c.measure === null);
  });

  it('step 3 carries the figures of the expected results, never others', () => {
    const porClave = new Map(resultados.results.map((r) => [r.synthetic_key, r]));
    for (const { synthetic_key, land } of simulador.cases) {
      const r = porClave.get(synthetic_key);
      if (land === null || r === undefined || !('land' in r)) continue;
      const f = r.land.factors;
      const e = land.expected;
      expect(e.factores.map((x) => x.valor), synthetic_key).toEqual([f.frontage, f.depth, f.irregularity, f.area, f.topography, f.position, f.restriction]);
      expect([e.producto, e.factorAplicable, e.pisoAplicado, e.valorUnitarioSuelo, e.valorUnitarioAplicable, e.valorTerreno], synthetic_key).toEqual([
        f.product,
        f.applicable,
        f.floor_applied,
        r.land.unit_value,
        r.land.applicable_unit_value,
        r.land.value,
      ]);
    }
  });

  it('step 3 accepts its own answer in every case', () => {
    for (const { synthetic_key, land } of simulador.cases) {
      if (land === null) continue;
      const e = land.expected;
      const respuesta = {
        factores: Object.fromEntries(e.factores.filter((x) => x.dado === null && x.factor !== 'posicion').map((x) => [x.factor, x.valor])),
        posicion: e.posicion,
        factorAplicable: e.factorAplicable,
        valorUnitario: e.valorUnitarioAplicable,
        valorTerreno: e.valorTerreno,
      };
      expect(evaluarSuelo(respuesta, e), synthetic_key).toEqual({ avisos: [], errores: [], conTusValores: [] });
      expect(e.vistaPrevia.find((v) => v.posicion === e.posicion)?.cifras?.valorTerreno, synthetic_key).toBe(e.valorTerreno);
    }
  });

  it('step 3 of P010 (interior) leaves only FP to write; P015 applies the floor', () => {
    const caso = (clave: string) => simulador.cases.find((c) => c.synthetic_key === clave)?.land?.expected;
    expect(caso('SYN-2027-P010')?.factores.filter((x) => x.dado === null).map((x) => x.simbolo)).toEqual(['FP']);
    expect(caso('SYN-2027-P015')?.pisoAplicado).toBe(true);
  });

  it('refuses an outcome that step 1 cannot answer', () => {
    const otro = { synthetic_key: 'SYN-X', recipe: 'x', outcome: 'tipologia-no-publicada' } as unknown as ResultadoCaso;
    expect(() => ubicacionEsperada(otro)).toThrow(/step 1 has no answer/);
  });
});
