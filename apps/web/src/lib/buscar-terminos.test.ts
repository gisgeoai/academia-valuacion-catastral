import assert from 'node:assert/strict';
import { test } from 'node:test';

import { normalizar, sugerir, type TerminoBuscable } from './buscar-terminos.ts';
import { GLOSARIO } from './glosario.ts';

const TERMINOS: readonly TerminoBuscable[] = GLOSARIO.grupos.flatMap((g) =>
  g.terminos.map((t) => ({ id: t.id, termino: t.termino, tema: g.titulo, sencillo: t.sencillo })),
);

test('accents, case and extra spaces are ignored', () => {
  assert.equal(normalizar('  Área   Común '), 'area comun');
});

test('suggestions start with the first letter typed', () => {
  assert.ok(sugerir(TERMINOS, 'a').length > 0);
  assert.deepEqual(sugerir(TERMINOS, ''), []);
  assert.deepEqual(sugerir(TERMINOS, '   '), []);
});

test('a name that starts with the query comes before one that only contains it', () => {
  const ids = sugerir(TERMINOS, 'area').map((t) => t.id);
  assert.equal(ids[0], 'area-comun');
  assert.ok(ids.includes('area-homogenea'));
});

test('a word inside the name also matches: «valor» finds the cadastral value', () => {
  assert.ok(sugerir(TERMINOS, 'valor').some((t) => t.id === 'valor-catastral'));
});

test('without accents the reader still finds «Indiviso» and «Tipología»', () => {
  assert.equal(sugerir(TERMINOS, 'tipologia')[0]?.id, 'tipologia');
  assert.equal(sugerir(TERMINOS, 'IND')[0]?.id, 'indiviso');
});

test('no more than the maximum, and nothing for a word no term uses', () => {
  assert.ok(sugerir(TERMINOS, 'e', 3).length <= 3);
  assert.deepEqual(sugerir(TERMINOS, 'xqzw'), []);
});
