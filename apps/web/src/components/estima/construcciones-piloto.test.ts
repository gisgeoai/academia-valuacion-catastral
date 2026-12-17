// Expected figures derived by hand from docs/reglas-valuacion.md section 4 and the published table
// (Decree 386, p. 722; useful lives of RCAT art. 48 fr. I), never copied from the code under test.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { ANIOS, ANIOS_MAS_DE_80, catalogoConstruccion, categorias, clases, sumaEstimacion, usos, valuarConstruccion } from './construcciones-piloto.ts';

const leer = (archivo: string) => readFileSync(new URL(`../../../../../data/catalogs/2027/${archivo}`, import.meta.url), 'utf8');
const cat = catalogoConstruccion(leer('construction_unit_values.csv'), leer('typology_names.csv'), true);

test('only typologies measured in m² are offered: 100 of the 119', () => {
  assert.equal(cat.tipologias.length, 100);
  assert.ok(!cat.tipologias.some((t) => t.codigo === 'EB1')); // a fence, priced per metre
});

test('the selectors go use → class → category, in the order of the decree', () => {
  assert.deepEqual(usos(cat), ['Habitacional', 'Comercial', 'Industrial', 'Equipamiento', 'Especial']);
  assert.deepEqual(clases(cat, 'Habitacional'), ['Precaria', 'Económica', 'Interés social', 'Regular', 'Buena', 'Muy buena', 'Lujo']);
  assert.deepEqual(categorias(cat, 'Habitacional', 'Regular').map((t) => `${t.codigo} ${t.categoria}`), ['HD1 Baja', 'HD2 Media', 'HD3 Alta']);
});

test('HD2, 50 m² × 2 levels, 10 years, normal: the value step by step', () => {
  // VUC 10,391.00 (p. 722). Useful life 60 → CDA 0.00667; FEC = 1 − 10 × 0.00667 = 0.93330.
  // FGC normal 0.90000; FN for 2 levels 1.00000. Factor = 0.93330 × 0.90000 = 0.83997.
  // Built surface 50.00 × 2 = 100.00 m² (criterio, 3.6). Applicable unit value = 10,391.00 × 0.83997
  // = 8,728.12 ... → 8,728.13; value = 100.00 × 8,728.13 = 872,813.00.
  assert.deepEqual(valuarConstruccion(cat, { tipologia: 'HD2', desplanteM2: '50.00', niveles: 2, anios: 10, conservacion: 'normal' }), {
    ok: true,
    tipologia: 'HD2',
    superficieConstruida: '100.00',
    vuc: '10391.00',
    paginaDecreto: 722,
    vidaUtil: 60,
    vidaUtilSoloManual: false,
    fec: '0.93330',
    fgc: '0.90000',
    fn: '1.00000',
    factor: '0.83997',
    sinEdadNiNiveles: false,
    valorUnitarioAplicable: '8728.13',
    valor: '872813.00',
  });
});

test('ruinous cancels age and levels: factor 0.08000 whatever the age', () => {
  const r = valuarConstruccion(cat, { tipologia: 'HD2', desplanteM2: '50.00', niveles: 3, anios: 40, conservacion: 'ruinoso' });
  assert.equal(r.ok && `${r.fec} ${r.fn} ${r.factor} ${r.sinEdadNiNiveles}`, '1.00000 1.00000 0.08000 true');
});

test('past the useful life the age factor stays at 0.60000: «more than 80 years» is valued as 81', () => {
  assert.equal(ANIOS.at(-1), ANIOS_MAS_DE_80);
  const r = valuarConstruccion(cat, { tipologia: 'HD2', desplanteM2: '50.00', niveles: 1, anios: ANIOS_MAS_DE_80, conservacion: 'bueno' });
  assert.equal(r.ok && r.fec, '0.60000');
});

test('a typology not measured in m² or not in the table is refused', () => {
  assert.deepEqual(valuarConstruccion(cat, { tipologia: 'EB1', desplanteM2: '50.00', niveles: 1, anios: 1, conservacion: 'bueno' }), { ok: false, motivo: 'tipologia' });
  assert.deepEqual(valuarConstruccion(cat, { tipologia: 'ZZ9', desplanteM2: '50.00', niveles: 1, anios: 1, conservacion: 'bueno' }), { ok: false, motivo: 'tipologia' });
});

test('the estimate of the property adds the land and every construction: 340,500.25 + 872,813.00 + 12,000.10', () => {
  // 872,813.00 + 12,000.10 = 884,813.10; + 340,500.25 = 1,225,313.35.
  assert.deepEqual(sumaEstimacion('340500.25', ['872813.00', '12000.10']), { construcciones: '884813.10', total: '1225313.35' });
  assert.deepEqual(sumaEstimacion('340500.25', []), { construcciones: '0.00', total: '340500.25' });
});
