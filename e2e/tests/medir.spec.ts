import AxeBuilder from '@axe-core/playwright';

import { expect, test } from './csp.ts';

/** Step 2 «medir»: the frontage, the depth and the surface against their references. */

type Page = import('@playwright/test').Page;
const pregunta = (page: Page, medida: 'frente' | 'fondo' | 'superficie') =>
  page.getByRole('group', { name: new RegExp(`${medida} baja el valor`) });
const comprobar = (page: Page) => page.getByRole('button', { name: 'Comprobar' }).click();

/** Finishes step 1 with the given option. */
async function abrirPaso2(page: Page, clave: string, opcion: RegExp): Promise<void> {
  await page.goto(`/simulador/${clave}/`);
  await page.getByRole('radio', { name: opcion }).check();
  await comprobar(page);
  await expect(page.getByRole('heading', { name: 'Medir el predio y compararlo' })).toBeVisible();
}

async function sinViolacionesGraves(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  const graves = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

test('each measure shows the parcel and its reference, both with their seal', async ({ page }) => {
  await abrirPaso2(page, 'SYN-2027-P003', /Área homogénea 011/);
  await expect(pregunta(page, 'frente')).toContainText('18.36 m');
  await expect(pregunta(page, 'frente')).toContainText('3.50 m');
  await expect(pregunta(page, 'fondo')).toContainText('42.30 m');
  await expect(pregunta(page, 'fondo')).toContainText('30.00 m');
  await expect(pregunta(page, 'superficie')).toContainText('776.63 m²');
  await expect(pregunta(page, 'superficie')).toContainText('540.00 m²');
  for (const fila of await page.locator('.comparacion-datos dd').all()) await expect(fila.getByRole('link')).toHaveCount(1);
  await expect(pregunta(page, 'fondo').getByRole('link', { name: /Decreto 386 · 2027 · pág\. 219, renglón 36/ })).toBeVisible();
});

test('checking with an answer missing asks for the three', async ({ page }) => {
  await abrirPaso2(page, 'SYN-2027-P003', /Área homogénea 011/);
  await pregunta(page, 'frente').getByRole('radio', { name: /^No:/ }).check();
  await comprobar(page);
  await expect(page.getByText('Contesta las tres preguntas antes de comprobar.')).toBeVisible();
});

test('wrong answers explain their rule next to the question, keep the choice and take the focus', async ({ page }) => {
  await abrirPaso2(page, 'SYN-2027-P003', /Área homogénea 011/);
  for (const m of ['frente', 'fondo', 'superficie'] as const) await pregunta(page, m).getByRole('radio', { name: /^No:/ }).check();
  await comprobar(page);
  await expect(page.getByText('PASO 2 · REVISAR').first()).toBeVisible();
  await expect(pregunta(page, 'frente').locator('.error-explicado')).toHaveCount(0);
  await expect(pregunta(page, 'fondo').locator('.error-explicado')).toContainText('mayor que el fondo base');
  await expect(pregunta(page, 'fondo').locator('.error-explicado')).toContainText('Manual IV.4.1.1 núm. 2');
  await expect(pregunta(page, 'superficie').locator('.error-explicado')).toContainText('Manual IV.4.1.1 núm. 4');
  await expect(pregunta(page, 'fondo').getByRole('radio', { name: /^No:/ })).toBeFocused();
  await expect(pregunta(page, 'fondo')).toHaveAttribute('aria-invalid', 'true');
  await sinViolacionesGraves(page);

  // Changing one answer clears only its error and leaves the focus where the student is.
  const si = pregunta(page, 'fondo').getByRole('radio', { name: /^Sí:/ });
  await si.check();
  await expect(pregunta(page, 'fondo').locator('.error-explicado')).toHaveCount(0);
  await expect(pregunta(page, 'superficie').locator('.error-explicado')).toHaveCount(1);
  await expect(si).toBeFocused();

  await pregunta(page, 'superficie').getByRole('radio', { name: /^Sí:/ }).check();
  await comprobar(page);
  const resultado = page.getByRole('status').filter({ hasText: 'El fondo baja el valor.' });
  await expect(resultado).toBeFocused();
  await expect(resultado).toContainText('El frente no baja el valor.');
  await expect(page.getByText('PASO 2 · LISTO').first()).toBeVisible();
  await expect(page.getByText('Este paso llega en la siguiente versión del simulador.')).toBeVisible();
  await sinViolacionesGraves(page);
});

test('a cabecero compares half of its depth', async ({ page }) => {
  await abrirPaso2(page, 'SYN-2027-P007', /Área homogénea 138/);
  await pregunta(page, 'frente').getByRole('radio', { name: /^No:/ }).check();
  await pregunta(page, 'fondo').getByRole('radio', { name: /^Sí:/ }).check();
  await pregunta(page, 'superficie').getByRole('radio', { name: /^Sí:/ }).check();
  await comprobar(page);
  await expect(pregunta(page, 'fondo').locator('.error-explicado')).toContainText('se compara la mitad del fondo');
  await pregunta(page, 'fondo').getByRole('radio', { name: /^No:/ }).check();
  await comprobar(page);
  await expect(page.getByRole('status').last()).toContainText('Se comparó la mitad: 20.00 m');
});

test('an interior parcel has no frontage and compares nothing', async ({ page }) => {
  await abrirPaso2(page, 'SYN-2027-P010', /Área homogénea 103/);
  await expect(pregunta(page, 'frente')).toContainText('Sin frente a la calle');
  for (const m of ['frente', 'fondo', 'superficie'] as const) await pregunta(page, m).getByRole('radio', { name: /^No se compara/ }).check();
  await comprobar(page);
  await expect(page.getByRole('status').last()).toContainText('El fondo no se compara.');
});

test('a parcel in a band says that its lot base is a criterio and who confirms it', async ({ page }) => {
  await abrirPaso2(page, 'SYN-2027-P016', /^Banda/);
  await expect(page.getByText('criterio: lo confirma un valuador certificado o el IGECEM')).toBeVisible();
});

test('step 2 works with the keyboard alone', async ({ page }) => {
  await abrirPaso2(page, 'SYN-2027-P001', /Área homogénea 111/);
  for (const m of ['frente', 'fondo', 'superficie'] as const) {
    await pregunta(page, m).getByRole('radio').first().focus();
    await page.keyboard.press('Space');
  }
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Comprobar' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').last()).toContainText('La superficie no baja el valor.');
});

for (const ancho of [320, 375]) {
  test.describe(`phone ${ancho} px wide`, () => {
    test.use({ viewport: { width: ancho, height: 740 } });

    test('step 2 does not push the page sideways', async ({ page }) => {
      await abrirPaso2(page, 'SYN-2027-P032', /Área homogénea 064/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    });
  });
}
