import { test } from 'node:test';
import assert from 'node:assert/strict';
import { etiquetaCriterio, QUIEN_CONFIRMA_EN_GENERAL, quienConfirma } from './criterio.ts';

test('a criterio says who confirms it and never shows its key', () => {
  for (const texto of [quienConfirma('pendiente-4'), quienConfirma('seccion-5'), quienConfirma('desconocida'), QUIEN_CONFIRMA_EN_GENERAL]) {
    assert.match(texto, /valuador certificado/);
    assert.doesNotMatch(texto, /\.md|reglas-valuacion|§|pendiente|seccion/);
  }
  assert.match(QUIEN_CONFIRMA_EN_GENERAL, /IGECEM/);
});

test('each open question has its own authority', () => {
  assert.match(quienConfirma('pendiente-2'), /IGECEM/);
  assert.match(quienConfirma('pendiente-4'), /catastro de tu municipio/);
});

test('the label of a criterio says what it decides, when its key has it', () => {
  assert.equal(etiquetaCriterio('seccion-5-decimales'), 'criterio (2 decimales): lo confirma un valuador certificado o el catastro de tu municipio');
  assert.equal(etiquetaCriterio('seccion-5-desempate'), 'criterio (desempate del 5): lo confirma un valuador certificado o el catastro de tu municipio');
  assert.equal(etiquetaCriterio('pendiente-4'), 'criterio: lo confirma un valuador certificado o el catastro de tu municipio');
});
