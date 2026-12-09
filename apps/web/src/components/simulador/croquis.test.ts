import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MANZANA, PLANTILLAS, marcaDeAcceso, puntosDelPredio, type Rect } from './croquis.ts';

const dentro = (r: Rect) =>
  r.x >= MANZANA.x && r.y >= MANZANA.y && r.x + r.ancho <= MANZANA.x + MANZANA.ancho && r.y + r.alto <= MANZANA.y + MANZANA.alto;

const traslapan = (a: Rect, b: Rect) =>
  a.x < b.x + b.ancho && b.x < a.x + a.ancho && a.y < b.y + b.alto && b.y < a.y + a.alto;

test('there is one template for each of the six positions of the Manual (IV.4.1.1 num. 6)', () => {
  assert.deepEqual(Object.keys(PLANTILLAS).sort(), [
    'cabecero',
    'esquinero',
    'frentes-no-contiguos',
    'interior',
    'intermedio',
    'manzanero',
  ]);
});

test('each position faces the streets that define it', () => {
  assert.deepEqual(PLANTILLAS.intermedio.frentes, ['norte']);
  assert.deepEqual([...PLANTILLAS.esquinero.frentes].sort(), ['norte', 'oeste']);
  assert.equal(PLANTILLAS.cabecero.frentes.length, 3);
  assert.equal(PLANTILLAS.manzanero.frentes.length, 4);
  assert.deepEqual([...PLANTILLAS['frentes-no-contiguos'].frentes].sort(), ['norte', 'sur']);
  assert.deepEqual(PLANTILLAS.interior.frentes, []);
});

test('the parcel and its neighbors stay inside the block and never overlap', () => {
  for (const [posicion, p] of Object.entries(PLANTILLAS)) {
    assert.ok(dentro(p.predio), `${posicion}: parcel outside the block`);
    for (const v of p.vecinos) {
      assert.ok(dentro(v), `${posicion}: neighbor outside the block`);
      assert.ok(!traslapan(v, p.predio), `${posicion}: a neighbor overlaps the parcel`);
    }
  }
});

test('only the interior parcel needs a right of way, and it reaches the street', () => {
  for (const [posicion, p] of Object.entries(PLANTILLAS)) {
    if (posicion === 'interior') {
      assert.ok(p.paso !== undefined);
      assert.equal(p.paso.y, MANZANA.y);
      assert.equal(p.paso.y + p.paso.alto, p.predio.y);
    } else {
      assert.equal(p.paso, undefined, posicion);
    }
  }
});

test('an irregular parcel keeps the length of its access front', () => {
  const p = PLANTILLAS.esquinero;
  const [a, b] = puntosDelPredio(p.predio, 'irregular', p.acceso).split(' ');
  assert.equal(a, `${p.predio.x},${p.predio.y}`);
  assert.equal(b, `${p.predio.x + p.predio.ancho},${p.predio.y}`);
  assert.notEqual(puntosDelPredio(p.predio, 'irregular', p.acceso), puntosDelPredio(p.predio, 'regular', p.acceso));
});

test('the access mark sits on the street, outside the block', () => {
  for (const [posicion, p] of Object.entries(PLANTILLAS)) {
    const puntos = marcaDeAcceso(p).split(' ').map((xy) => xy.split(',').map(Number) as [number, number]);
    const fuera = puntos.filter(
      ([x, y]) => x <= MANZANA.x || y <= MANZANA.y || x >= MANZANA.x + MANZANA.ancho || y >= MANZANA.y + MANZANA.alto,
    );
    assert.ok(fuera.length >= 2, `${posicion}: the mark is not on the street`);
  }
});
