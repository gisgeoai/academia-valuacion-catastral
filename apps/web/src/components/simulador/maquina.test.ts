// Run with: node --test src/**/*.test.ts  (Node strips the types).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createActor } from 'xstate';

import { maquinaSimulador, pasosDelSimulador } from './maquina.ts';

const esperada = { tipo: 'area', codigo: '111' } as const;
const iniciar = () => createActor(maquinaSimulador, { input: { esperada } }).start();

test('starts in step 1, with nothing chosen', () => {
  const actor = iniciar();
  assert.equal(actor.getSnapshot().matches({ ubicar: 'enCurso' }), true);
  assert.equal(actor.getSnapshot().context.seleccion, null);
});

test('checking with nothing chosen asks for a choice and stays', () => {
  const actor = iniciar();
  actor.send({ type: 'COMPROBAR' });
  assert.equal(actor.getSnapshot().matches({ ubicar: 'enCurso' }), true);
  assert.equal(actor.getSnapshot().context.faltaSeleccion, true);
  actor.send({ type: 'ELEGIR', respuesta: { tipo: 'area', codigo: '111' } });
  assert.equal(actor.getSnapshot().context.faltaSeleccion, false);
});

test('a wrong answer goes to error with the engine error, and keeps the choice', () => {
  const actor = iniciar();
  actor.send({ type: 'ELEGIR', respuesta: { tipo: 'banda', codigo: '340' } });
  actor.send({ type: 'COMPROBAR' });
  const s = actor.getSnapshot();
  assert.equal(s.matches({ ubicar: 'error' }), true);
  assert.equal(s.context.error?.codigo, 'banda-sin-acceso');
  assert.deepEqual(s.context.seleccion, { tipo: 'banda', codigo: '340' });
});

test('changing the answer after an error clears it, and the right one finishes step 1', () => {
  const actor = iniciar();
  actor.send({ type: 'ELEGIR', respuesta: { tipo: 'banda', codigo: '340' } });
  actor.send({ type: 'COMPROBAR' });
  actor.send({ type: 'ELEGIR', respuesta: { tipo: 'area', codigo: '111' } });
  assert.equal(actor.getSnapshot().matches({ ubicar: 'enCurso' }), true);
  assert.equal(actor.getSnapshot().context.error, null);
  actor.send({ type: 'COMPROBAR' });
  assert.equal(actor.getSnapshot().matches('medir'), true);
});

test('the rail: step 1 in progress, error or valid; the rest blocked until it is valid', () => {
  assert.deepEqual(pasosDelSimulador('enCurso').map((p) => p.estado), ['en-curso', 'bloqueado', 'bloqueado', 'bloqueado', 'bloqueado']);
  assert.deepEqual(pasosDelSimulador('error').map((p) => p.estado), ['error', 'bloqueado', 'bloqueado', 'bloqueado', 'bloqueado']);
  const listo = pasosDelSimulador('listo');
  assert.deepEqual(listo.map((p) => p.estado), ['valido', 'pendiente', 'bloqueado', 'bloqueado', 'bloqueado']);
  assert.match(listo[1]?.nota ?? '', /siguiente versión/);
  assert.match(listo[2]?.nota ?? '', /paso 2/);
});
