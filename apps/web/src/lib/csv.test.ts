import assert from 'node:assert/strict';
import { test } from 'node:test';

import { leerCsv } from './csv.ts';

test('reads plain and quoted fields, doubled quotes and a trailing line break', () => {
  assert.deepEqual(leerCsv('a,b,c\n1,"x, y","dice ""hola"""\r\n2,,z\n'), [
    { a: '1', b: 'x, y', c: 'dice "hola"' },
    { a: '2', b: '', c: 'z' },
  ]);
});

test('an empty file has no rows', () => {
  assert.deepEqual(leerCsv(''), []);
  assert.deepEqual(leerCsv('a,b\n'), []);
});
