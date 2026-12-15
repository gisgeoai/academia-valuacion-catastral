// Step 3 of the machine, with cases as the engine wrote them. Run with: node --test (Node strips the types).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createActor } from 'xstate';

import { MEDIDAS } from '../../../../../packages/motor-valuacion/src/ejercicio-medir.ts';
import { SIMULADOR } from '../../lib/casos.ts';
import { logroDelPaso, maquinaSimulador, respuestaSuelo, type CampoEscrito } from './maquina.ts';

function caso(clave: string) {
  const c = SIMULADOR.cases.find((x) => x.synthetic_key === clave);
  if (c === undefined || c.measure === null || c.land === null || c.locate.area === null) throw new Error(`no case ${clave} with step 3`);
  return { ...c, measure: c.measure, land: c.land, area: c.locate.area };
}

/** An actor of a case that already solved steps 1 and 2. */
function enSuelo(clave: string) {
  const c = caso(clave);
  const actor = createActor(maquinaSimulador, {
    input: { esperada: c.locate.expected, medidas: c.measure.expected, suelo: c.land.expected },
  }).start();
  actor.send({ type: 'ELEGIR', respuesta: { tipo: 'area', codigo: c.area.code } });
  actor.send({ type: 'COMPROBAR' });
  for (const medida of MEDIDAS) actor.send({ type: 'COMPARAR', medida, comparacion: c.measure.expected[medida] });
  actor.send({ type: 'COMPROBAR' });
  assert.equal(actor.getSnapshot().matches({ suelo: 'enCurso' }), true);
  return { actor, esperado: c.land.expected };
}

const escribir = (actor: ReturnType<typeof enSuelo>['actor'], textos: Partial<Record<CampoEscrito, string>>) => {
  for (const [campo, texto] of Object.entries(textos)) actor.send({ type: 'ESCRIBIR', campo: campo as CampoEscrito, texto });
};

test('step 3: the right answer, typed as the student would, finishes the step at the first try', () => {
  const { actor, esperado } = enSuelo('SYN-2027-P001');
  actor.send({ type: 'ELEGIR_POSICION', posicion: 'intermedio' });
  escribir(actor, { factorAplicable: '1', valorUnitario: '$629', valorTerreno: '125,800.00' });
  actor.send({ type: 'COMPROBAR' });
  assert.equal(actor.getSnapshot().matches('construccion'), true);
  assert.equal(esperado.valorTerreno, '125800.00');
  assert.equal(logroDelPaso(actor.getSnapshot().context, 3), 'a-la-primera');
});

test('step 3: empty fields are notices, not an attempt, and the step stays in progress', () => {
  const { actor } = enSuelo('SYN-2027-P001');
  actor.send({ type: 'COMPROBAR' });
  const s = actor.getSnapshot();
  assert.equal(s.matches({ suelo: 'enCurso' }), true);
  assert.equal(s.context.intentosSuelo, 0);
  assert.deepEqual(
    s.context.evaluacionSuelo?.avisos.map((a) => a.campo),
    ['posicion', 'factorAplicable', 'valorUnitario', 'valorTerreno'],
  );
  actor.send({ type: 'REVELAR_SUELO' });
  assert.equal(actor.getSnapshot().context.sueloRevelado, false); // no attempt yet: nothing to reveal
});

test('step 3: a broken rule is an attempt; editing a field clears only what was said about it', () => {
  const { actor } = enSuelo('SYN-2027-P015');
  actor.send({ type: 'ELEGIR_POSICION', posicion: 'esquinero' });
  escribir(actor, { frente: '0.58571', fondo: '0.73423', irregularidad: '0.79240', area: '0.98719', topografia: '0.98587' });
  // The product of the right factors, 0.33165, left under the floor.
  escribir(actor, { factorAplicable: '0.33165', valorUnitario: '2180', valorTerreno: '592088' });
  actor.send({ type: 'COMPROBAR' });
  let s = actor.getSnapshot();
  assert.equal(s.matches({ suelo: 'error' }), true);
  assert.equal(s.context.intentosSuelo, 1);
  assert.deepEqual(
    s.context.evaluacionSuelo?.errores.map((e) => [e.campo, e.codigo]),
    [
      ['posicion', 'posicion-de-tabla'],
      ['factorAplicable', 'falta-el-piso'],
    ],
  );
  assert.deepEqual(s.context.marcasPosicion, { esquinero: false });

  actor.send({ type: 'ELEGIR_POSICION', posicion: 'intermedio' });
  s = actor.getSnapshot();
  assert.equal(s.matches({ suelo: 'error' }), true); // the floor is still wrong
  assert.deepEqual(s.context.evaluacionSuelo?.errores.map((e) => e.campo), ['factorAplicable']);
  assert.equal(s.context.comprobadosSuelo.includes('posicion'), false);

  actor.send({ type: 'ESCRIBIR', campo: 'factorAplicable', texto: '0.5' });
  assert.equal(actor.getSnapshot().matches({ suelo: 'enCurso' }), true);
  actor.send({ type: 'COMPROBAR' });
  s = actor.getSnapshot();
  assert.equal(s.matches('construccion'), true);
  assert.deepEqual(s.context.marcasPosicion, { esquinero: false, intermedio: true });
  assert.equal(logroDelPaso(s.context, 3), 'con-intentos');
});

test('step 3: revealing after an attempt changes no answer, and the record stays until a restart', () => {
  const { actor } = enSuelo('SYN-2027-P010');
  actor.send({ type: 'ELEGIR_POSICION', posicion: 'intermedio' });
  escribir(actor, { factorAplicable: '1.00000', valorUnitario: '245', valorTerreno: '149205' });
  actor.send({ type: 'COMPROBAR' });
  actor.send({ type: 'REVELAR_SUELO' });
  let s = actor.getSnapshot();
  assert.equal(s.context.sueloRevelado, true);
  assert.equal(s.context.posicionSuelo, 'intermedio');
  assert.equal(s.matches({ suelo: 'error' }), true);

  actor.send({ type: 'ELEGIR_POSICION', posicion: 'interior' });
  escribir(actor, { factorAplicable: '0.50000', valorUnitario: '122.50', valorTerreno: '74,602.50' });
  actor.send({ type: 'COMPROBAR' });
  s = actor.getSnapshot();
  assert.equal(s.matches('construccion'), true);
  assert.equal(logroDelPaso(s.context, 3), 'con-ayuda');

  actor.send({ type: 'REINICIAR_SUELO' });
  s = actor.getSnapshot();
  assert.equal(s.matches({ suelo: 'enCurso' }), true);
  assert.deepEqual([s.context.textosSuelo, s.context.posicionSuelo, s.context.sueloRevelado, s.context.intentosSuelo], [{}, null, false, 0]);
});

test('step 3: restarting step 2 closes step 3 and keeps its answers, not the explanations of its check', () => {
  const { actor } = enSuelo('SYN-2027-P001');
  actor.send({ type: 'ELEGIR_POSICION', posicion: 'esquinero' });
  actor.send({ type: 'COMPROBAR' });
  actor.send({ type: 'REINICIAR_MEDIR' });
  const s = actor.getSnapshot();
  assert.equal(s.matches({ medir: 'enCurso' }), true);
  assert.equal(s.context.posicionSuelo, 'esquinero');
  assert.equal(s.context.evaluacionSuelo, null);
});

test('step 3: the answer the engine reads is what the student typed, FP being the chosen position', () => {
  assert.deepEqual(respuestaSuelo({ textosSuelo: { fondo: '0.9', valorTerreno: '1,000' }, posicionSuelo: 'cabecero' }), {
    factores: { frente: undefined, fondo: '0.9', irregularidad: undefined, area: undefined, topografia: undefined, restriccion: undefined },
    posicion: 'cabecero',
    factorAplicable: '',
    valorUnitario: '',
    valorTerreno: '1,000',
  });
});
