import assert from 'node:assert/strict';
import { test } from 'node:test';

import { TITULOS_PASOS } from '../components/simulador/maquina.ts';
import { GLOSARIO } from './glosario.ts';
import { ICONOS, ICONOS_PASOS, ICONOS_TEMAS } from './iconos.ts';

test('every step and every glossary topic has its own icon', () => {
  assert.equal(ICONOS_PASOS.length, TITULOS_PASOS.length);
  assert.equal(new Set(ICONOS_PASOS).size, ICONOS_PASOS.length);
  assert.equal(ICONOS_TEMAS.length, GLOSARIO.grupos.length);
  assert.equal(new Set(ICONOS_TEMAS).size, ICONOS_TEMAS.length);
});

test('no two icons share a drawing: one icon, one meaning', () => {
  const dibujos = Object.values(ICONOS).map((i) => JSON.stringify(i));
  assert.equal(new Set(dibujos).size, dibujos.length);
});
