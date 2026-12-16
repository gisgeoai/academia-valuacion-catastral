import assert from 'node:assert/strict';
import { test } from 'node:test';

import { desplazamiento, escala, seCruzan } from './mapa.ts';

test('a block that is already visible does not move the page', () => {
  assert.equal(desplazamiento(8, 592, 600, 8), 0);
});

test('a block below or above scrolls only what is missing', () => {
  assert.equal(desplazamiento(300, 700, 600, 8), 108);
  assert.equal(desplazamiento(-50, 300, 600, 8), -58);
});

test('a block taller than the viewport cannot fit', () => {
  assert.equal(desplazamiento(0, 590, 600, 8), null);
});

test('escala: drawn width over the width of the drawing, 1 when either is unknown', () => {
  assert.equal(escala(320, 640), 0.5);
  assert.equal(escala(0, 640), 1);
  assert.equal(escala(320, 0), 1);
});

test('seCruzan: overlapping boxes cross, boxes side by side or touching do not', () => {
  const a = { x: 0, y: 0, width: 10, height: 10 };
  assert.equal(seCruzan(a, { x: 5, y: 5, width: 10, height: 10 }), true);
  assert.equal(seCruzan(a, { x: 10, y: 0, width: 5, height: 5 }), false);
  assert.equal(seCruzan(a, { x: 20, y: 20, width: 5, height: 5 }), false);
  assert.equal(seCruzan(a, { x: 2, y: 2, width: 2, height: 2 }), true);
});
