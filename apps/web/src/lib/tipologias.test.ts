import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { ICONOS } from './iconos.ts';
import { enlaceAlGlosario, iconoDeTipologia, primeraOracion, tipologiasDelCsv } from './tipologias.ts';

const TIPOS = tipologiasDelCsv(readFileSync(new URL('../../../../data/catalogs/2027/typology_names.csv', import.meta.url), 'utf8'));

test('the 119 priced typologies, each with an id, an icon of the set and a verbatim structure', () => {
  assert.equal(TIPOS.length, 119);
  assert.equal(new Set(TIPOS.map((t) => t.id)).size, 119);
  for (const t of TIPOS) {
    assert.ok(t.icono in ICONOS, t.codigo);
    assert.ok(t.estructura.length > 0, t.codigo);
    assert.ok(t.pagina >= 37 && t.pagina <= 198, t.codigo);
  }
});

test('HD2 reads as a plain name, its sheet on page 51', () => {
  const hd2 = TIPOS.find((t) => t.codigo === 'HD2')!;
  assert.equal(hd2.termino, 'HD2 · Habitacional regular media');
  assert.equal(hd2.sencillo, 'Construcción de uso habitacional, clase regular y categoría media.');
  assert.equal(hd2.pagina, 51);
  assert.equal(enlaceAlGlosario('HD2'), '/glosario/#tipologia-hd2');
});

test('icons: the special class where there is one, else the use', () => {
  assert.equal(iconoDeTipologia('EA1', 'Alberca (sencilla)'), 'tipo-alberca');
  assert.equal(iconoDeTipologia('EM1', 'Cancha césped'), 'tipo-cancha');
  assert.equal(iconoDeTipologia('EQ1', 'Contenedor'), 'tipo-especial');
  assert.equal(iconoDeTipologia('QF1', 'Hospital'), 'tipo-equipamiento');
  assert.equal(iconoDeTipologia('IA1', 'Económica'), 'tipo-industrial');
});

test('the first sentence of an official text', () => {
  assert.equal(primeraOracion('Muro de carga. Elementos de concreto.'), 'Muro de carga.');
  assert.equal(primeraOracion('Sin punto final'), 'Sin punto final');
});
