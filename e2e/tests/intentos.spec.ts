import AxeBuilder from '@axe-core/playwright';

import { expect, test } from './csp.ts';
import { ubicar } from './ubicar.ts';

/** Attempts: each checked option is marked right or wrong, and every step can be restarted. */

type Page = import('@playwright/test').Page;
const comprobar = (page: Page) => page.getByRole('button', { name: 'Comprobar' }).click();
const reiniciar = (page: Page, paso: number) => page.getByRole('button', { name: `Reiniciar paso ${paso}` });
const pregunta = (page: Page, medida: string) => page.getByRole('group', { name: new RegExp(`${medida} baja el valor`) });

async function sinViolacionesGraves(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`step 1 marks each wrong option, keeps the marks and restarts (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/simulador/SYN-2027-P001/');
    await expect(reiniciar(page, 1)).toHaveCount(0);
    for (const opcion of [/La manzana no aparece/, /dos bandas con valor distinto/]) {
      await page.getByRole('radio', { name: opcion }).check();
      await expect(page.getByRole('radio', { name: opcion })).not.toHaveAccessibleName(/Incorrecta/);
      await comprobar(page);
      await expect(page.getByRole('radio', { name: opcion })).toHaveAccessibleName(/Incorrecta$/);
    }
    await expect(page.getByRole('radio', { name: /Incorrecta/ })).toHaveCount(2);
    await expect(page.getByText('Puedes intentarlo las veces que necesites.')).toBeVisible();
    await sinViolacionesGraves(page);

    await reiniciar(page, 1).click();
    await expect(page.getByRole('radio', { name: /Incorrecta/ })).toHaveCount(0);
    await expect(page.locator('.error-explicado')).toHaveCount(0);
    await expect(page.locator('.simulador input:checked')).toHaveCount(0);
    await expect(page.locator('.simulador').getByRole('radio').first()).toBeFocused();
    await expect(page.getByText('PASO 1 · EN CURSO').first()).toBeVisible();
  });
}

test('step 2 marks right and wrong answers, and restarts before and after finishing', async ({ page }) => {
  await ubicar(page, 'SYN-2027-P003', /Área homogénea 011/);
  for (const m of ['frente', 'fondo', 'superficie']) await pregunta(page, m).getByRole('radio', { name: /^No:/ }).check();
  await comprobar(page);
  await expect(pregunta(page, 'frente').getByRole('radio', { name: /^No:/ })).toHaveAccessibleName(/ Correcta$/);
  for (const m of ['fondo', 'superficie']) {
    await expect(pregunta(page, m).getByRole('radio', { name: /^No:/ })).toHaveAccessibleName(/Incorrecta$/);
    await pregunta(page, m).getByRole('radio', { name: /^Sí:/ }).check();
    await expect(pregunta(page, m).getByRole('radio', { name: /^No:/ })).toHaveAccessibleName(/Incorrecta$/);
  }
  await sinViolacionesGraves(page);
  await comprobar(page);
  await expect(page.getByText('PASO 2 · LISTO').first()).toBeVisible();

  await reiniciar(page, 2).press('Enter');
  await expect(page.getByRole('radio', { name: /orrecta$/ })).toHaveCount(0);
  await expect(pregunta(page, 'frente').getByRole('radio').first()).toBeFocused();
  await expect(page.getByText('PASO 1 · LISTO').first()).toBeVisible();
  await expect(page.getByText('PASO 2 · EN CURSO').first()).toBeVisible();
});

test('restarting step 1 hides the answer in the sketch again and puts back the block of the case', async ({ page }) => {
  await ubicar(page, 'SYN-2027-P020', /dos bandas con valor distinto/);
  const croquis = page.locator('#croquis');
  await croquis.getByRole('radio', { name: '519' }).check();
  await expect(croquis.locator('[data-digitos-manzana]')).toHaveText('519');
  await reiniciar(page, 1).click();
  await expect(croquis).not.toHaveAttribute('data-ubicado');
  await expect(croquis.locator('[data-digitos-manzana]')).toHaveText('521');
  await expect(croquis.getByRole('radio')).toHaveCount(0);
  await expect(page.getByRole('img', { name: /^Croquis de la manzana/ })).not.toHaveAccessibleDescription(/área|banda|711|721/i);
  await expect(page.locator('.simulador').getByRole('radio').first()).toBeInViewport();
  await expect(page.locator('.simulador').getByRole('radio').first()).toBeFocused();
});

test('at 320 px the marks and the two buttons do not push the page sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/simulador/SYN-2027-P020/');
  await page.getByRole('radio', { name: /Banda 721/ }).check();
  await comprobar(page);
  await expect(reiniciar(page, 1)).toBeVisible();
  expect((await reiniciar(page, 1).boundingBox())?.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});
