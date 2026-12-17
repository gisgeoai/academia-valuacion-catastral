// Run with: node --test src/components/estima/*.test.ts  (Node strips the types).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { superficieDibujada } from '../../../../../packages/motor-valuacion/src/superficie-dibujada.ts';
import { toFixed } from '../../../../../packages/motor-valuacion/src/decimal.ts';
import {
  VERTICES_MAXIMOS,
  agregarVertice,
  estadoConteo,
  estimar,
  motivoDelError,
  rectanguloDesdeEsquinas,
} from './dibujo.ts';

const A = { lon: -99.6, lat: 19.26 };
const B = { lon: -99.5998, lat: 19.2598 };

test('the vertex count warns at 40 and stops at 50', () => {
  assert.equal(estadoConteo(0), 'normal');
  assert.equal(estadoConteo(39), 'normal');
  assert.equal(estadoConteo(40), 'cerca');
  assert.equal(estadoConteo(49), 'cerca');
  assert.equal(estadoConteo(50), 'limite');
});

test('a rectangle from two corners has the four corners in ring order', () => {
  assert.deepEqual(rectanguloDesdeEsquinas(A, B), [
    { lon: -99.6, lat: 19.26 },
    { lon: -99.5998, lat: 19.26 },
    { lon: -99.5998, lat: 19.2598 },
    { lon: -99.6, lat: 19.2598 },
  ]);
});

test('a rectangle keeps the first click pending and closes on the second', () => {
  const uno = agregarVertice('rectangulo', [], null, A);
  assert.deepEqual(uno, { vertices: [], esquinaPendiente: A });
  const dos = agregarVertice('rectangulo', uno.vertices, uno.esquinaPendiente, B);
  assert.equal(dos.vertices.length, 4);
  assert.equal(dos.esquinaPendiente, null);
  // A finished rectangle takes no more vertices.
  assert.equal(agregarVertice('rectangulo', dos.vertices, null, A).vertices, dos.vertices);
});

test('a polygon takes vertices up to the limit and no more', () => {
  let vertices: readonly { lon: number; lat: number }[] = [];
  for (let i = 0; i < VERTICES_MAXIMOS + 3; i += 1) {
    vertices = agregarVertice('poligono', vertices, null, { lon: -99.6 + i * 1e-5, lat: 19.26 }).vertices;
  }
  assert.equal(vertices.length, VERTICES_MAXIMOS);
});

test('the estimate is the engine surface times the unit value, both from the engine', () => {
  const vertices = rectanguloDesdeEsquinas(A, B);
  const r = estimar(vertices, '1250.50');
  assert.equal(r.ok, true);
  if (!r.ok) return;
  // Expected surface straight from the engine; the page must show exactly that text.
  assert.equal(r.superficieM2, toFixed(superficieDibujada(vertices), 2));
  assert.equal(r.valorUnitario, '1250.50');
  assert.match(r.estimacion, /^\d+\.\d{2}$/);
});

test('each refusal of the engine has its reason', () => {
  assert.deepEqual(estimar([A, B], '100'), { ok: false, motivo: 'pocos-vertices' });
  assert.deepEqual(estimar([A, A, B], '100'), { ok: false, motivo: 'lado-nulo' });
  const cruzado = [A, { lon: B.lon, lat: B.lat }, { lon: B.lon, lat: A.lat }, { lon: A.lon, lat: B.lat }];
  assert.deepEqual(estimar(cruzado, '100'), { ok: false, motivo: 'se-cruza' });
  const fuera = rectanguloDesdeEsquinas({ lon: -103, lat: 19 }, { lon: -102.999, lat: 18.999 });
  assert.deepEqual(estimar(fuera, '100'), { ok: false, motivo: 'fuera-de-zona' });
  const grande = rectanguloDesdeEsquinas({ lon: -99.6, lat: 19.26 }, { lon: -99.59, lat: 19.25 });
  assert.deepEqual(estimar(grande, '100'), { ok: false, motivo: 'mayor-a-5-ha' });
});

test('any other refusal, such as a unit value of 0, is classified as other', () => {
  assert.equal(motivoDelError(new RangeError('something else')), 'otro');
  assert.equal(motivoDelError('not an error'), 'otro');
  assert.deepEqual(estimar(rectanguloDesdeEsquinas(A, B), '0'), { ok: false, motivo: 'otro' });
});
