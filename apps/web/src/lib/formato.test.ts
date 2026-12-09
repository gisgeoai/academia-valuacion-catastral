// Run with: node --test src/lib/*.test.ts  (Node strips the types).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dinero, medida, valorUnitario } from './formato.ts';

test('money gets $ and thousands separators, and keeps the digits it receives', () => {
  assert.equal(dinero('629.00'), '$629.00');
  assert.equal(dinero('2336.00'), '$2,336.00');
  assert.equal(dinero('821160.00'), '$821,160.00');
  assert.equal(dinero('9962041.90'), '$9,962,041.90');
  assert.equal(dinero('0.04'), '$0.04');
  assert.equal(dinero('-1500.50'), '-$1,500.50');
});

test('never rounds or pads: the engine already wrote the places', () => {
  assert.equal(dinero('0.05'), '$0.05');
  assert.equal(dinero('1234.5'), '$1,234.5');
  assert.equal(dinero('1000'), '$1,000');
});

test('unit values carry their published unit', () => {
  assert.equal(valorUnitario('1800.00'), '$1,800.00 /m²');
  assert.equal(valorUnitario('125.40', 'ml'), '$125.40 /ml');
});

test('measurements carry their unit after a non-breaking space', () => {
  assert.equal(medida('1005.84', 'm²'), '1,005.84 m²');
});

test('anything that is not a decimal figure is a programming error', () => {
  for (const malo of ['', 'abc', '1,000.00', '[object Object]', '12.', '.5', 'NaN']) {
    assert.throws(() => dinero(malo), /not a decimal figure/);
  }
});
