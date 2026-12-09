import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SIMULADOR, vecinosDelCaso } from './casos.ts';

const claves = SIMULADOR.cases.map((c) => c.synthetic_key);

test('the first case has no previous one and the last has no next one', () => {
  assert.deepEqual(vecinosDelCaso(claves[0]!), { anterior: null, siguiente: claves[1] });
  assert.deepEqual(vecinosDelCaso(claves.at(-1)!), { anterior: claves.at(-2), siguiente: null });
});

test('a middle case points to its neighbours in the order of the list', () => {
  assert.deepEqual(vecinosDelCaso(claves[9]!), { anterior: claves[8], siguiente: claves[10] });
});

test('an unknown key is an error, not a silent link', () => {
  assert.throws(() => vecinosDelCaso('SYN-0000-X'), /SYN-0000-X/);
});
