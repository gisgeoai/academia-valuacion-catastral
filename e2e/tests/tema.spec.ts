import AxeBuilder from '@axe-core/playwright';

import { expect, test } from './csp.ts';

const fondo = (page: import('@playwright/test').Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const CLARO = 'rgb(248, 247, 244)';
const OSCURO = 'rgb(20, 23, 26)';

for (const ruta of ['/', '/simulador/', '/simulador/SYN-2027-P001/', '/glosario/']) {
  test(`${ruta}: the theme button switches to dark and back, and says what it will do`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(ruta);
    expect(await fondo(page)).toBe(CLARO);
    const aOscuro = page.getByRole('button', { name: 'Modo oscuro' });
    const caja = (await aOscuro.boundingBox())!;
    expect(Math.min(caja.width, caja.height)).toBeGreaterThanOrEqual(44);
    await aOscuro.focus();
    await page.keyboard.press('Enter');
    expect(await fondo(page)).toBe(OSCURO);
    // The same button keeps the focus and now offers the way back.
    const aClaro = page.getByRole('button', { name: 'Modo claro' });
    await expect(aClaro).toBeFocused();
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
    await aClaro.click();
    expect(await fondo(page)).toBe(CLARO);
  });
}

test('the chosen theme stays on the next page and after a reload, over the theme of the system', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  expect(await fondo(page)).toBe(OSCURO);
  await page.getByRole('button', { name: 'Modo claro' }).click();
  await page.goto('/glosario/');
  expect(await fondo(page)).toBe(CLARO);
  await page.reload();
  expect(await fondo(page)).toBe(CLARO);
  // Going back to the theme of the system forgets the choice.
  await page.getByRole('button', { name: 'Modo oscuro' }).click();
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test('every icon is decorative and sits beside a word', async ({ page }) => {
  for (const ruta of ['/', '/simulador/', '/simulador/SYN-2027-P001/', '/glosario/']) {
    await page.goto(ruta);
    await page.waitForLoadState('load');
    const malos = await page.locator('svg.icono').evaluateAll((els) =>
      els.filter((e) => e.getAttribute('aria-hidden') !== 'true' || !e.parentElement?.textContent?.trim()).map((e) => e.getAttribute('data-icono')),
    );
    expect(malos).toEqual([]);
    expect(await page.locator('svg.icono').count()).toBeGreaterThan(5);
  }
});
