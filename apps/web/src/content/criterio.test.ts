import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claveCriterioPublica, QUIEN_CONFIRMA_EN_GENERAL, quienConfirma } from './criterio.ts';

test('a criterio says who confirms it and never shows an internal file', () => {
  for (const texto of [quienConfirma('docs/reglas-valuacion.md §10 núm. 4'), quienConfirma('desconocida'), QUIEN_CONFIRMA_EN_GENERAL]) {
    assert.match(texto, /valuador certificado/);
    assert.doesNotMatch(texto, /\.md|reglas-valuacion|§/);
  }
  assert.match(QUIEN_CONFIRMA_EN_GENERAL, /IGECEM/);
});

test('a criterio travels with a public key, never with the internal file', () => {
  assert.equal(claveCriterioPublica('docs/reglas-valuacion.md §10 núm. 4'), 'pendiente-4');
  assert.equal(claveCriterioPublica('docs/reglas-valuacion.md §5'), 'seccion-5');
  assert.equal(claveCriterioPublica('docs/otro.md'), 'criterio');
  assert.equal(claveCriterioPublica('IV.4.1, paso CUARTO, núm. 5'), 'IV.4.1, paso CUARTO, núm. 5');
  assert.equal(quienConfirma('pendiente-2'), quienConfirma('docs/reglas-valuacion.md §10 núm. 2'));
});
