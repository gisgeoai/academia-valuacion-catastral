// Run with: node --test src/**/*.test.ts  (Node strips the types).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ELOGIOS } from '../../content/simulador/logro.ts';
import { elegirElogio } from './elogio.ts';

test('the praise is one of the variants of how the step was solved', () => {
  for (const logro of ['a-la-primera', 'con-intentos', 'con-ayuda'] as const) {
    assert.ok(ELOGIOS[logro].includes(elegirElogio('SYN-2027-P001', 1, logro)));
  }
});

test('the same case and step always get the same praise', () => {
  assert.equal(elegirElogio('SYN-2027-P003', 2, 'con-intentos'), elegirElogio('SYN-2027-P003', 2, 'con-intentos'));
});

test('the praise varies between cases', () => {
  const claves = Array.from({ length: 33 }, (_, i) => `SYN-2027-P${String(i + 1).padStart(3, '0')}`);
  const vistos = new Set(claves.map((clave) => elegirElogio(clave, 1, 'a-la-primera')));
  assert.equal(vistos.size, ELOGIOS['a-la-primera'].length);
});

test('the praise never shouts, and a revealed answer is never called a first-try success', () => {
  for (const frase of Object.values(ELOGIOS).flat()) assert.doesNotMatch(frase, /[!¡]/);
  for (const frase of ELOGIOS['con-ayuda']) assert.doesNotMatch(frase, /primera/);
});
