import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buscar, normalizar, sugerir, textoConteo, tramoCoincidente, type TerminoBuscable } from './buscar-terminos.ts';
import { GLOSARIO } from './glosario.ts';

const TERMINOS: readonly TerminoBuscable[] = GLOSARIO.grupos.flatMap((g) =>
  g.terminos.map((t) => ({ id: t.id, termino: t.termino, tema: g.titulo, sencillo: t.sencillo })),
);

test('accents, case, extra spaces and invisible characters are ignored', () => {
  assert.equal(normalizar('  Área ​  Común\u0007 '), 'area comun');
});

test('suggestions start with the first letter typed', () => {
  assert.ok(sugerir(TERMINOS, 'a').length > 0);
  assert.deepEqual(sugerir(TERMINOS, ''), []);
  assert.deepEqual(sugerir(TERMINOS, '   '), []);
});

test('with 1 or 2 characters only the name counts; from 3 also the plain definition', () => {
  const soloNombre = buscar(TERMINOS, 'ca');
  assert.ok(soloNombre.every((t) => normalizar(t.termino).includes('ca')));
  const conDefinicion = buscar(TERMINOS, 'dueno');
  assert.ok(conDefinicion.some((t) => t.id === 'indiviso'));
  assert.deepEqual(buscar(TERMINOS, 'du'), []);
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

test('no more than the maximum, nothing for a word no term uses, and only 40 characters count', () => {
  assert.ok(sugerir(TERMINOS, 'e', 3).length <= 3);
  assert.deepEqual(sugerir(TERMINOS, 'xqzw'), []);
  assert.equal(sugerir(TERMINOS, 'indiviso' + ' '.repeat(32) + 'zzzz')[0]?.id, 'indiviso');
});

test('hostile text is just text: no match, no error', () => {
  for (const t of ['<img src=x onerror=alert(1)>', '"><script>', '(a+)+$', '.*']) assert.deepEqual(buscar(TERMINOS, t), []);
});

test('the matching part of the name is found in the original text, accents and all', () => {
  assert.deepEqual(tramoCoincidente('Área común', 'area'), [0, 4]);
  assert.deepEqual(tramoCoincidente('Valor unitario de suelo (VUS)', 'unit'), [6, 10]);
  assert.equal(tramoCoincidente('Predio', 'xyz'), null);
});

test('the count line says how many match and how many are shown', () => {
  assert.equal(textoConteo(22, 5), '22 términos coinciden; se muestran 5.');
  assert.equal(textoConteo(1, 1), '1 término coincide.');
  assert.equal(textoConteo(3, 3), '3 términos coinciden.');
  assert.equal(textoConteo(0, 0), 'Ningún término coincide.');
});
