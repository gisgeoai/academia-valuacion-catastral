/**
 * The synthetic parcels and their expected results, against the engine of today.
 *
 * Three promises: the committed `expected_results.json` is exactly what the engine computes now
 * (so a change that moves a figure cannot merge without regenerating it); every parcel ends the way
 * its recipe says (an appraisal, or the error it was built to teach); and what each recipe claims to
 * teach shows in the result. Like `tablas-publicadas.test.ts`, it reads `data/`, so it is left out
 * of the mutation run (vitest.mutation.config.ts).
 */

import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  EDICION_2027,
  leerCasos,
  renderizar,
  resultadosEsperados,
  rutaResultados,
  tablasPublicadas,
  versionDelMotor,
  type ResultadoCaso,
  type ResultadoOk,
} from '../scripts/casos-sinteticos.ts';

const casos = leerCasos(EDICION_2027.ejercicio);
const calculados = resultadosEsperados(casos, tablasPublicadas(EDICION_2027), EDICION_2027, versionDelMotor());
const porClave = new Map<string, ResultadoCaso>(calculados.results.map((r) => [r.synthetic_key, r]));

function ok(clave: string): ResultadoOk {
  const resultado = porClave.get(clave);
  if (resultado?.outcome !== 'ok') throw new Error(`${clave} did not appraise`);
  return resultado as ResultadoOk;
}

/** What each tag of `teaches` must show in an appraised result. */
const ENSENA: Readonly<Record<string, (r: ResultadoOk) => void>> = {
  'land-factor-one': (r) => expect(r.land.factors.applicable).toBe('1.00000'),
  'depth-below-one': (r) => expect(Number(r.land.factors.depth)).toBeLessThan(1),
  'frontage-below-one': (r) => expect(Number(r.land.factors.frontage)).toBeLessThan(1),
  'area-below-one': (r) => expect(Number(r.land.factors.area)).toBeLessThan(1),
  'depth-halved-one': (r) => expect(r.land.factors.depth).toBe('1.00000'),
  'interior-half': (r) => {
    expect(r.land.factors.applicable).toBe('0.50000');
    expect(r.land.factors.floor_applied).toBe(false);
  },
  'irregular-below-one': (r) => expect(Number(r.land.factors.irregularity)).toBeLessThan(1),
  'slope-below-one': (r) => expect(Number(r.land.factors.topography)).toBeLessThan(1),
  'restriction-below-one': (r) => expect(Number(r.land.factors.restriction)).toBeLessThan(1),
  'restriction-half': (r) => expect(r.land.factors.restriction).toBe('0.50000'),
  'land-floor': (r) => {
    expect(r.land.factors.floor_applied).toBe(true);
    expect(r.land.factors.applicable).toBe('0.50000');
  },
  'from-band': (r) => expect(r.land.origin).toBe('banda'),
  'from-area': (r) => expect(r.land.origin).toBe('area'),
  'units-m2-ml-m3': (r) => expect(r.buildings.map((b) => b.unit)).toEqual(['M2', 'ML', 'M3']),
  'age-floor': (r) => expect(r.buildings[0]?.factors.age).toBe('0.60000'),
  'levels-above-one': (r) => expect(Number(r.buildings[0]?.factors.levels)).toBeGreaterThan(1),
  'bad-grade-direct': (r) => {
    expect(r.buildings[0]?.factors.age_and_levels_cancelled).toBe(true);
    expect(r.buildings[0]?.factors.applicable).toBe('0.40000');
  },
  'useful-life-from-manual': (r) => {
    expect(r.buildings.map((b) => b.useful_life_source)).toContain('solo-manual');
    expect(r.buildings.map((b) => b.useful_life_source)).toContain('reglamento-y-manual');
  },
  'ruinous-direct': (r) => {
    expect(r.buildings[0]?.factors.age_and_levels_cancelled).toBe(true);
    expect(r.buildings[0]?.factors.applicable).toBe('0.08000');
    expect(r.buildings[0]?.factors.floor_applied).toBe(false);
  },
};

describe('the synthetic parcels of 2027', () => {
  it('commits exactly the expected results the engine computes today', () => {
    expect(readFileSync(rutaResultados(EDICION_2027.ejercicio), 'utf8')).toBe(renderizar(calculados));
  });

  it('write every figure as text, never an object coerced to a string', () => {
    expect(renderizar(calculados)).not.toContain('[object ');
  });

  it('write the lot base of every appraised parcel as a measurement with two decimals', () => {
    const medidas = calculados.results
      .filter((r): r is ResultadoOk => r.outcome === 'ok')
      .flatMap((r) => [r.land.lot_base.depth_m, r.land.lot_base.area_m2]);
    expect(medidas.length).toBeGreaterThan(0);
    for (const m of medidas) {
      expect(m).toMatch(/^[0-9]+\.[0-9]{2}$/);
      expect(Number(m)).toBeGreaterThan(0);
    }
  });

  it('are fictitious: every key starts with SYN- and is unique', () => {
    const claves = casos.parcels.map((c) => c.synthetic_key);
    expect(new Set(claves).size).toBe(claves.length);
    for (const clave of claves) expect(clave).toMatch(/^SYN-[A-Z0-9]+(-[A-Z0-9]+)*$/);
  });

  it('cover the six positions in the block and both shapes', () => {
    const posiciones = new Set(casos.parcels.map((c) => c.land.position));
    expect([...posiciones].toSorted()).toEqual(
      ['cabecero', 'esquinero', 'frentes-no-contiguos', 'interior', 'intermedio', 'manzanero'],
    );
    expect(new Set(casos.parcels.map((c) => c.land.shape))).toEqual(new Set(['regular', 'irregular']));
  });

  it('are appraised in practice mode while the edition is validated', () => {
    expect(calculados.edition_state).toBe('validated');
    expect(calculados.practice_mode).toBe(true);
  });

  for (const caso of casos.parcels) {
    it(`${caso.synthetic_key} (${caso.recipe}) ends as its recipe says: ${caso.expected_outcome}`, () => {
      expect(porClave.get(caso.synthetic_key)?.outcome).toBe(caso.expected_outcome);
    });

    for (const etiqueta of caso.teaches) {
      it(`${caso.synthetic_key} (${caso.recipe}) shows ${etiqueta}`, () => {
        const resultado = ok(caso.synthetic_key);
        if (etiqueta.startsWith('warning:')) {
          expect(resultado.warnings.map((w) => w['codigo'])).toContain(etiqueta.slice('warning:'.length));
          return;
        }
        const comprobar = ENSENA[etiqueta];
        if (comprobar === undefined) throw new Error(`no check for teaching tag ${etiqueta}`);
        comprobar(resultado);
      });
    }
  }

  it('the ambiguous band is refused with both candidates, and never picked', () => {
    const ambigua = casos.parcels.find((c) => c.expected_outcome === 'banda-ambigua');
    const resultado = porClave.get(ambigua?.synthetic_key ?? '');
    expect(resultado?.outcome).toBe('banda-ambigua');
    if (resultado === undefined || !('error' in resultado)) throw new Error('expected an error');
    expect(resultado.failed_step).toBe('land-unit-value');
    expect((resultado.error['candidatos'] as readonly unknown[]).length).toBeGreaterThan(1);
  });
});
