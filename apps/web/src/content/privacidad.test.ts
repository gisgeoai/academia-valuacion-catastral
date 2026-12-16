import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PRIVACIDAD } from './privacidad.ts';

const textos = (valor: unknown): string[] =>
  typeof valor === 'string' ? [valor] : Object.values(valor as Record<string, unknown>).flatMap(textos);

test('the privacy wording follows tere-textos: short title, no exclamation marks, links on https', () => {
  assert.ok(PRIVACIDAD.h1.length <= 30, PRIVACIDAD.h1);
  assert.ok(PRIVACIDAD.resumen.length <= 90, PRIVACIDAD.resumen);
  for (const t of textos(PRIVACIDAD)) assert.ok(!/[!¡]/.test(t), t);
  assert.match(PRIVACIDAD.secciones.visitas.href, /^https:\/\//);
  assert.match(PRIVACIDAD.secciones.cambios.href, /^https:\/\//);
});

test('the page is a statement, not the formal LFPDPPP notice, while no personal data is collected', () => {
  assert.notEqual(PRIVACIDAD.titulo.toLowerCase(), 'aviso de privacidad');
  assert.ok(!/aviso de privacidad/i.test(PRIVACIDAD.h1));
  assert.ok(!/cookie/i.test(PRIVACIDAD.secciones.navegador.texto), 'the browser keeps the theme, not cookies');
});
