import { expect, test } from './csp.ts';

/** Previous / next between cases, and a way back to the parent page (prev-next navigation). */

const vecinos = (page: import('@playwright/test').Page) => page.getByRole('navigation', { name: 'Otros casos' });

test('the first case has a next case and the list, but no previous case', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  const nav = vecinos(page);
  await expect(nav.locator('a[rel="prev"]')).toHaveCount(0);
  await expect(nav.locator('summary')).toHaveText('Casos');
  await expect(nav.locator('.menu-casos a', { hasText: 'Todos (33)' })).toHaveAttribute('href', '/simulador/');
  const siguiente = nav.locator('a[rel="next"]');
  await expect(siguiente).toHaveAccessibleName('Caso siguiente Predio intermedio con una casa SYN-2027-P002');
  await siguiente.click();
  await expect(page).toHaveURL(/\/simulador\/SYN-2027-P002\/$/);
  // Let the new page finish loading: closing it with requests in flight trips the CSP fixture.
  await page.waitForLoadState('load');
});

test('a middle case links to the cases before and after it', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P010/');
  const nav = vecinos(page);
  await expect(nav.locator('a[rel="prev"]')).toHaveAttribute('href', '/simulador/SYN-2027-P009/');
  await expect(nav.locator('a[rel="prev"]')).toHaveAccessibleName('Caso anterior Frentes a dos calles no contiguas SYN-2027-P009');
  await expect(nav.locator('a[rel="next"]')).toHaveAttribute('href', '/simulador/SYN-2027-P011/');
  await nav.locator('a[rel="prev"]').click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('SYN-2027-P009');
  await page.waitForLoadState('load');
});

test('the last case has a previous case and the list, but no next case', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P033/');
  const nav = vecinos(page);
  await expect(nav.locator('a[rel="next"]')).toHaveCount(0);
  await expect(nav.locator('a[rel="prev"]')).toHaveAccessibleName('Caso anterior Predio rústico de uso agrícola SYN-2027-P032');
  await expect(nav.locator('summary')).toBeVisible();
});

for (const [ruta, nombre, destino] of [
  ['/simulador/', 'Volver al inicio', '/'],
  ['/simulador/SYN-2027-P010/', 'Volver a todos los casos', '/simulador/'],
  ['/glosario/', 'Volver al inicio', '/'],
] as const) {
  test(`${ruta} leads back to its parent page`, async ({ page }) => {
    await page.goto(ruta);
    const volver = page.getByRole('navigation', { name: 'Volver' }).getByRole('link');
    await expect(volver).toHaveAccessibleName(nombre);
    await expect(volver).toHaveAttribute('href', destino);
    // It is the first thing the keyboard reaches.
    await page.keyboard.press('Tab');
    await expect(volver).toBeFocused();
  });
}

test('the keyboard reaches previous, the case menu and next in visual order, and Enter follows the link', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P010/');
  const nav = vecinos(page);
  // The options of the closed menu are not in the tab order.
  await expect(nav.getByRole('link')).toHaveCount(2);
  await nav.locator('a[rel="prev"]').focus();
  await page.keyboard.press('Tab');
  await expect(nav.locator('summary')).toBeFocused();
  await page.keyboard.press('Tab');
  const siguiente = nav.locator('a[rel="next"]');
  await expect(siguiente).toBeFocused();
  // The focus ring is drawn (DESIGN.md section 7, level 4).
  expect(await siguiente.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');
  const caja = await siguiente.boundingBox();
  const vista = page.viewportSize()!;
  expect(caja!.y + caja!.height).toBeLessThanOrEqual(vista.height);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/simulador\/SYN-2027-P011\/$/);
  // Wait for the new page to finish loading: a Tab sent earlier can land on the old document.
  await page.waitForLoadState('load');
  // The new page starts at its way back, not in the middle of the old one.
  await page.keyboard.press('Tab');
  await expect(page.getByRole('navigation', { name: 'Volver' }).getByRole('link')).toBeFocused();
});

for (const ancho of [320, 375]) {
  test.describe(`phone ${ancho} px wide`, () => {
    test.use({ viewport: { width: ancho, height: 740 } });

    for (const ruta of ['/simulador/', '/simulador/SYN-2027-P001/', '/simulador/SYN-2027-P010/', '/simulador/SYN-2027-P033/', '/simulador/SYN-2027-P033/?posicion=esquinero', '/glosario/']) {
      test(`${ruta}: no horizontal overflow and 44 px targets`, async ({ page }) => {
        await page.goto(ruta);
        // Measure the finished page (fonts, the step panel, the filtered nav), and never leave it
        // with requests in flight: that trips the CSP fixture.
        await page.waitForLoadState('load');
        const desborde = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(desborde).toBe(0);
        const controles = page.locator('nav[aria-label="Volver"] a, nav[aria-label="Otros casos"] a').filter({ visible: true });
        expect(await controles.count()).toBeGreaterThan(0);
        for (const caja of await controles.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect))) {
          expect(caja.width).toBeGreaterThanOrEqual(44);
          expect(caja.height).toBeGreaterThanOrEqual(44);
          expect(caja.left).toBeGreaterThanOrEqual(0);
          expect(caja.right).toBeLessThanOrEqual(ancho);
        }
      });
    }
  });
}
