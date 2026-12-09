/**
 * The synthetic condominiums and their expected results, against the engine of today.
 *
 * The same three promises as test/casos-sinteticos.test.ts: the committed
 * `expected_condominium_results.json` is exactly what the engine computes now; every condominium
 * ends the way its recipe says; and what each recipe claims to teach shows in the result. It reads
 * `data/`, so it is left out of the mutation run (vitest.mutation.config.ts).
 */

import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  leerCondominios,
  resultadosCondominios,
  rutaResultadosCondominios,
  type CondominioCaso,
  type ResultadoCondominioCaso,
  type ResultadoCondominioOk,
} from '../scripts/casos-condominios.ts';
import { EDICION_2027, renderizar, tablasPublicadas, versionDelMotor } from '../scripts/casos-sinteticos.ts';

const casos = leerCondominios(EDICION_2027.ejercicio);
const calculados = resultadosCondominios(casos, tablasPublicadas(EDICION_2027), EDICION_2027, versionDelMotor());
const porClave = new Map<string, ResultadoCondominioCaso>(calculados.results.map((r) => [r.synthetic_key, r]));

function ok(clave: string): ResultadoCondominioOk {
  const resultado = porClave.get(clave);
  if (resultado?.outcome !== 'ok') throw new Error(`${clave} did not appraise`);
  return resultado as ResultadoCondominioOk;
}

const indivisos = (r: ResultadoCondominioOk): string[] => r.units.map((u) => u.undivided_share_pct);

/** What each tag of `teaches` must show in an appraised condominium, given its inputs. */
const ENSENA: Readonly<Record<string, (r: ResultadoCondominioOk, caso: CondominioCaso) => void>> = {
  'undivided-by-authority': (r) => expect(r.undivided.origin).toBe('autoridad-catastral'),
  'equal-undivided': (r) => expect(new Set(indivisos(r)).size).toBe(1),
  'unequal-undivided': (r) => expect(new Set(indivisos(r)).size).toBeGreaterThan(1),
  'undivided-closes-within-tolerance': (r) => {
    expect(r.undivided.sum_pct).not.toBe('100.00000');
    expect(r.outcome).toBe('ok');
  },
  'no-private-land': (r) => {
    expect(r.units.every((u) => u.private_land_m2 === '0.00')).toBe(true);
    expect(r.common_land_m2).toBe(r.land_area_m2);
  },
  'declared-undivided-memoria': (r, caso) => {
    expect(r.undivided.origin).toBe('memoria-descriptiva');
    expect(indivisos(r)).toEqual(caso.units.map((u) => u.undivided_share_pct));
  },
  'declared-undivided-asamblea': (r, caso) => {
    expect(r.undivided.origin).toBe('asamblea');
    expect(indivisos(r)).toEqual(caso.units.map((u) => u.undivided_share_pct));
  },
  'mixed-formula-reglamento': (r) => {
    expect(r.modality).toBe('mixto');
    expect(r.undivided.origin).toBe('autoridad-catastral');
    expect(r.warnings.map((w) => w['codigo'])).not.toContain('indiviso-mixto-del-manual');
  },
  'horizontal-first': (r) => {
    const partes = r.units.map((u) => u.part);
    expect(partes).toEqual(partes.toSorted());
    expect(new Set(partes)).toEqual(new Set(['horizontal', 'vertical']));
  },
  'undivided-recomputed': (r) => {
    expect(r.undivided.origin).toBe('autoridad-catastral');
    expect(r.warnings.map((w) => w['codigo'])).toContain('indivisos-recalculados');
  },
  'common-areas-shared': (r) => {
    expect(r.common_buildings.length).toBeGreaterThan(0);
    for (const unidad of r.units) {
      expect(unidad.common_construction_shares).toHaveLength(r.common_buildings.length);
    }
  },
  'band-land-value': (r) => expect(r.land.origin).toBe('banda'),
  'construction-total-checked': (r, caso) => {
    expect(caso.total_construction_m2).not.toBeNull();
    expect(r.outcome).toBe('ok');
  },
};

describe('the synthetic condominiums of 2027', () => {
  it('commits exactly the expected results the engine computes today', () => {
    expect(readFileSync(rutaResultadosCondominios(EDICION_2027.ejercicio), 'utf8')).toBe(renderizar(calculados));
  });

  it('are fictitious: every key starts with SYN- and is unique', () => {
    const claves = casos.condominiums.map((c) => c.synthetic_key);
    expect(new Set(claves).size).toBe(claves.length);
    for (const clave of claves) expect(clave).toMatch(/^SYN-[A-Z0-9]+(-[A-Z0-9]+)*$/);
  });

  it('cover the three modalities and the three origins of the indiviso', () => {
    expect(new Set(casos.condominiums.map((c) => c.modality))).toEqual(new Set(['horizontal', 'vertical', 'mixto']));
    const origenes = new Set(calculados.results.flatMap((r) => (r.outcome === 'ok' ? [(r as ResultadoCondominioOk).undivided.origin] : [])));
    expect(origenes).toEqual(new Set(['autoridad-catastral', 'memoria-descriptiva', 'asamblea']));
  });

  it('are appraised in practice mode while the edition is validated', () => {
    expect(calculados.edition_state).toBe('validated');
    expect(calculados.practice_mode).toBe(true);
  });

  for (const caso of casos.condominiums) {
    it(`${caso.synthetic_key} (${caso.recipe}) ends as its recipe says: ${caso.expected_outcome}`, () => {
      expect(porClave.get(caso.synthetic_key)?.outcome).toBe(caso.expected_outcome);
    });

    for (const etiqueta of caso.teaches) {
      it(`${caso.synthetic_key} (${caso.recipe}) shows ${etiqueta}`, () => {
        const comprobar = ENSENA[etiqueta];
        if (comprobar === undefined) throw new Error(`no check for teaching tag ${etiqueta}`);
        comprobar(ok(caso.synthetic_key), caso);
      });
    }
  }

  it('a refusal of the condominium says it was the condominium step, with its figures as text', () => {
    const errores = calculados.results.filter((r) => r.outcome !== 'ok');
    expect(errores.length).toBeGreaterThan(0);
    for (const resultado of errores) {
      if (!('error' in resultado)) throw new Error('expected an error');
      expect(resultado.failed_step).toBe('condominium');
      for (const valor of Object.values(resultado.error)) expect(typeof valor).toBe('string');
    }
  });
});
