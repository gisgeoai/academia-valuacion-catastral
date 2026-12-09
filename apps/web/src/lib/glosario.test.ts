import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GLOSARIO, TERMINOS, enlaceAlTermino } from './glosario.ts';
import { NORMAS } from './normas.ts';

test('every term has a unique id, a plain definition and a known source', () => {
  const ids = TERMINOS.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const t of TERMINOS) {
    assert.match(t.id, /^[a-z0-9-]+$/);
    assert.ok(t.sencillo.length > 20, t.id);
    assert.ok(t.cita.norma === 'criterio' || t.cita.norma in NORMAS, t.id);
  }
});

test('a term without a verbatim quote says why, or is a criterio or a Manual section', () => {
  for (const t of TERMINOS.filter((x) => x.cita.texto === null)) {
    assert.ok(t.cita.nota !== undefined || t.cita.norma === 'criterio' || t.cita.norma === 'Manual', t.id);
  }
});

test('the glossary is marked as a draft until it is reviewed', () => {
  assert.match(GLOSARIO.status, /pendiente de revisión/);
});

test('a link to an unknown term fails at build time', () => {
  assert.equal(enlaceAlTermino('banda-de-valor'), '/glosario/#banda-de-valor');
  assert.throws(() => enlaceAlTermino('no-existe'));
});
