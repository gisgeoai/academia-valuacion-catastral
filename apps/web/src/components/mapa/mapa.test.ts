import assert from 'node:assert/strict';
import { test } from 'node:test';

import { desplazamiento } from './mapa.ts';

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
