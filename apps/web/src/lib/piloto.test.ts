import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { MUNICIPIOS_PILOTO, areasDeManzana, areasDelCsv } from './piloto.ts';

const ENCABEZADO =
  'municipality_code,zone,cod,area_type,blocks,frontage_m,depth_m,lot_area_m2,value_per_m2,source_page,source_line,spill,pdf_sha256';

test('reads the areas of a CSV, ordered by zone and code', () => {
  const csv = `${ENCABEZADO}\n900,02,001,H2,001|002,10,20,200,1500.00,12,3,,abc\n900,01,005,H1,,10,20,200,800.50,11,9,,abc\n`;
  assert.deepEqual(areasDelCsv(csv), [
    { zona: '01', cod: '005', tipo: 'H1', manzanas: [], vus: '800.50', pagina: 11 },
    { zona: '02', cod: '001', tipo: 'H2', manzanas: ['001', '002'], vus: '1500.00', pagina: 12 },
  ]);
});

test('refuses a CSV with another header, a short row or a value that is not money', () => {
  assert.throws(() => areasDelCsv('a,b\n1,2'), /header/);
  assert.throws(() => areasDelCsv(`${ENCABEZADO}\n900,01`), /bad row/);
  assert.throws(() => areasDelCsv(`${ENCABEZADO}\n900,01,005,H1,,10,20,200,800.5,11,9,,abc`), /bad value/);
});

test('finds the area of a block by zone and block, with or without leading zeros', () => {
  const csv = `${ENCABEZADO}\n900,01,001,H2,001|002,10,20,200,1500.00,12,3,,abc\n900,02,002,H3,001,10,20,200,900.00,12,4,,abc`;
  const areas = areasDelCsv(csv);
  assert.deepEqual(areasDeManzana(areas, '1', '2').map((a) => a.cod), ['001']);
  assert.deepEqual(areasDeManzana(areas, '02', '001').map((a) => a.cod), ['002']);
  assert.deepEqual(areasDeManzana(areas, '03', '001'), []);
});

test('every published CSV of 2027 reads without error, for the 125 municipalities', () => {
  assert.equal(MUNICIPIOS_PILOTO.length, 125);
  const indice = readFileSync(new URL('../../../../data/land_values/2027/README.md', import.meta.url), 'utf8');
  for (const m of MUNICIPIOS_PILOTO) {
    const carpeta = new RegExp(`\\[(${m.cadastral_code}-[a-z0-9-]+)\\]`).exec(indice)?.[1];
    assert.ok(carpeta, `no folder for ${m.cadastral_code}`);
    const texto = readFileSync(new URL(`../../../../data/land_values/2027/${carpeta}/homogeneous_areas.csv`, import.meta.url), 'utf8');
    assert.ok(areasDelCsv(texto).length > 0, carpeta);
  }
});
