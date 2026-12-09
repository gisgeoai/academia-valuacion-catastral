import { expect, test } from './csp.ts';

// The fixture must not fail a test because a page moved on while a request was still being served.
test('navigating away at once, with requests in flight, does not fail the test', async ({ page }) => {
  for (const ruta of ['/', '/simulador/SYN-2027-P033/?posicion=esquinero', '/glosario/', '/simulador/']) {
    await page.goto(ruta, { waitUntil: 'commit' });
  }
  await expect(page).toHaveURL(/\/simulador\/$/);
});

test('ending a test right after a navigation starts does not fail it', async ({ page }) => {
  await page.goto('/', { waitUntil: 'commit' });
});

test('the fixture still serves the site CSP on every page', async ({ page }) => {
  const respuesta = await page.goto('/');
  expect(respuesta?.headers()['content-security-policy']).toContain("script-src 'self'");
});
