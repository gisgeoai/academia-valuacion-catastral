import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GLOSARIO, INDICE_AZ, TERMINOS, enlaceAlTermino, letraDe } from './glosario.ts';
import { ICONOS } from './iconos.ts';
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
  const tablas = GLOSARIO.grupos.find((g) => g.titulo === 'Tablas de valores')!;
  assert.equal(tablas.terminos[0].termino, 'Área homogénea');
  assert.equal(GLOSARIO.grupos.find((g) => g.titulo === 'Terreno e inmueble')!.terminos[0].termino, 'Acceso principal');
});

test('the topics are in Spanish alphabetical order, without articles', () => {
  assert.deepEqual(
    GLOSARIO.grupos.map((g) => g.titulo),
    ['Condominios', 'Palabras de este sitio', 'Tablas de valores', 'Terreno e inmueble', 'Valor catastral'],
  );
  for (const g of GLOSARIO.grupos) assert.doesNotMatch(g.titulo, /^(El|La|Los|Las) /);
});

test('every topic has a one-line summary and its own icon', () => {
  for (const g of GLOSARIO.grupos) {
    assert.ok(g.resumen.length > 0 && g.resumen.length <= 36, g.titulo);
    assert.ok(g.icono in ICONOS, g.titulo);
  }
  assert.equal(new Set(GLOSARIO.grupos.map((g) => g.icono)).size, GLOSARIO.grupos.length);
});

test('the A-Z index lists only the letters that start a term, accents folded', () => {
  assert.equal(letraDe('Área común'), 'A');
  assert.deepEqual(INDICE_AZ.map((l) => l.letra), ['A', 'B', 'C', 'F', 'I', 'L', 'M', 'P', 'T', 'V', 'Z']);
  assert.equal(INDICE_AZ.reduce((n, l) => n + l.terminos.length, 0), TERMINOS.length);
  assert.deepEqual(INDICE_AZ.find((l) => l.letra === 'C')!.terminos.map((t) => t.termino), ['Catastro', 'Clave catastral', 'Criterio']);
});
