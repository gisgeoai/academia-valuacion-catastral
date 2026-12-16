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

test('inside each topic the terms are in Spanish alphabetical order, accents ignored', () => {
  const orden = new Intl.Collator('es-MX', { sensitivity: 'base' });
  for (const g of GLOSARIO.grupos) {
    const nombres = g.terminos.map((x) => x.termino);
    assert.deepEqual(nombres, [...nombres].sort((a, b) => orden.compare(a, b)), g.titulo);
  }
  const tablas = GLOSARIO.grupos.find((g) => g.titulo === 'Las tablas de valores')!;
  assert.equal(tablas.terminos[0].termino, 'Área homogénea');
  assert.equal(GLOSARIO.grupos[0].terminos[0].termino, 'Acceso principal');
});

test('the topics keep their order', () => {
  assert.deepEqual(
    GLOSARIO.grupos.map((g) => g.titulo),
    ['El territorio y el inmueble', 'Las tablas de valores', 'El valor', 'Condominios', 'Cómo se usan estas palabras en este sitio'],
  );
});
