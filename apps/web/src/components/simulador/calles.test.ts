import assert from 'node:assert/strict';
import { test } from 'node:test';

import { descripcionAntes, descripcionDespues } from '../../content/simulador/descripcion-croquis.ts';
import { SIMULADOR, type CasoSimulador } from '../../lib/casos.ts';
import { FRANJAS, callesDelCroquis, tieneBandasDistintas, type Calle } from './calles.ts';
import { MANZANA, PLANTILLAS } from './croquis.ts';

const caso = (clave: string): CasoSimulador => {
  const c = SIMULADOR.cases.find((x) => x.synthetic_key === `SYN-2027-${clave}`);
  assert.ok(c);
  return c;
};
const calles = (c: CasoSimulador): readonly Calle[] =>
  callesDelCroquis(PLANTILLAS[c.sketch.position].acceso, c.location.main_access_street, c.locate.bands);
const conBanda = (c: CasoSimulador): readonly Calle[] => calles(c).filter((x) => x.bandas.length > 0);

test('there is one strip per street, not per record', () => {
  for (const [clave, franjas] of [['P016', 1], ['P017', 2], ['P020', 1], ['P021', 3], ['P023', 0]] as const) {
    assert.equal(conBanda(caso(clave)).length, franjas, clave);
  }
});

test('every published band is on exactly one strip', () => {
  for (const c of SIMULADOR.cases) {
    const dibujadas = conBanda(c).flatMap((x) => x.bandas.map((b) => b.code));
    assert.deepEqual(dibujadas.sort(), c.locate.bands.map((b) => b.code).sort(), c.synthetic_key);
  }
});

test('the strip is on the access side exactly when the main access has a band', () => {
  for (const c of SIMULADOR.cases) {
    const esperada = ['banda', 'banda-ambigua'].includes(c.locate.expected.tipo);
    assert.equal(conBanda(c).some((x) => x.acceso), esperada, c.synthetic_key);
  }
});

test('every street name fits its side at the largest text size, without abbreviating it', () => {
  const ANCHO_DE_LETRA = 0.6 * 15.8; // IBM Plex Mono, at the font size of croquis.css for a phone.
  for (const c of SIMULADOR.cases) {
    for (const { lado, nombre } of calles(c)) {
      const largo = Math.max(FRANJAS[lado].ancho, FRANJAS[lado].alto);
      assert.ok((nombre ?? '').length * ANCHO_DE_LETRA <= largo, `${c.synthetic_key}: ${nombre}`);
    }
  }
});

test('a strip runs from corner to corner of the block and stays on the street', () => {
  for (const [lado, f] of Object.entries(FRANJAS)) {
    if (lado === 'norte' || lado === 'sur') assert.deepEqual([f.x, f.ancho], [MANZANA.x, MANZANA.ancho]);
    else assert.deepEqual([f.y, f.alto], [MANZANA.y, MANZANA.alto]);
    const fuera = f.y + f.alto <= MANZANA.y || f.y >= MANZANA.y + MANZANA.alto || f.x + f.ancho <= MANZANA.x || f.x >= MANZANA.x + MANZANA.ancho;
    assert.ok(fuera, `${lado}: the strip enters the block`);
  }
});

test('only a street with two different values says that the table does not place them', () => {
  const distintas = SIMULADOR.cases.filter((c) => calles(c).some(tieneBandasDistintas)).map((c) => c.synthetic_key);
  assert.deepEqual(distintas, ['SYN-2027-P020', 'SYN-2027-P021']);
});

test('more streets than sides is an error, not a missing street', () => {
  const bandas = ['A', 'B', 'C', 'D'].map((street) => ({ code: '300', street, unit_value: '1.00' }));
  assert.throws(() => callesDelCroquis('norte', null, bandas), /no side for 4 streets/);
});

test('the first text alternative gives no answer away, and the second one tells it', () => {
  for (const c of SIMULADOR.cases) {
    const antes = descripcionAntes(c);
    assert.doesNotMatch(antes, /área|banda de valor|tabla/i, c.synthetic_key);
    const despues = descripcionDespues(c, calles(c));
    assert.ok(despues.startsWith(antes));
    for (const m of c.sketch.surrounding_blocks) assert.ok(despues.includes(m));
    for (const b of c.locate.bands) assert.ok(despues.includes(b.code) && despues.includes(b.street));
  }
});
