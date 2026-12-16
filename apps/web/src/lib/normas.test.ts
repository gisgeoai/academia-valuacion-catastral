import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { enlaceANorma, enlaceDeCita, NORMAS, paginaDeCita, type ClaveNorma } from './normas.ts';
import { SIMULADOR } from './casos.ts';
import { TERMINOS } from './glosario.ts';
import * as guias from '../content/simulador/guias.ts';
import * as medir from '../content/simulador/medir.ts';
import * as normasDelPaso from '../content/simulador/normas.ts';
import * as suelo from '../content/simulador/suelo.ts';
import * as ubicar from '../content/simulador/ubicar.ts';

const NORMAS_CON_PAGINA = new Set(['CFEM', 'RCAT', 'Manual']);

/** Every {fuente, referencia} or {norma, referencia(s)} reachable from a value, functions aside. */
function citasEn(valor: unknown, vistas = new Set<unknown>()): [string, string][] {
  if (valor === null || typeof valor !== 'object' || vistas.has(valor)) return [];
  vistas.add(valor);
  const o = valor as Record<string, unknown>;
  const propias: [string, string][] = [];
  const norma = typeof o.fuente === 'string' ? o.fuente : typeof o.norma === 'string' ? o.norma : null;
  const ref = typeof o.referencia === 'string' ? o.referencia : typeof o.referencias === 'string' ? o.referencias : null;
  if (norma !== null && ref !== null) propias.push([norma, ref]);
  return [...propias, ...Object.values(o).flatMap((v) => citasEn(v, vistas))];
}

/** Literal citations written in the components: «{ fuente: 'Manual', referencia: '…' }» and enlaceANorma('Manual', '…'). */
function citasLiterales(dir: string): [string, string][] {
  const fuera: [string, string][] = [];
  for (const nombre of readdirSync(dir, { recursive: true }) as string[]) {
    if (!/\.(tsx|astro)$/.test(nombre)) continue;
    const texto = readFileSync(join(dir, nombre), 'utf8');
    for (const m of texto.matchAll(/fuente: '(\w+)', referencia: '([^']+)'/g)) fuera.push([m[1] as string, m[2] as string]);
    for (const m of texto.matchAll(/enlaceANorma\('(\w+)', '([^']+)'\)/g)) fuera.push([m[1] as string, m[2] as string]);
  }
  return fuera;
}

test('every citation the site shows opens the official PDF at its page', () => {
  const todas = [
    ...citasEn(SIMULADOR),
    ...citasEn(TERMINOS),
    ...[guias, medir, normasDelPaso, suelo, ubicar].flatMap((m) => citasEn({ ...m })),
    ...citasLiterales(new URL('../components', import.meta.url).pathname),
    ...citasLiterales(new URL('../pages', import.meta.url).pathname),
  ].filter(([norma]) => NORMAS_CON_PAGINA.has(norma));
  assert.ok(todas.length > 40, `only ${todas.length} citations found`);
  const sinPagina = [...new Set(todas.map(([n, r]) => `${n} | ${r}`))].filter((k) => {
    const [n, r] = k.split(' | ') as [ClaveNorma, string];
    return paginaDeCita(n, r) === undefined;
  });
  assert.deepEqual(sinPagina, []);
});

test('the link carries the page of the PDF the official URL serves', () => {
  assert.equal(enlaceDeCita({ fuente: 'Manual', referencia: 'IV.4.1.1 núm. 6' }), `${NORMAS.Manual.url}#page=51`);
  assert.equal(enlaceDeCita({ fuente: 'CFEM', referencia: 'art. 168' }), `${NORMAS.CFEM.url}#page=205`);
  assert.equal(enlaceANorma('RCAT', 'art. 2, fr. I'), `${NORMAS.RCAT.url}#page=2`);
  assert.equal(enlaceDeCita({ fuente: 'criterio', referencia: 'pendiente-4' }), null);
});

test('a citation with no page in the index, or a table by record, opens the document at its start', () => {
  assert.equal(paginaDeCita('Decreto386', 'tablas del municipio'), undefined);
  assert.equal(enlaceANorma('Decreto386', 'tablas del municipio'), NORMAS.Decreto386.url);
  assert.equal(enlaceANorma('Manual', 'no existe'), NORMAS.Manual.url);
});
