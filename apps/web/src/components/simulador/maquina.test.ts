// Run with: node --test src/**/*.test.ts  (Node strips the types).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createActor } from 'xstate';

import { esRespuestaEsperada, logroDelPaso, maquinaSimulador, pasosDelSimulador } from './maquina.ts';

const esperada = { tipo: 'area', codigo: '111' } as const;
const medidas = { frente: 'sin-demerito', fondo: 'con-demerito', superficie: 'con-demerito', fondoAl50: false } as const;
const iniciar = () => createActor(maquinaSimulador, { input: { esperada, medidas, suelo: null } }).start();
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
  const actor = createActor(maquinaSimulador, { input: { esperada: { tipo: 'manzana-fuera-de-tabla' }, medidas: null, suelo: null } }).start();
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

test('every wrong option of step 1 keeps its mark until the step is restarted', () => {
  const actor = iniciar();
  const intentar = (respuesta: { tipo: 'banda'; codigo: string } | { tipo: 'banda-ambigua' }) => {
    actor.send({ type: 'ELEGIR', respuesta });
    actor.send({ type: 'COMPROBAR' });
  };
  intentar({ tipo: 'banda', codigo: '340' });
  intentar({ tipo: 'banda-ambigua' });
  assert.deepEqual(actor.getSnapshot().context.descartadas, [{ tipo: 'banda', codigo: '340' }, { tipo: 'banda-ambigua' }]);
  actor.send({ type: 'REINICIAR_UBICAR' });
  const s = actor.getSnapshot();
  assert.equal(s.matches({ ubicar: 'enCurso' }), true);
  assert.deepEqual([s.context.seleccion, s.context.error, s.context.descartadas], [null, null, []]);
});

test('step 2 marks the right and the wrong options checked, keeps them, and restarts even when finished', () => {
  const actor = enMedir();
  for (const medida of ['frente', 'fondo', 'superficie'] as const) actor.send({ type: 'COMPARAR', medida, comparacion: 'sin-demerito' });
  assert.deepEqual(actor.getSnapshot().context.marcasMedidas, {}); // nothing is marked before checking
  actor.send({ type: 'COMPROBAR' });
  assert.deepEqual(actor.getSnapshot().context.marcasMedidas, {
    frente: { 'sin-demerito': true },
    fondo: { 'sin-demerito': false },
    superficie: { 'sin-demerito': false },
  });
  for (const medida of ['fondo', 'superficie'] as const) actor.send({ type: 'COMPARAR', medida, comparacion: 'con-demerito' });
  assert.deepEqual(actor.getSnapshot().context.marcasMedidas.fondo, { 'sin-demerito': false });
  actor.send({ type: 'COMPROBAR' });
  assert.equal(actor.getSnapshot().matches('suelo'), true);
  actor.send({ type: 'REINICIAR_MEDIR' });
  const s = actor.getSnapshot();
  assert.equal(s.matches({ medir: 'enCurso' }), true);
  assert.deepEqual([s.context.comparaciones, s.context.marcasMedidas], [{}, {}]);
  assert.deepEqual(s.context.seleccion, { tipo: 'area', codigo: '111' });
});

test('restarting step 1 from step 2 closes it and keeps its answers', () => {
  const actor = enMedir();
  actor.send({ type: 'COMPARAR', medida: 'frente', comparacion: 'sin-demerito' });
  actor.send({ type: 'REINICIAR_UBICAR' });
  assert.equal(actor.getSnapshot().matches({ ubicar: 'enCurso' }), true);
  actor.send({ type: 'ELEGIR', respuesta: { tipo: 'area', codigo: '111' } });
  actor.send({ type: 'COMPROBAR' });
  assert.equal(actor.getSnapshot().matches({ medir: 'enCurso' }), true);
  assert.deepEqual(actor.getSnapshot().context.comparaciones, { frente: 'sin-demerito' });
});

test('a case that stopped at step 1 can be restarted', () => {
  const actor = createActor(maquinaSimulador, { input: { esperada: { tipo: 'manzana-fuera-de-tabla' }, medidas: null, suelo: null } }).start();
  actor.send({ type: 'ELEGIR', respuesta: { tipo: 'manzana-fuera-de-tabla' } });
  actor.send({ type: 'COMPROBAR' });
  actor.send({ type: 'REINICIAR_UBICAR' });
  assert.equal(actor.getSnapshot().matches({ ubicar: 'enCurso' }), true);
});

test('the rail: the step in progress, the valid ones before it and the blocked ones after', () => {
  const estados = (paso: number, situacion: 'en-curso' | 'error' | 'detenido') => pasosDelSimulador({ paso, situacion }).map((p) => p.estado);
  assert.deepEqual(estados(1, 'en-curso'), ['en-curso', 'bloqueado', 'bloqueado', 'bloqueado', 'bloqueado']);
  assert.deepEqual(estados(1, 'error'), ['error', 'bloqueado', 'bloqueado', 'bloqueado', 'bloqueado']);
  assert.deepEqual(estados(1, 'detenido'), ['valido', 'bloqueado', 'bloqueado', 'bloqueado', 'bloqueado']);
  assert.deepEqual(estados(2, 'error'), ['valido', 'error', 'bloqueado', 'bloqueado', 'bloqueado']);
  assert.deepEqual(estados(3, 'en-curso'), ['valido', 'valido', 'en-curso', 'bloqueado', 'bloqueado']);
  assert.deepEqual(estados(3, 'error'), ['valido', 'valido', 'error', 'bloqueado', 'bloqueado']);
  assert.deepEqual(estados(4, 'en-curso'), ['valido', 'valido', 'valido', 'pendiente', 'bloqueado']);
  assert.match(pasosDelSimulador({ paso: 4, situacion: 'en-curso' })[3]?.nota ?? '', /siguiente versión/);
  assert.match(pasosDelSimulador({ paso: 1, situacion: 'en-curso' })[2]?.nota ?? '', /paso 2/);
  assert.match(pasosDelSimulador({ paso: 1, situacion: 'detenido' })[1]?.nota ?? '', /termina en el paso 1/);
});

const MEDIDAS_TODAS = ['frente', 'fondo', 'superficie'] as const;

test('step 1: the answer can be revealed only after a wrong check, and the step still has to be checked', () => {
  const actor = iniciar();
  actor.send({ type: 'REVELAR_UBICAR' });
  assert.equal(actor.getSnapshot().context.ubicarRevelada, false); // nothing wrong yet: nothing to reveal
  actor.send({ type: 'ELEGIR', respuesta: { tipo: 'banda', codigo: '340' } });
  actor.send({ type: 'COMPROBAR' });
  actor.send({ type: 'REVELAR_UBICAR' });
  const s = actor.getSnapshot();
  assert.equal(s.context.ubicarRevelada, true);
  assert.equal(s.matches('ubicar'), true); // revealing does not finish the step
  assert.deepEqual(s.context.seleccion, { tipo: 'banda', codigo: '340' }); // nor changes the choice
  actor.send({ type: 'ELEGIR', respuesta: { tipo: 'area', codigo: '111' } });
  actor.send({ type: 'COMPROBAR' });
  assert.equal(actor.getSnapshot().matches('medir'), true);
  assert.equal(actor.getSnapshot().context.ubicarRevelada, true); // kept once valid: the instructor panel needs it
  assert.equal(logroDelPaso(actor.getSnapshot().context, 1), 'con-ayuda');
});

test('step 1: restarting clears the reveal', () => {
  const actor = iniciar();
  actor.send({ type: 'ELEGIR', respuesta: { tipo: 'banda-ambigua' } });
  actor.send({ type: 'COMPROBAR' });
  actor.send({ type: 'REVELAR_UBICAR' });
  actor.send({ type: 'REINICIAR_UBICAR' });
  assert.equal(actor.getSnapshot().context.ubicarRevelada, false);
});

test('step 1: the right option is the one the engine accepts', () => {
  assert.equal(esRespuestaEsperada({ tipo: 'area', codigo: '111' }, esperada), true);
  assert.equal(esRespuestaEsperada({ tipo: 'area', codigo: '112' }, esperada), false);
  const banda = { tipo: 'banda', codigos: ['340', '341'] } as const;
  assert.equal(esRespuestaEsperada({ tipo: 'banda', codigo: '341' }, banda), true);
  const ambigua = { tipo: 'banda-ambigua', codigos: ['711', '721'] } as const;
  assert.equal(esRespuestaEsperada({ tipo: 'banda-ambigua' }, ambigua), true);
  assert.equal(esRespuestaEsperada({ tipo: 'banda', codigo: '711' }, ambigua), false);
});

test('step 2: a measure can be revealed only after a wrong check of that measure', () => {
  const actor = enMedir();
  actor.send({ type: 'REVELAR_MEDIDA', medida: 'fondo' });
  assert.deepEqual(actor.getSnapshot().context.medidasReveladas, []);
  for (const medida of MEDIDAS_TODAS) actor.send({ type: 'COMPARAR', medida, comparacion: 'sin-demerito' });
  actor.send({ type: 'COMPROBAR' });
  actor.send({ type: 'REVELAR_MEDIDA', medida: 'frente' }); // the frontage was right
  actor.send({ type: 'REVELAR_MEDIDA', medida: 'fondo' });
  actor.send({ type: 'REVELAR_MEDIDA', medida: 'fondo' }); // twice is once
  const s = actor.getSnapshot();
  assert.deepEqual(s.context.medidasReveladas, ['fondo']);
  assert.equal(s.matches({ medir: 'error' }), true);
  assert.equal(s.context.comparaciones.fondo, 'sin-demerito');
});

test('step 2: restarting clears its reveals; restarting step 1 does not', () => {
  const actor = enMedir();
  for (const medida of MEDIDAS_TODAS) actor.send({ type: 'COMPARAR', medida, comparacion: 'sin-demerito' });
  actor.send({ type: 'COMPROBAR' });
  actor.send({ type: 'REVELAR_MEDIDA', medida: 'superficie' });
  actor.send({ type: 'REINICIAR_UBICAR' });
  assert.deepEqual(actor.getSnapshot().context.medidasReveladas, ['superficie']);
  actor.send({ type: 'ELEGIR', respuesta: { tipo: 'area', codigo: '111' } });
  actor.send({ type: 'COMPROBAR' });
  actor.send({ type: 'REINICIAR_MEDIR' });
  assert.deepEqual(actor.getSnapshot().context.medidasReveladas, []);
});

test('how each step was solved: at the first try, after attempts, or with the answer revealed', () => {
  const primera = enMedir();
  assert.equal(logroDelPaso(primera.getSnapshot().context, 1), 'a-la-primera');
  primera.send({ type: 'COMPARAR', medida: 'frente', comparacion: 'sin-demerito' });
  primera.send({ type: 'COMPARAR', medida: 'fondo', comparacion: 'con-demerito' });
  primera.send({ type: 'COMPARAR', medida: 'superficie', comparacion: 'con-demerito' });
  primera.send({ type: 'COMPROBAR' });
  assert.equal(primera.getSnapshot().matches('suelo'), true);
  assert.equal(logroDelPaso(primera.getSnapshot().context, 2), 'a-la-primera');

  const intentos = iniciar();
  intentos.send({ type: 'ELEGIR', respuesta: { tipo: 'banda-ambigua' } });
  intentos.send({ type: 'COMPROBAR' });
  intentos.send({ type: 'ELEGIR', respuesta: { tipo: 'area', codigo: '111' } });
  intentos.send({ type: 'COMPROBAR' });
  assert.equal(logroDelPaso(intentos.getSnapshot().context, 1), 'con-intentos');
  for (const medida of MEDIDAS_TODAS) intentos.send({ type: 'COMPARAR', medida, comparacion: 'sin-demerito' });
  intentos.send({ type: 'COMPROBAR' });
  assert.equal(logroDelPaso(intentos.getSnapshot().context, 2), 'con-intentos');
  intentos.send({ type: 'REVELAR_MEDIDA', medida: 'fondo' });
  assert.equal(logroDelPaso(intentos.getSnapshot().context, 2), 'con-ayuda');
});
