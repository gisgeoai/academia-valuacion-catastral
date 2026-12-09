import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUIEN_CONFIRMA_EN_GENERAL, quienConfirma } from './criterio.ts';

test('a criterio says who confirms it and never shows an internal file', () => {
  for (const texto of [quienConfirma('docs/reglas-valuacion.md §10 núm. 4'), quienConfirma('desconocida'), QUIEN_CONFIRMA_EN_GENERAL]) {
    assert.match(texto, /valuador certificado/);
    assert.doesNotMatch(texto, /\.md|reglas-valuacion|§/);
  }
  assert.match(QUIEN_CONFIRMA_EN_GENERAL, /IGECEM/);
});
