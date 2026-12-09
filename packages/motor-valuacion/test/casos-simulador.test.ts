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

import { evaluarUbicacion, type RespuestaUbicacion, type UbicacionEsperada } from '../src/index.ts';
import { casosDelSimulador, rutaCasosDelSimulador, ubicacionEsperada } from '../scripts/casos-simulador.ts';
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

describe('the cases of the parcel simulator', () => {
  it('commits exactly the cases the engine writes today', () => {
    expect(readFileSync(rutaCasosDelSimulador(EDICION_2027.ejercicio), 'utf8')).toBe(renderizar(simulador));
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
      expect(caso.sketch).toEqual({ position: terreno?.position, shape: terreno?.shape });
    }
  });

  it('gives the sketch no measurement: frontage, depth and area belong to step 2', () => {
    for (const caso of simulador.cases) expect(Object.keys(caso.sketch).sort()).toEqual(['position', 'shape']);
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

  it('refuses an outcome that step 1 cannot answer', () => {
    const otro = { synthetic_key: 'SYN-X', recipe: 'x', outcome: 'tipologia-no-publicada' } as unknown as ResultadoCaso;
    expect(() => ubicacionEsperada(otro)).toThrow(/step 1 has no answer/);
  });
});
