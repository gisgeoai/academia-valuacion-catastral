import { expect, test } from './csp.ts';
import { ubicar } from './ubicar.ts';

/** «Lee la clave por partes»: the six parts of the cadastral key and «Cambia de manzana». */

type Page = import('@playwright/test').Page;
const parte = (page: Page, id: string) => page.locator(`[data-parte="${id}"]`);
const cambiar = (page: Page) => page.getByRole('group', { name: 'Cambia de manzana' });

test('the first three parts are filled in, and the other three are blank, never digits', async ({ page }) => {
  await ubicar(page, 'SYN-2027-P020', /dos bandas con valor distinto/);
  await expect(page.getByRole('link', { name: /CFEM art\. 179, fr\. I/ })).toBeVisible();
  for (const [id, digitos] of [['municipio', '101'], ['zona', '08'], ['manzana', '521']] as const) {
    await expect(parte(page, id).locator('summary')).toContainText(digitos);
  }
  for (const id of ['predio', 'edificio', 'departamento']) {
    await expect(parte(page, id).locator('summary')).toContainText('sin llenar');
    await expect(parte(page, id)).not.toContainText(/\d/);
  }
});

test('every part opens with the keyboard, one at a time, and is marked in the drawing', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P020/');
  const digitos = (id: string) => page.locator(`[data-dibujo] [data-digitos="${id}"]`).last();
  await parte(page, 'municipio').locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Indica el municipio. 101 es Toluca.')).toBeVisible();
  await expect(digitos('municipio')).toHaveCSS('text-decoration-line', 'underline');

  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await expect(parte(page, 'zona')).toHaveAttribute('open', '');
  await expect(parte(page, 'municipio')).not.toHaveAttribute('open');
  await expect(digitos('zona')).toHaveCSS('text-decoration-line', 'underline');
  await expect(digitos('municipio')).toHaveCSS('text-decoration-line', 'none');

  const predio = page.locator('[data-dibujo] .croquis-predio');
  const grosor = () => predio.evaluate((p) => parseFloat(getComputedStyle(p).strokeWidth));
  const antes = await grosor();
  await parte(page, 'predio').locator('summary').press('Enter');
  expect(await grosor()).toBeGreaterThan(antes);
});

test('another block changes only its three digits, with the keyboard, and the case stays the same', async ({ page }) => {
  await ubicar(page, 'SYN-2027-P020', /dos bandas con valor distinto/);
  await expect(cambiar(page).getByRole('radio')).toHaveCount(5);
  const delCaso = cambiar(page).getByRole('radio', { name: '521 (la del caso)' });
  await expect(delCaso).toBeChecked();

  await delCaso.focus();
  await page.keyboard.press('ArrowDown');
  await expect(cambiar(page).getByRole('radio', { name: '519' })).toBeChecked();
  await expect(parte(page, 'manzana').locator('summary')).toContainText('519');
  await expect(parte(page, 'municipio').locator('summary')).toContainText('101');
  await expect(parte(page, 'zona').locator('summary')).toContainText('08');
  await expect(page.locator('[data-elegida]')).toHaveAttribute('data-manzana', '519');
  const anuncio = page.locator('[data-anuncio]');
  await expect(anuncio).toHaveAttribute('aria-live', 'polite');
  await expect(anuncio).toHaveText('Cambió la manzana. El municipio y la zona son los mismos.');
  await expect(page.locator('.ficha > dl')).toContainText('521');

  await delCaso.check();
  await expect(parte(page, 'manzana').locator('summary')).toContainText('521');
  await expect(page.locator('[data-elegida]')).toHaveCount(0);
});

test('the parts and the blocks are targets of 44 px', async ({ page }) => {
  await ubicar(page, 'SYN-2027-P020', /dos bandas con valor distinto/);
  for (const objetivo of await page.locator('.clave-partes summary, .clave-manzanas label').all()) {
    const caja = await objetivo.boundingBox();
    expect(Math.min(caja?.width ?? 0, caja?.height ?? 0)).toBeGreaterThanOrEqual(44);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the sketch stays in its first state and the key still opens', async ({ page }) => {
    await page.goto('/simulador/SYN-2027-P020/');
    await expect(page.getByRole('img', { name: /^Croquis de la manzana/ })).toBeVisible();
    await expect(page.getByText('Esquema, no mapa.')).toBeVisible();
    await expect(page.locator('#croquis .solo-despues:visible')).toHaveCount(0);
    await parte(page, 'manzana').locator('summary').click();
    await expect(page.getByText('Con la zona y la manzana se busca el valor en la tabla.')).toBeVisible();
  });
});
