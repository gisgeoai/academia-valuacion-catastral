// Run with: node --test src/**/*.test.ts  (Node strips the types).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createActor } from 'xstate';

import { maquinaSimulador, pasosDelSimulador } from './maquina.ts';

const esperada = { tipo: 'area', codigo: '111' } as const;
const medidas = { frente: 'sin-demerito', fondo: 'con-demerito', superficie: 'con-demerito', fondoAl50: false } as const;
const iniciar = () => createActor(maquinaSimulador, { input: { esperada, medidas } }).start();
/** An actor that already finished step 1. */
const enMedir = () => {
  const actor = iniciar();
  actor.send({ type: 'ELEGIR', respuesta: { tipo: 'area', codigo: '111' } });
  actor.send({ type: 'COMPROBAR' });
  return actor;
};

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

test('a case without a VUS stops at step 1 once its answer is right', () => {
  const actor = createActor(maquinaSimulador, { input: { esperada: { tipo: 'manzana-fuera-de-tabla' }, medidas: null } }).start();
  actor.send({ type: 'ELEGIR', respuesta: { tipo: 'banda-ambigua' } });
  actor.send({ type: 'COMPROBAR' });
  assert.equal(actor.getSnapshot().matches({ ubicar: 'error' }), true);
  actor.send({ type: 'ELEGIR', respuesta: { tipo: 'manzana-fuera-de-tabla' } });
  actor.send({ type: 'COMPROBAR' });
  assert.equal(actor.getSnapshot().matches('detenido'), true);
});

test('step 2 asks for the three comparisons', () => {
  const actor = enMedir();
  assert.equal(actor.getSnapshot().context.faltaSeleccion, false);
  actor.send({ type: 'COMPARAR', medida: 'frente', comparacion: 'sin-demerito' });
  actor.send({ type: 'COMPROBAR' });
  assert.equal(actor.getSnapshot().matches({ medir: 'enCurso' }), true);
  assert.equal(actor.getSnapshot().context.faltaSeleccion, true);
});

test('step 2 keeps the answers, clears each error as its answer changes, and finishes when all are right', () => {
  const actor = enMedir();
  for (const medida of ['frente', 'fondo', 'superficie'] as const) actor.send({ type: 'COMPARAR', medida, comparacion: 'sin-demerito' });
  actor.send({ type: 'COMPROBAR' });
  assert.equal(actor.getSnapshot().matches({ medir: 'error' }), true);
  assert.deepEqual(actor.getSnapshot().context.erroresMedidas.map((e) => e.codigo), ['fondo-excede', 'superficie-excede']);
  actor.send({ type: 'COMPARAR', medida: 'fondo', comparacion: 'con-demerito' });
  assert.equal(actor.getSnapshot().matches({ medir: 'error' }), true);
  assert.deepEqual(actor.getSnapshot().context.erroresMedidas.map((e) => e.medida), ['superficie']);
  actor.send({ type: 'COMPARAR', medida: 'superficie', comparacion: 'con-demerito' });
  assert.equal(actor.getSnapshot().matches({ medir: 'enCurso' }), true);
  assert.equal(actor.getSnapshot().context.comparaciones.frente, 'sin-demerito');
  actor.send({ type: 'COMPROBAR' });
  assert.equal(actor.getSnapshot().matches('suelo'), true);
});

test('the rail: the step in progress, the valid ones before it and the blocked ones after', () => {
  const estados = (paso: number, situacion: 'en-curso' | 'error' | 'detenido') => pasosDelSimulador({ paso, situacion }).map((p) => p.estado);
  assert.deepEqual(estados(1, 'en-curso'), ['en-curso', 'bloqueado', 'bloqueado', 'bloqueado', 'bloqueado']);
  assert.deepEqual(estados(1, 'error'), ['error', 'bloqueado', 'bloqueado', 'bloqueado', 'bloqueado']);
  assert.deepEqual(estados(1, 'detenido'), ['valido', 'bloqueado', 'bloqueado', 'bloqueado', 'bloqueado']);
  assert.deepEqual(estados(2, 'error'), ['valido', 'error', 'bloqueado', 'bloqueado', 'bloqueado']);
  assert.deepEqual(estados(3, 'en-curso'), ['valido', 'valido', 'pendiente', 'bloqueado', 'bloqueado']);
  assert.match(pasosDelSimulador({ paso: 3, situacion: 'en-curso' })[2]?.nota ?? '', /siguiente versión/);
  assert.match(pasosDelSimulador({ paso: 1, situacion: 'en-curso' })[2]?.nota ?? '', /paso 2/);
  assert.match(pasosDelSimulador({ paso: 1, situacion: 'detenido' })[1]?.nota ?? '', /termina en el paso 1/);
});
