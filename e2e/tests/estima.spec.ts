/**
 * «Estima tu terreno» (pilot, docs/reglas-valuacion.md section 3.6): choose the place, draw, choose the
 * area and read the estimate, under the site's real CSP. The base map's tiles come from a small extract
 * (e2e/fixtures/mapa-prueba.pmtiles, © OpenStreetMap contributors, ODbL) served in place of the R2
 * bucket, which only answers the production site.
 */
import { readFileSync } from 'node:fs';

import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { superficieDibujada } from '../../packages/motor-valuacion/src/superficie-dibujada.ts';
import { estimacionSinFactores } from '../../packages/motor-valuacion/src/superficie-dibujada.ts';
import { toFixed } from '../../packages/motor-valuacion/src/decimal.ts';
import { expect, test } from './csp.ts';

const TESELAS = readFileSync(new URL('../fixtures/mapa-prueba.pmtiles', import.meta.url));

/** Serves the extract with HTTP ranges and CORS, as the R2 bucket does for the production site. */
async function servirTeselas(page: Page): Promise<string[]> {
  const pedidas: string[] = [];
  await page.route('https://mapa.catastroabierto.org/**', async (route) => {
    const rango = /bytes=(\d+)-(\d+)/.exec(route.request().headers()['range'] ?? '');
    const desde = rango === null ? 0 : Number(rango[1]);
    const hasta = rango === null ? TESELAS.length - 1 : Math.min(Number(rango[2]), TESELAS.length - 1);
    pedidas.push(route.request().url());
    await route.fulfill({
      status: 206,
      body: TESELAS.subarray(desde, hasta + 1),
      headers: {
        'access-control-allow-origin': '*',
        'access-control-expose-headers': 'ETag, Content-Range, Content-Length, Accept-Ranges',
        'content-range': `bytes ${desde}-${hasta}/${TESELAS.length}`,
        'content-type': 'application/vnd.pmtiles',
        etag: '"prueba"',
      },
    });
  });
  return pedidas;
}

/** Coaxustenco, the place abrirMapa centres the map on (data/map/2027/pilot_places.json). */
const COAXUSTENCO = (() => {
  const doc = JSON.parse(readFileSync(new URL('../../data/map/2027/pilot_places.json', import.meta.url), 'utf8')) as {
    municipalities: { cadastral_code: string; places: { name: string; lon: number; lat: number }[] }[];
  };
  const l = doc.municipalities.find((m) => m.cadastral_code === '103')!.places.find((p) => p.name === 'Coaxustenco')!;
  return { lon: l.lon, lat: l.lat };
})();

/**
 * Serves synthetic blocks in place of the Atlas ones, so the proposal does not depend on the data:
 * with `conManzana`, one square block, zone 01 block 005, about 4 km wide around the centre of the map,
 * crossed by a line named PASEO SAN ISIDRO (a street with band 315 in that block, Decree 386 p. 583).
 */
async function servirManzanas(page: Page, conManzana: boolean) {
  const { lon, lat } = COAXUSTENCO;
  const d = 0.02;
  // As data-pipeline/build_pilot_blocks.py serves them: integers of 0.00001°, first point then steps.
  const codificar = (puntos: [number, number][]) => {
    let px = 0;
    let py = 0;
    return puntos.flatMap(([x, y]) => {
      const [ix, iy] = [Math.round(x * 1e5), Math.round(y * 1e5)];
      const paso = [ix - px, iy - py];
      [px, py] = [ix, iy];
      return paso;
    });
  };
  const geo = conManzana
    ? {
        manzanas: [{ z: '01', m: '005', r: [codificar([[lon - d, lat - d], [lon + d, lat - d], [lon + d, lat + d], [lon - d, lat + d], [lon - d, lat - d]])] }],
        calles: [{ c: 'PASEO SAN ISIDRO', l: [codificar([[lon - d, lat], [lon + d, lat]])] }],
      }
    : { manzanas: [], calles: [] };
  await page.route('**/estima-tu-terreno/manzanas/*.json', (route) => route.fulfill({ json: geo }));
}

async function sinViolacionesGraves(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const graves = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

/** Metepec (103), centred on the OpenStreetMap neighbourhood «Coaxustenco», instructions closed. */
async function abrirMapa(page: Page) {
  await page.goto('/estima-tu-terreno/');
  await page.getByLabel('Municipio').selectOption('103');
  const lugar = page.getByLabel('Colonia o localidad');
  await expect(lugar).toBeEnabled();
  await lugar.selectOption({ label: 'Coaxustenco' });
  await page.getByRole('button', { name: 'Ver en el mapa' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Cómo dibujar tu terreno' });
  await expect(dialogo).toBeVisible();
  await dialogo.getByRole('button', { name: 'Entendido' }).click();
  await expect(dialogo).toBeHidden();
  await expect(page.locator('.lienzo-mapa-gl[data-listo="si"]')).toBeVisible({ timeout: 20_000 });
}

/** The vertices the page lists, as the engine takes them. */
async function verticesDeLaPagina(page: Page) {
  const items = page.locator('.lista-vertices li');
  const n = await items.count();
  const vertices = [];
  for (let i = 0; i < n; i += 1) {
    const li = items.nth(i);
    vertices.push({ lon: Number(await li.getAttribute('data-lon')), lat: Number(await li.getAttribute('data-lat')) });
  }
  return vertices;
}

test('step 1 has no serious accessibility violations and loads no map yet', async ({ page }) => {
  const pedidas = await servirTeselas(page);
  await page.goto('/estima-tu-terreno/');
  await expect(page.locator('h1')).toHaveText('Estima tu terreno');
  await expect(page.getByLabel('Colonia o localidad')).toBeDisabled();
  await sinViolacionesGraves(page);
  expect(pedidas).toEqual([]);
});

test('a rectangle drawn with two clicks gives the engine surface and estimate, with the warning and the source', async ({ page }) => {
  const pedidas = await servirTeselas(page);
  await abrirMapa(page);
  expect(pedidas.length).toBeGreaterThan(0);

  const lienzo = page.locator('.lienzo-mapa-gl canvas');
  const caja = (await lienzo.boundingBox())!;
  await lienzo.click({ position: { x: caja.width / 2 - 60, y: caja.height / 2 - 40 } });
  await expect(page.getByText('Primera esquina marcada')).toBeVisible();
  await lienzo.click({ position: { x: caja.width / 2 + 60, y: caja.height / 2 + 40 } });
  await expect(page.getByText('4 de 50 vértices')).toBeVisible();
  await expect(page.getByText('Polígono cerrado.')).toBeVisible();

  // Each missing step is said before computing, in the order of the page.
  await page.getByRole('button', { name: 'Calcular estimación' }).click();
  await expect(page.getByRole('alert')).toHaveText('Dinos si tu terreno tiene construcción.');
  await page.getByLabel('No, solo el terreno').check();
  await page.getByRole('button', { name: 'Calcular estimación' }).click();
  await expect(page.getByRole('alert')).toHaveText('Confirma que tu terreno está dentro de una sola manzana.');
  await page.getByLabel('Mi terreno está dentro de una sola manzana').check();
  await page.getByRole('button', { name: 'Calcular estimación' }).click();
  await expect(page.getByRole('alert')).toHaveText('Dinos si conoces la zona y la manzana de tu terreno.');

  // Zone 01, block 001 of Metepec is in area 001 (Decree 386, p. 583): choosing them assigns the area.
  await page.getByLabel('Sí, las elijo').check();
  await page.getByRole('button', { name: 'Calcular estimación' }).click();
  await expect(page.getByRole('alert')).toHaveText('Elige la zona y la manzana de tu terreno.');
  await page.getByRole('combobox', { name: /^Zona/ }).selectOption('01');
  await page.getByRole('combobox', { name: /^Manzana/ }).selectOption('001');
  await expect(page.locator('.area-asignada')).toHaveText('Tu manzana está en el área homogénea 001 (H2), con valor unitario de $2,837.00 /m².');
  await page.getByRole('button', { name: 'Calcular estimación' }).click();

  const resultado = page.locator('.resultado-estimacion');
  await expect(resultado.getByRole('heading', { name: 'Estimación aproximada' })).toBeVisible();
  const vertices = await verticesDeLaPagina(page);
  expect(vertices).toHaveLength(4);
  const superficie = superficieDibujada(vertices);
  const e = estimacionSinFactores(superficie, '2837.00');
  const conMiles = (t: string) => t.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const [entero, dec] = toFixed(superficie, 2).split('.');
  await expect(resultado).toContainText(`${conMiles(entero!)}.${dec} m²`);
  const [ent2, dec2] = toFixed(e.estimacion, 2).split('.');
  await expect(resultado).toContainText(`$${conMiles(ent2!)}.${dec2}`);
  await expect(resultado).toContainText('$2,837.00 /m²');
  await expect(resultado).toContainText('Zona 01, manzana 001');
  await expect(resultado).toContainText('Área homogénea 001 (H2)');
  await expect(resultado.getByRole('link', { name: 'Conoce el valor comercial' })).toHaveAttribute('href', '/valor-comercial/');
  await expect(resultado).toContainText('no tu valor catastral');
  await expect(resultado.getByRole('link', { name: /Decreto 386, tablas 2027, pág\. 583/ })).toHaveAttribute('href', /#page=583$/);
  await sinViolacionesGraves(page);
});

test('with the keyboard: the cross, the arrows and «Agregar vértice en la cruz» draw a rectangle', async ({ page }) => {
  await servirTeselas(page);
  await abrirMapa(page);
  await page.getByRole('button', { name: 'Agregar vértice en la cruz' }).click();
  await page.locator('.lienzo-mapa-gl canvas').focus();
  for (const tecla of ['ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown']) await page.keyboard.press(tecla);
  await page.waitForTimeout(600);
  const agregar = page.getByRole('button', { name: 'Agregar vértice en la cruz' });
  await agregar.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('4 de 50 vértices')).toBeVisible();
  await expect(agregar).toBeDisabled();
});

test('a polygon warns at 40 vertices and stops at 50; undo and close work', async ({ page }) => {
  await servirTeselas(page);
  await abrirMapa(page);
  await page.getByText('Polígono', { exact: true }).click();
  const lienzo = page.locator('.lienzo-mapa-gl canvas');
  const caja = (await lienzo.boundingBox())!;
  const r = Math.min(caja.width, caja.height) / 3;
  // Points around a circle, in order: a simple polygon.
  const punto = (i: number) => ({ x: caja.width / 2 + r * Math.cos((2 * Math.PI * i) / 50), y: caja.height / 2 + r * Math.sin((2 * Math.PI * i) / 50) });
  for (let i = 0; i < 40; i += 1) await lienzo.click({ position: punto(i) });
  await expect(page.getByText('40 de 50 vértices')).toBeVisible();
  await expect(page.locator('.aviso-cerrar-poligono')).toContainText('estimación aproximada');
  for (let i = 40; i < 50; i += 1) await lienzo.click({ position: punto(i) });
  await expect(page.getByText('50 de 50 vértices')).toBeVisible();
  await expect(page.locator('.aviso-cerrar-poligono')).toContainText('Llegaste a 50 vértices');
  await expect(page.getByRole('button', { name: 'Agregar vértice en la cruz' })).toBeDisabled();
  await lienzo.click({ position: { x: 10, y: 10 } });
  await expect(page.getByText('50 de 50 vértices')).toBeVisible();
  await page.getByRole('button', { name: 'Deshacer vértice' }).click();
  await expect(page.getByText('49 de 50 vértices')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar polígono' }).click();
  await expect(page.getByText('Polígono cerrado.')).toBeVisible();
  await page.getByRole('button', { name: 'Borrar dibujo' }).click();
  await expect(page.getByText('0 de 50 vértices')).toBeVisible();
});

test('without zone and block, the reader must accept the notice before choosing the area from the list', async ({ page }) => {
  await servirTeselas(page);
  await servirManzanas(page, false);
  await abrirMapa(page);
  const lienzo = page.locator('.lienzo-mapa-gl canvas');
  const caja = (await lienzo.boundingBox())!;
  await lienzo.click({ position: { x: caja.width / 2 - 40, y: caja.height / 2 - 30 } });
  await lienzo.click({ position: { x: caja.width / 2 + 40, y: caja.height / 2 + 30 } });
  await page.getByLabel('Mi terreno está dentro de una sola manzana').check();
  await page.getByLabel('No, solo el terreno').check();
  await page.getByLabel('No las conozco').check();
  await expect(page.getByRole('heading', { name: 'No pudimos ubicar tu manzana con el dibujo' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: /^Área homogénea/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Calcular estimación' }).click();
  await expect(page.getByRole('alert')).toHaveText('Para elegir el área sin tu zona ni tu manzana, primero acepta el aviso.');
  await page.getByLabel(/Entiendo y quiero elegir el área/).check();
  await page.getByRole('combobox', { name: /^Área homogénea/ }).selectOption({ index: 1 });
  await page.getByRole('button', { name: 'Calcular estimación' }).click();
  const resultado = page.locator('.resultado-estimacion');
  await expect(resultado).toContainText('Elegida de la lista, sin zona ni manzana.');
  await sinViolacionesGraves(page);
});

test('the drawing proposes its block and the street beside it; the reader accepts, and the band VUS applies', async ({ page }) => {
  await servirTeselas(page);
  await servirManzanas(page, true);
  await abrirMapa(page);
  const lienzo = page.locator('.lienzo-mapa-gl canvas');
  const caja = (await lienzo.boundingBox())!;
  await lienzo.click({ position: { x: caja.width / 2 - 40, y: caja.height / 2 - 30 } });
  await lienzo.click({ position: { x: caja.width / 2 + 40, y: caja.height / 2 + 30 } });
  await page.getByLabel('Mi terreno está dentro de una sola manzana').check();
  await page.getByLabel('No, solo el terreno').check();
  await page.getByLabel('No las conozco').check();

  const propuesta = page.getByRole('region', { name: 'Ubicamos tu dibujo en el mapa catastral' });
  await expect(propuesta).toContainText('Tu dibujo cae en la zona 01, manzana 005.');
  await page.getByRole('button', { name: 'Calcular estimación' }).click();
  await expect(page.getByRole('alert')).toHaveText('Para usar la zona y la manzana de tu dibujo, primero acéptalas.');
  await propuesta.getByLabel('Acepto la zona y la manzana asignadas con mi dibujo').check();

  // Block 005 has bands; the street the drawing touches is proposed and already chosen.
  const calles = page.getByRole('group', { name: '¿A qué calle da el acceso principal de tu terreno?' });
  await expect(calles.getByLabel(/PASEO SAN ISIDRO/)).toBeChecked();
  await expect(calles).toContainText('(junto a tu dibujo)');
  await page.getByRole('button', { name: 'Calcular estimación' }).click();
  const resultado = page.locator('.resultado-estimacion');
  await expect(resultado).toContainText('Zona 01, manzana 005');
  await expect(resultado).toContainText('Banda 315 · PASEO SAN ISIDRO');
  await expect(resultado).toContainText('$3,263.00 /m²');
  await expect(resultado.getByRole('link', { name: /pág\. 583/ })).toHaveAttribute('href', /#page=583$/);

  // Another street without a band: the area VUS of the block applies instead.
  await calles.getByLabel('A otra calle').check();
  await expect(resultado).toHaveCount(0);
  await page.getByRole('button', { name: 'Calcular estimación' }).click();
  await expect(page.locator('.resultado-estimacion')).toContainText('Área homogénea');
  await sinViolacionesGraves(page);
});

test('a construction drawn on its own layer and chosen from lists is valued by the engine and fills the sheet', async ({ page }) => {
  await servirTeselas(page);
  await servirManzanas(page, false);
  await abrirMapa(page);
  const lienzo = page.locator('.lienzo-mapa-gl canvas');
  const caja = (await lienzo.boundingBox())!;
  // The lot, then a smaller construction inside it.
  await lienzo.click({ position: { x: caja.width / 2 - 80, y: caja.height / 2 - 60 } });
  await lienzo.click({ position: { x: caja.width / 2 + 80, y: caja.height / 2 + 60 } });
  await page.getByLabel('Mi terreno está dentro de una sola manzana').check();
  await page.getByLabel('Sí, quiero agregarla').check();
  await page.getByRole('button', { name: 'Agregar construcción' }).click();
  await expect(page.getByRole('group', { name: 'Capa que dibujas' }).getByLabel(/Construcción 1/)).toBeChecked();
  await lienzo.click({ position: { x: caja.width / 2 - 30, y: caja.height / 2 - 20 } });
  await lienzo.click({ position: { x: caja.width / 2 + 30, y: caja.height / 2 + 20 } });

  const ficha = page.getByRole('group', { name: 'Construcción 1' });
  await expect(ficha).toContainText('Planta baja dibujada:');
  await expect(ficha).not.toContainText('fuera de tu terreno');
  // Nothing is typed: every field is a list.
  await expect(ficha.getByRole('textbox')).toHaveCount(0);
  await ficha.getByRole('combobox', { name: 'Uso' }).selectOption('Habitacional');
  await ficha.getByRole('combobox', { name: 'Clase' }).selectOption('Regular');
  await ficha.getByRole('combobox', { name: 'Categoría' }).selectOption('HD2');
  await ficha.getByRole('combobox', { name: 'Niveles' }).selectOption('2');
  await page.getByRole('button', { name: 'Calcular estimación' }).click();
  await expect(page.getByRole('alert')).toHaveText('Elige uso, clase, categoría, antigüedad y estado de la construcción 1.');
  await ficha.getByRole('combobox', { name: 'Antigüedad' }).selectOption('10');
  await ficha.getByRole('combobox', { name: 'Estado de conservación' }).selectOption('normal');
  await expect(ficha.locator('.area-asignada')).toContainText('valor de la construcción');

  await page.getByLabel('Sí, las elijo').check();
  await page.getByRole('combobox', { name: /^Zona/ }).selectOption('01');
  await page.getByRole('combobox', { name: /^Manzana/ }).selectOption('001');
  await page.getByRole('button', { name: 'Calcular estimación' }).click();

  const resultado = page.locator('.resultado-estimacion');
  await expect(resultado).toContainText('Estimación del inmueble');
  const cedula = page.getByRole('region', { name: 'Cédula de estimación' });
  await expect(cedula).toContainText('HD2 · Habitacional regular media');
  // HD2, 10 years, normal, 2 levels: FEC 0.93330, FGC 0.90000, FN 1.00000, factor 0.83997 (rules 4.2).
  for (const cifra of ['0.93330', '0.90000', '1.00000', '0.83997', '$10,391.00 /m²', '$8,728.13 /m²']) await expect(cedula).toContainText(cifra);
  await expect(cedula).toContainText('No se pide');
  await expect(cedula.getByRole('button', { name: 'Imprimir cédula' })).toBeVisible();
  await sinViolacionesGraves(page);
});

test('a closed drawing can be edited before computing: tap a vertex and its new place, or move it to the cross, and undo', async ({ page }) => {
  await servirTeselas(page);
  await servirManzanas(page, false);
  await abrirMapa(page);
  const lienzo = page.locator('.lienzo-mapa-gl canvas');
  const caja = (await lienzo.boundingBox())!;
  const esquina = { x: caja.width / 2 - 80, y: caja.height / 2 - 60 };
  await lienzo.click({ position: esquina });
  await lienzo.click({ position: { x: caja.width / 2 + 80, y: caja.height / 2 + 60 } });
  await page.getByLabel('No, solo el terreno').check();
  await page.getByLabel('Mi terreno está dentro de una sola manzana').check();
  await page.getByLabel('Sí, las elijo').check();
  await page.getByRole('combobox', { name: /^Zona/ }).selectOption('01');
  await page.getByRole('combobox', { name: /^Manzana/ }).selectOption('001');
  const calcular = page.getByRole('button', { name: 'Calcular estimación' });
  const superficie = page.locator('.resultado-estimacion').getByText(/m²/).first();
  await calcular.click();
  const antes = await superficie.textContent();

  // Tap a corner, then its new place: one pointer, no drag (WCAG 2.5.7).
  await page.getByRole('button', { name: 'Editar forma' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Toca un vértice' })).toBeVisible();
  await lienzo.click({ position: esquina });
  await expect(page.getByText(/Vértice \d elegido/)).toBeVisible();
  await lienzo.click({ position: { x: esquina.x - 50, y: esquina.y - 40 } });
  await expect(page.locator('.resultado-estimacion')).toHaveCount(0);
  await page.getByRole('button', { name: 'Terminar edición' }).click();
  await calcular.click();
  const despues = await superficie.textContent();
  expect(despues).not.toEqual(antes);

  // With the keyboard: choose a vertex in the list and move it to the cross; then undo it.
  await page.getByRole('button', { name: 'Editar forma' }).click();
  await page.getByRole('combobox', { name: 'Vértice que mueves' }).selectOption({ label: 'Vértice 3' });
  await page.getByRole('button', { name: 'Mover el vértice a la cruz' }).click();
  await page.getByRole('button', { name: 'Deshacer movimiento' }).click();
  await expect(page.getByRole('button', { name: 'Deshacer movimiento' })).toBeDisabled();
  await page.getByRole('button', { name: 'Terminar edición' }).click();
  await calcular.click();
  await expect(superficie).toHaveText(despues!);

  // Dragging a vertex moves it too, and the map does not pan under it.
  await page.getByRole('button', { name: 'Editar forma' }).click();
  await lienzo.scrollIntoViewIfNeeded();
  const ahora = (await lienzo.boundingBox())!;
  const opuesta = { x: ahora.x + ahora.width / 2 + 80, y: ahora.y + ahora.height / 2 + 60 };
  await page.mouse.move(opuesta.x, opuesta.y);
  await page.mouse.down();
  await page.mouse.move(opuesta.x + 30, opuesta.y + 30, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByRole('button', { name: 'Deshacer movimiento' })).toBeEnabled();
  await page.getByRole('button', { name: 'Terminar edición' }).click();
  await calcular.click();
  await expect(superficie).not.toHaveText(despues!);
  await sinViolacionesGraves(page);
});

test('up to 10 constructions, with the reminder that it is an exercise before the tenth', async ({ page }) => {
  await servirTeselas(page);
  await servirManzanas(page, false);
  await abrirMapa(page);
  const lienzo = page.locator('.lienzo-mapa-gl canvas');
  const caja = (await lienzo.boundingBox())!;
  await lienzo.click({ position: { x: caja.width / 2 - 80, y: caja.height / 2 - 60 } });
  await lienzo.click({ position: { x: caja.width / 2 + 80, y: caja.height / 2 + 60 } });
  await page.getByLabel('Sí, quiero agregarla').check();
  const agregar = page.getByRole('button', { name: /Agregar (otra )?construcción/ });
  for (let n = 1; n <= 6; n += 1) await agregar.click();
  await expect(page.getByText(/Llevas \d+ de 10 construcciones/)).toHaveCount(0);
  await agregar.click();
  await expect(page.getByText('Llevas 7 de 10 construcciones', { exact: false })).toContainText('no es una valuación oficial');
  for (let n = 8; n <= 10; n += 1) await agregar.click();
  await expect(page.getByRole('group', { name: 'Construcción 10' })).toBeVisible();
  await expect(agregar).toBeDisabled();
  await expect(page.getByText('Llegaste al máximo de 10 construcciones', { exact: false })).toContainText('ejercicio de valuación');
  await sinViolacionesGraves(page);
});

test('the commercial value preview page and the tools tabs', async ({ page }) => {
  await page.goto('/');
  const pestanas = page.getByRole('navigation', { name: 'Herramientas' });
  await expect(pestanas.getByRole('link', { name: /Valor comercial.*Próximamente/ })).toHaveAttribute('href', '/valor-comercial/');
  await pestanas.getByRole('link', { name: /Valor comercial/ }).click();
  await expect(page.locator('h1')).toHaveText('Valor comercial');
  await expect(page.getByRole('navigation', { name: 'Herramientas' }).getByRole('link', { name: /Valor comercial/ })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByText('Ley del ISR, art. 125')).toBeVisible();
  await sinViolacionesGraves(page);
  await page.getByRole('link', { name: 'Estima tu terreno', exact: true }).last().click();
  await expect(page.locator('h1')).toHaveText('Estima tu terreno');
});

for (const [width, height] of [[320, 568], [375, 667]] as const) {
  test(`at ${width}x${height} the open map has no sideways scroll and the instructions fit`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await servirTeselas(page);
    await abrirMapa(page);
    const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(ancho).toBeLessThanOrEqual(width);
    await page.getByRole('button', { name: 'Cómo dibujar' }).click();
    const dialogo = page.getByRole('dialog', { name: 'Cómo dibujar tu terreno' });
    await expect(dialogo.getByRole('button', { name: 'Entendido' })).toBeInViewport();
    await sinViolacionesGraves(page);
  });
}
