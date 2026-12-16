import AxeBuilder from '@axe-core/playwright';

import { expect, test } from './csp.ts';

/** DESIGN.md section 10: 0 serious or critical violations, WCAG 2.2 AA. */
async function sinViolacionesGraves(page: import('@playwright/test').Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const graves = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

for (const ruta of ['/', '/simulador/', '/simulador/SYN-2027-P001/', '/simulador/SYN-2027-P010/', '/simulador/SYN-2027-P020/', '/simulador/SYN-2027-P033/', '/simulador/SYN-2027-P033/?posicion=esquinero', '/simulador/?posicion=esquinero', '/glosario/', '/privacidad/']) {
  test(`${ruta} has no serious or critical accessibility violations`, async ({ page }) => {
    await page.goto(ruta);
    await expect(page.locator('h1')).toHaveCount(1);
    await sinViolacionesGraves(page);
  });
}

test('the explained error and the valid step have no serious violations either', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P020/');
  await page.getByRole('radio', { name: /Banda 711/ }).check();
  await page.getByRole('button', { name: 'Comprobar' }).click();
  await expect(page.getByText('REVISAR', { exact: false }).first()).toBeVisible();
  await sinViolacionesGraves(page);
  await page.getByRole('radio', { name: /dos bandas con valor distinto/ }).check();
  await page.getByRole('button', { name: 'Comprobar' }).click();
  await expect(page.getByRole('status')).toContainText('Paso 1 de 5 listo');
  await sinViolacionesGraves(page);
});

for (const [width, height] of [[320, 568], [375, 667], [1366, 768]] as const) {
  test(`at ${width}x${height} the home page map card, with a municipality chosen, has no serious violations nor sideways scroll`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.getByLabel('Municipio', { exact: true }).selectOption('001');
    await expect(page.locator('[data-ficha="001"] a.chip-fuente')).toHaveCount(2);
    await sinViolacionesGraves(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
