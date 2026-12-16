import { expect, test } from './csp.ts';

test('the home page and every page with the common footer link to the privacy page', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Privacidad', exact: true })).toHaveAttribute('href', '/privacidad/');
  for (const ruta of ['/simulador/', '/simulador/SYN-2027-P001/', '/glosario/']) {
    await page.goto(ruta);
    await expect(page.locator('footer').getByRole('link', { name: 'Privacidad', exact: true })).toHaveAttribute('href', '/privacidad/');
  }
  await page.locator('footer').getByRole('link', { name: 'Privacidad', exact: true }).click();
  await expect(page).toHaveURL(/\/privacidad\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lo que el sitio sabe de ti');
});

test('the privacy page says what is measured, what the browser keeps and how to ask', async ({ page }) => {
  await page.goto('/privacidad/');
  for (const titulo of ['No te pedimos datos', 'Cómo contamos las visitas', 'Lo que se guarda en tu navegador', 'Si esto cambia', 'Dudas']) {
    await expect(page.getByRole('heading', { level: 2, name: titulo })).toBeVisible();
  }
  await expect(page.getByRole('link', { name: 'Cloudflare Web Analytics' })).toHaveAttribute('href', 'https://www.cloudflare.com/web-analytics/');
  await expect(page.getByRole('link', { name: /Ley Federal de Protección de Datos Personales/ })).toHaveAttribute('href', /LFPDPPP\.pdf$/);
  await expect(page.getByRole('link', { name: 'contacto@catastroabierto.org' })).toHaveAttribute('href', 'mailto:contacto@catastroabierto.org');
  // A statement, not the formal notice of the LFPDPPP: the site collects no personal data (priscila-privacidad).
  await expect(page.getByRole('heading', { name: /aviso de privacidad/i })).toHaveCount(0);
});

test('the privacy page tells the truth about the browser: only the theme is kept', async ({ page }) => {
  await page.goto('/privacidad/');
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
  await page.goto('/');
  await page.getByRole('button', { name: /oscuro|claro/i }).first().click();
  await page.goto('/privacidad/');
  const claves = await page.evaluate(() => Object.keys(localStorage));
  expect(claves.every((k) => k === 'tema')).toBe(true);
});

test('the privacy page link is reachable with the keyboard from the footer', async ({ page }) => {
  await page.goto('/glosario/');
  const enlace = page.locator('footer').getByRole('link', { name: 'Privacidad', exact: true });
  await enlace.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/privacidad\/$/);
});

test('the privacy link has a 44 px target and the footer keeps its gutter on every page', async ({ page }) => {
  for (const ruta of ['/', '/glosario/', '/privacidad/', '/simulador/SYN-2027-P001/']) {
    await page.goto(ruta);
    const caja = await page.locator('a[href="/privacidad/"]').boundingBox();
    expect(caja?.height ?? 0).toBeGreaterThanOrEqual(44);
    if (ruta !== '/') {
      expect(await page.locator('footer.aviso-uso-educativo').evaluate((e) => getComputedStyle(e).paddingLeft)).not.toBe('0px');
    }
  }
});
