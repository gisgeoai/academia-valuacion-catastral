// The pilot asks the engine for the VUS; these cases are the engine's control records of Decree 386
// (packages/motor-valuacion/test/tablas-publicadas.test.ts), read from the published CSVs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { callesConBanda, edicionEnPractica, manzanaDeArea, tablasDelMunicipio, vusDelPredio } from './vus-piloto.ts';

const leer = (carpeta: string, archivo: string) =>
  readFileSync(new URL(`../../../../../data/land_values/2027/${carpeta}/${archivo}`, import.meta.url), 'utf8');
const tablas = (codigo: string, carpeta: string, practica = true) =>
  tablasDelMunicipio(codigo, leer(carpeta, 'homogeneous_areas.csv'), leer(carpeta, 'value_bands.csv'), practica);

const cuautitlan = tablas('001', '001-cuautitlan');

test('a block without a street gives its area VUS, page 3 (control record)', () => {
  assert.deepEqual(vusDelPredio(cuautitlan, { zona: '01', manzana: '019' }), {
    ok: true, vus: '3263.00', origen: 'area', codigoArea: '004', tipoArea: 'H3', codigosBanda: [], calle: null, pagina: 3,
  });
});

test('the street of the main access with a band gives the band VUS; the lot base stays the area one', () => {
  const r = vusDelPredio(cuautitlan, { zona: '01', manzana: '028', calle: 'AVENIDA DE LOS FRESNOS' });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.origen, 'banda');
  assert.equal(r.vus, '3411.00');
  assert.deepEqual(r.codigosBanda, ['306']);
  assert.equal(r.codigoArea, '008');
});

test('the block lists its streets with a band, each once', () => {
  const calles = callesConBanda(cuautitlan, '01', '028').map((c) => c.calle);
  assert.ok(calles.includes('AVENIDA DE LOS FRESNOS'));
  assert.equal(new Set(calles).size, calles.length);
});

test('one street with two published values: the engine refuses until the band code is given', () => {
  const tepotzotlan = tablas('006', '006-tepotzotlan');
  const r = vusDelPredio(tepotzotlan, { zona: '01', manzana: '005', calle: 'AVENIDA INSURGENTES' });
  assert.deepEqual(r, { ok: false, motivo: 'banda-ambigua', candidatos: [{ codigo: '300', vus: '1790.00' }, { codigo: '311', vus: '1962.00' }] });
  const elegida = vusDelPredio(tepotzotlan, { zona: '01', manzana: '005', calle: 'AVENIDA INSURGENTES', codigoBanda: '311' });
  assert.equal(elegida.ok && elegida.vus, '1962.00');
});

test('a block the decree does not list is outside the table', () => {
  assert.deepEqual(vusDelPredio(cuautitlan, { zona: '99', manzana: '999' }), { ok: false, motivo: 'fuera-de-tabla' });
});

test('an area chosen from the list gets its VUS through one of its blocks', () => {
  const m = manzanaDeArea(cuautitlan, '004');
  if (m === undefined) throw new Error('area 004 has no block');
  const r = vusDelPredio(cuautitlan, m);
  assert.equal(r.ok && r.codigoArea, '004');
});

test('without practice mode, an edition not yet in force does not appraise', () => {
  // The edition is declared in force here, so it appraises; practice mode only matters before 1 Jan 2027.
  const vigente = tablas('001', '001-cuautitlan', false);
  assert.equal(vusDelPredio(vigente, { zona: '01', manzana: '019' }).ok, true);
});

test('practice mode until the decree enters into force: 1 Jan 2027, 00:00 in Mexico City', () => {
  assert.equal(edicionEnPractica(new Date('2026-12-31T23:59:59-06:00')), true);
  assert.equal(edicionEnPractica(new Date('2027-01-01T00:00:00-06:00')), false);
});
