import AxeBuilder from '@axe-core/playwright';

import { expect, test } from './csp.ts';

/**
 * The case menu in the middle of «Otros casos»: the positions of the filter, offered at the foot of a
 * case so the filter changes without scrolling back to the list.
 */

type Page = import('@playwright/test').Page;
const vecinos = (page: Page) => page.getByRole('navigation', { name: 'Otros casos' });
const menu = (page: Page) => vecinos(page).locator('details.menu-casos');

/** The filtered nav is shown once the page loads (filtro.ts); wait for it and for the load. */
async function abrir(page: Page, ruta: string, contexto?: string): Promise<void> {
  await page.goto(ruta);
  await page.waitForLoadState('load');
  if (contexto) await expect(vecinos(page)).toContainText(contexto);
}

test('a click opens the menu with every position and its count, and an option opens the filtered list', async ({ page }) => {
  await abrir(page, '/simulador/SYN-2027-P010/');
  await expect(menu(page).getByRole('link')).toHaveCount(0);
  await menu(page).locator('summary').click();
  await expect(menu(page).getByRole('link')).toHaveText([
    'Todos (33)',
    'Intermedio (26)',
    'Esquinero (3)',
    'Cabecero (1)',
    'Manzanero (1)',
    'Con frentes no contiguos (1)',
    'Interior (1)',
  ]);
  await menu(page).getByRole('link', { name: 'Esquinero (3)' }).click();
  await expect(page).toHaveURL(/\/simulador\/\?posicion=esquinero$/);
  await page.waitForLoadState('load');
  await expect(page.getByRole('radio', { name: 'Esquinero (3)' })).toBeChecked();
  await expect(page.getByRole('link', { name: /^SYN-2027-P\d{3}$/ }).filter({ visible: true })).toHaveCount(3);
});

test('the current option is marked with aria-current, with and without the filter', async ({ page }) => {
  await abrir(page, '/simulador/SYN-2027-P010/');
  await expect(menu(page).locator('summary')).toHaveText('Casos');
  await expect(menu(page).locator('a[aria-current="true"]')).toHaveText('Todos (33)');
  await abrir(page, '/simulador/SYN-2027-P030/?posicion=esquinero', 'Esquinero · caso 2 de 3');
  await expect(menu(page).locator('summary')).toHaveText('Casos · Esquinero');
  await expect(menu(page).locator('a[aria-current="true"]')).toHaveText('Esquinero (3)');
  await expect(menu(page).locator('a[aria-current]')).toHaveCount(1);
});

test('Enter opens the menu, Tab walks its options, Escape closes it and gives the focus back', async ({ page }) => {
  await abrir(page, '/simulador/SYN-2027-P030/?posicion=esquinero', 'Esquinero · caso 2 de 3');
  const resumen = menu(page).locator('summary');
  await resumen.focus();
  await page.keyboard.press('Enter');
  await expect(menu(page)).toHaveAttribute('open', '');
  await page.keyboard.press('Tab');
  await expect(menu(page).getByRole('link', { name: 'Todos (33)' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(menu(page).getByRole('link', { name: 'Intermedio (26)' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu(page)).not.toHaveAttribute('open');
  await expect(resumen).toBeFocused();
  // Open again and follow an option with Enter.
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/simulador\/\?posicion=intermedio$/);
  await page.waitForLoadState('load');
});

test('a click outside closes the menu', async ({ page }) => {
  await abrir(page, '/simulador/SYN-2027-P010/');
  await menu(page).locator('summary').click();
  await expect(menu(page)).toHaveAttribute('open', '');
  await page.getByRole('heading', { level: 1 }).click();
  await expect(menu(page)).not.toHaveAttribute('open');
});

test('the open menu has no serious or critical accessibility violations', async ({ page }) => {
  for (const [ruta, contexto] of [['/simulador/SYN-2027-P010/', undefined], ['/simulador/SYN-2027-P033/?posicion=esquinero', 'Esquinero · caso 3 de 3']] as const) {
    await abrir(page, ruta, contexto);
    await menu(page).locator('summary').click();
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const graves = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(graves.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), ruta).toEqual([]);
  }
});

for (const ancho of [320, 375]) {
  test.describe(`phone ${ancho} px wide`, () => {
    test.use({ viewport: { width: ancho, height: 740 } });

    test('the open menu stays in the flow: no overflow, 44 px options', async ({ page }) => {
      await abrir(page, '/simulador/SYN-2027-P033/?posicion=esquinero', 'Esquinero · caso 3 de 3');
      await menu(page).locator('summary').click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
      const cajas = await vecinos(page).locator('summary, a').filter({ visible: true }).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect));
      expect(cajas.length).toBe(10); // previous, summary, 7 options, next
      for (const caja of cajas) {
        expect(caja.height).toBeGreaterThanOrEqual(44);
        expect(caja.width).toBeGreaterThanOrEqual(44);
        expect(caja.left).toBeGreaterThanOrEqual(0);
        expect(caja.right).toBeLessThanOrEqual(ancho);
      }
      // In the flow, not floating: the next case sits below the open menu.
      const panel = await menu(page).locator('.menu-casos-panel').boundingBox();
      const siguiente = await vecinos(page).locator('a[rel="next"]').boundingBox();
      expect(siguiente!.y).toBeGreaterThanOrEqual(panel!.y + panel!.height);
    });
  });
}

for (const [ruta, contexto] of [['/simulador/SYN-2027-P010/', undefined], ['/simulador/SYN-2027-P033/?posicion=esquinero', 'Esquinero · caso 3 de 3']] as const) {
  test(`${ruta}: the open menu pushes the page down and covers nothing`, async ({ page }) => {
    await abrir(page, ruta, contexto);
    await menu(page).locator('summary').click();
    const enlace = page.locator('.normas-paso-ref a').first();
    await enlace.scrollIntoViewIfNeeded();
    const tapado = await enlace.evaluate((a) => {
      const r = a.getBoundingClientRect();
      const arriba = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return arriba === null || !a.contains(arriba);
    });
    expect(tapado).toBe(false);
    // The panel sits above the rules, not on them.
    const panel = (await menu(page).locator('.menu-casos-panel').boundingBox())!;
    const normas = (await page.locator('.normas-paso-ref').first().boundingBox())!;
    expect(panel.y + panel.height).toBeLessThanOrEqual(normas.y);
  });
}

test('on a wide screen the open menu covers neither previous nor next', async ({ page }) => {
  await abrir(page, '/simulador/SYN-2027-P008/?posicion=manzanero', 'Manzanero · caso 1 de 1');
  await menu(page).locator('summary').click();
  const panel = (await menu(page).locator('.menu-casos-panel').boundingBox())!;
  for (const rel of ['prev', 'next']) {
    const b = (await vecinos(page).locator(`a[rel="${rel}"]`).boundingBox())!;
    const solapa = panel.x < b.x + b.width && b.x < panel.x + panel.width && panel.y < b.y + b.height && b.y < panel.y + panel.height;
    expect(solapa, rel).toBe(false);
  }
});
