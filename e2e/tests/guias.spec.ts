import AxeBuilder from '@axe-core/playwright';

import { expect, test } from './csp.ts';
import { ubicar } from './ubicar.ts';

/** The guide of each step: ideas and formulas, closed until the student opens them. */

type Page = import('@playwright/test').Page;
const guia = (page: Page, paso: number) => page.locator(`[data-guia="${paso}"]`);
const abrirTodo = async (page: Page) => {
  for (const s of await page.locator('.guia-paso summary').all()) await s.click();
};

test('step 1 opens its ideas and its formulas, and starts with both closed', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  await expect(page.locator('.guia-paso details[open]')).toHaveCount(0);
  await guia(page, 1).getByText('Ideas para entender este paso').click();
  await expect(guia(page, 1).getByText('Manda la calle del acceso principal.')).toBeVisible();
  await guia(page, 1).getByText('Fórmulas de este paso, en orden').click();
  await expect(guia(page, 1).getByText('zona + manzana → área homogénea')).toBeVisible();
});

test('the guide stays open when step 1 is right, and step 2 brings its own', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  await guia(page, 1).getByText('Ideas para entender este paso').click();
  await page.getByRole('radio', { name: /Área homogénea 111/ }).check();
  await page.getByRole('button', { name: 'Comprobar' }).click();
  await expect(guia(page, 1).locator('details').first()).toHaveAttribute('open', '');
  await expect(guia(page, 2)).toHaveCount(1);
  await guia(page, 2).getByText('Fórmulas de este paso, en orden').click();
  await expect(guia(page, 2).getByText('Fo > FoB → baja el valor')).toBeVisible();
});

test('the steps that are not open yet can be read ahead, in order and with their citation', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  const siguientes = page.getByRole('region', { name: 'El cálculo en 5 pasos' });
  await expect(siguientes.locator('summary')).toHaveText(['Paso 2: Medir', 'Paso 3: Suelo · aún sin práctica', 'Paso 4: Construcción · aún sin práctica', 'Paso 5: Total · aún sin práctica']);
  await siguientes.getByText('Paso 3: Suelo').click();
  await expect(guia(page, 3).locator('.guia-formula-nombre .clave')).toHaveText(['3.1', '3.2', '3.3', '3.4', '3.5', '3.6', '3.7', '3.8', '3.9', '3.10']);
  for (const f of await guia(page, 3).locator('.guia-formulas > li').all()) await expect(f.getByRole('link')).toHaveCount(1);
});

test('a case that ends at step 1 says so and still shows how the calculation goes on', async ({ page }) => {
  await ubicar(page, 'SYN-2027-P023', /no aparece en la tabla/);
  const siguientes = page.getByRole('region', { name: 'El cálculo en 5 pasos' });
  await expect(page.getByRole('navigation', { name: 'Pasos del simulador' })).toContainText('Este caso termina en el paso 1');
  await expect(siguientes).toContainText('Así sigue el cálculo cuando sí hay un valor por metro cuadrado.');
  await expect(siguientes.locator('summary')).toHaveCount(4);
});

test('the guide opens with the keyboard', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  await guia(page, 1).locator('summary').first().focus();
  await page.keyboard.press('Enter');
  await expect(guia(page, 1).locator('details').first()).toHaveAttribute('open', '');
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`everything open has no serious violations, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await ubicar(page, 'SYN-2027-P001', /Área homogénea 111/);
    await abrirTodo(page);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  });
}

test.describe('phone 320 px wide', () => {
  test.use({ viewport: { width: 320, height: 740 } });

  test('everything open fits, and each summary is a 44 px target', async ({ page }) => {
    await ubicar(page, 'SYN-2027-P001', /Área homogénea 111/);
    await abrirTodo(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    for (const s of await page.locator('.guia-paso summary').all()) expect((await s.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  });
});
