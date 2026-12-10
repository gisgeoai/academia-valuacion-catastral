import { expect, test } from './csp.ts';

const casos = (page: import('@playwright/test').Page) => page.getByRole('link', { name: / SYN-2027-P\d{3}$/ });

test('the case list can be filtered by the position of the parcel in its block', async ({ page }) => {
  await page.goto('/simulador/');
  const filtro = page.getByRole('group', { name: 'Posición del predio en la manzana' });
  await expect(filtro.getByRole('radio', { name: 'Todas (33)' })).toBeChecked();
  await expect(casos(page)).toHaveCount(33);

  await filtro.getByRole('radio', { name: 'Esquinero (3)' }).check();
  await expect(casos(page).filter({ visible: true })).toHaveCount(3);
  for (const clave of ['SYN-2027-P006', 'SYN-2027-P030', 'SYN-2027-P033']) {
    await expect(page.getByRole('link', { name: new RegExp(` ${clave}$`) })).toBeVisible();
  }

  await filtro.getByRole('radio', { name: 'Interior (1)' }).check();
  await expect(casos(page).filter({ visible: true })).toHaveCount(1);
  await expect(page.getByRole('link', { name: / SYN-2027-P010$/ })).toBeVisible();

  await filtro.getByRole('radio', { name: 'Todas (33)' }).check();
  await expect(casos(page).filter({ visible: true })).toHaveCount(33);
});

test('each case says its position, and the filter works with the keyboard alone', async ({ page }) => {
  await page.goto('/simulador/');
  await expect(page.getByRole('listitem').filter({ hasText: 'SYN-2027-P007' })).toContainText('Cabecero');
  await expect(page.locator('.resumen')).toContainText('Predios ficticios: ubica');
  await page.getByRole('radio', { name: 'Todas (33)' }).focus();
  await page.keyboard.press('ArrowRight'); // the next option of the radio group: Intermedio
  await expect(page.getByRole('radio', { name: 'Intermedio (26)' })).toBeChecked();
  await expect(casos(page).filter({ visible: true })).toHaveCount(26);
});

test('no page glues a word to the fiscal year (a line break before an expression is dropped by Astro)', async ({ page }) => {
  for (const ruta of ['/', '/simulador/', '/simulador/SYN-2027-P001/', '/glosario/']) {
    await page.goto(ruta);
    expect(await page.locator('body').innerText(), ruta).not.toMatch(/[a-záéíóúñ]{2,}20\d\d\b/);
  }
});

/** Scroll budget (DESIGN.md section 6). */
for (const [width, height] of [[375, 667], [390, 844], [800, 1100], [1366, 650]] as const) {
  test(`at ${width}x${height} the whole filter and the first case show on arrival, and the result of a filter too`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/simulador/');
    const filtro = page.getByRole('group', { name: 'Posición del predio en la manzana' });
    await expect(filtro).toBeInViewport({ ratio: 0.99 });
    await expect(page.getByRole('link', { name: / SYN-2027-P001$/ })).toBeInViewport({ ratio: 0.99 });
    await filtro.getByRole('radio', { name: 'Interior (1)' }).check();
    await expect(page.getByRole('link', { name: / SYN-2027-P010$/ })).toBeInViewport({ ratio: 0.99 });
    for (const caja of await filtro.locator('label').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) {
      expect(caja).toBeGreaterThanOrEqual(44);
    }
  });
}
