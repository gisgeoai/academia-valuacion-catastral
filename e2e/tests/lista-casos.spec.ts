import AxeBuilder from '@axe-core/playwright';

import { expect, test } from './csp.ts';

/**
 * The case list: each case titled by its own educational note with its key after it, and a screen of
 * its own for every option of the position filter (what the position is, its citation, how many cases).
 */

type Page = import('@playwright/test').Page;
const filtro = (page: Page) => page.getByRole('group', { name: 'Posición del predio en la manzana' });
const titulos = (page: Page) => page.getByRole('heading', { level: 2 }).filter({ visible: true });
const caso = (page: Page, clave: string) => page.getByRole('listitem').filter({ hasText: clave });

const PANTALLAS = [
  {
    radio: 'Intermedio (26)',
    titulo: 'Intermedio · 26 casos',
    descripcion: 'El predio está entre otros predios de la manzana y tiene frente a una sola calle.',
    primero: 'SYN-2027-P001',
    unico: false,
  },
  {
    radio: 'Esquinero (3)',
    titulo: 'Esquinero · 3 casos',
    descripcion: 'El predio está en una esquina de la manzana y tiene frente a dos calles que se cruzan.',
    primero: 'SYN-2027-P006',
    unico: false,
  },
  {
    radio: 'Cabecero (1)',
    titulo: 'Cabecero · 1 caso',
    descripcion: 'El predio ocupa un extremo completo de la manzana y tiene frente a tres calles.',
    primero: 'SYN-2027-P007',
    unico: true,
  },
  {
    radio: 'Manzanero (1)',
    titulo: 'Manzanero · 1 caso',
    descripcion: 'El predio ocupa toda la manzana y tiene frente a las cuatro calles que la rodean.',
    primero: 'SYN-2027-P008',
    unico: true,
  },
  {
    radio: 'Con frentes no contiguos (1)',
    titulo: 'Con frentes no contiguos · 1 caso',
    descripcion: 'El predio atraviesa la manzana de una calle a la opuesta: tiene dos frentes que no se tocan.',
    primero: 'SYN-2027-P009',
    unico: true,
  },
  {
    radio: 'Interior (1)',
    titulo: 'Interior · 1 caso',
    descripcion: 'El predio no tiene frente a ninguna calle',
    primero: 'SYN-2027-P010',
    unico: true,
  },
] as const;

test('each case is titled by what it teaches, with its key after it as a smaller identifier', async ({ page }) => {
  await page.goto('/simulador/');
  const enlace = page.getByRole('link', { name: 'Predio interior, sin frente a la calle SYN-2027-P010' });
  await expect(enlace).toHaveAttribute('href', '/simulador/SYN-2027-P010/');
  await expect(caso(page, 'SYN-2027-P010')).toContainText('Factor 0.50 exacto, que anula los demás factores del terreno.');
  await expect(caso(page, 'SYN-2027-P010')).toContainText('Hueypoxtla · Interior · Dificultad 2 de 5');
  // A note without a colon is all title, and nothing is repeated under it.
  await expect(page.getByRole('link', { name: 'Local comercial en un área de uso comercial SYN-2027-P030' })).toBeVisible();
  await expect(caso(page, 'SYN-2027-P030').locator('.caso-detalle')).toHaveCount(0);
  // Only the cases that stop at step 1 say so.
  await expect(caso(page, 'SYN-2027-P020')).toContainText('Termina en el paso 1');
  await expect(caso(page, 'SYN-2027-P023')).toContainText('Termina en el paso 1');
  await expect(page.locator('.lista-casos li', { hasText: 'Termina en el paso 1' })).toHaveCount(2);

  const tamano = (selector: string) => page.locator(selector).first().evaluate((e) => getComputedStyle(e).fontSize);
  expect(await tamano('.caso-detalle')).toBe(await tamano('.resumen')); // body size, as the summary
  expect(parseFloat(await tamano('.caso-clave'))).toBeLessThan(parseFloat(await tamano('.caso-titulo')));
});

test('«Todas» says how many cases there are, with no foot', async ({ page }) => {
  await page.goto('/simulador/');
  await expect(titulos(page)).toHaveText(['Todas las posiciones · 33 casos']);
  await expect(page.locator('.pie-filtro').filter({ visible: true })).toHaveCount(0);
});

for (const p of PANTALLAS) {
  test(`«${p.radio}» says what the position is, with its citation, and how many cases it has`, async ({ page }) => {
    await page.goto('/simulador/');
    await filtro(page).getByRole('radio', { name: p.radio }).check();
    await expect(titulos(page)).toHaveText([p.titulo]);
    const resultado = page.locator('.resultado-filtro').filter({ visible: true });
    await expect(resultado).toContainText(p.descripcion);
    await expect(resultado.getByRole('link', { name: 'Manual IV.4.1.1 núm. 6 · 29-may-2024 (PDF oficial, abre en otra pestaña)' })).toHaveAttribute(
      'href',
      /legislacion\.edomex\.gob\.mx/,
    );
    await expect(page.getByRole('link', { name: new RegExp(` ${p.primero}$`) })).toBeInViewport({ ratio: 0.99 });
    const pie = page.locator('.pie-filtro').filter({ visible: true });
    await expect(pie).toHaveCount(1);
    await expect(pie.getByRole('link', { name: 'Ver los 33 casos' })).toHaveAttribute('href', '/simulador/');
    if (p.unico) await expect(pie).toContainText('Es el único caso con esta posición.');
    else await expect(pie).not.toContainText('único');
  });
}

test('the foot link leads back to every case', async ({ page }) => {
  await page.goto('/simulador/?posicion=cabecero');
  await page.waitForLoadState('load');
  await page.getByRole('link', { name: 'Ver los 33 casos' }).click();
  await expect(page).toHaveURL(/\/simulador\/$/);
  await expect(filtro(page).getByRole('radio', { name: 'Todas (33)' })).toBeChecked();
  await expect(titulos(page)).toHaveText(['Todas las posiciones · 33 casos']);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the screen of a position is in the HTML and the stylesheet shows it', async ({ page }) => {
    await page.goto('/simulador/');
    await filtro(page).getByRole('radio', { name: 'Interior (1)' }).check();
    await expect(titulos(page)).toHaveText(['Interior · 1 caso']);
    await expect(page.getByRole('link', { name: / SYN-2027-P\d{3}$/ }).filter({ visible: true })).toHaveCount(1);
    await expect(page.locator('.pie-filtro').filter({ visible: true })).toHaveText('Es el único caso con esta posición. Ver los 33 casos');
  });
});

/** DESIGN.md section 10 and the scroll budget of section 6, on every screen of the filter. */
for (const [width, height] of [[320, 568], [375, 667]] as const) {
  test(`at ${width}x${height} every screen of the filter fits the width, shows its first case and has no serious violations`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/simulador/');
    for (const p of PANTALLAS) {
      await filtro(page).getByRole('radio', { name: p.radio }).check();
      await expect(titulos(page)).toHaveText([p.titulo]);
      await expect(page.getByRole('link', { name: new RegExp(` ${p.primero}$`) })).toBeInViewport({ ratio: 0.99 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      const graves = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(graves.map((v) => `${p.radio} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    }
  });
}

for (const [width, height] of [[800, 1100], [1366, 650]] as const) {
  test(`at ${width}x${height} the heading of the chosen position and its first case show together`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/simulador/');
    for (const p of PANTALLAS) {
      await filtro(page).getByRole('radio', { name: p.radio }).check();
      await expect(titulos(page).first()).toBeInViewport({ ratio: 0.99 });
      await expect(page.getByRole('link', { name: new RegExp(` ${p.primero}$`) })).toBeInViewport({ ratio: 0.99 });
    }
  });
}
