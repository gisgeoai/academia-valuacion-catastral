import { expect, test } from './csp.ts';

// Search engines: robots.txt announces the sitemap, every sitemap URL answers 200 and each page
// declares its canonical URL on the production domain.
const DOMINIO = 'https://catastroabierto.org';

test('robots.txt allows crawling and points to the sitemap', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('User-agent: *');
  expect(robots).toContain('Allow: /');
  expect(robots).toContain(`Sitemap: ${DOMINIO}/sitemap.xml`);
});

test('every page in the sitemap exists and the 404 page is not listed', async ({ request }) => {
  const respuesta = await request.get('/sitemap.xml');
  expect(respuesta.status()).toBe(200);
  const xml = await respuesta.text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(urls.length).toBeGreaterThan(4);
  expect(urls).toContain(`${DOMINIO}/`);
  expect(urls).toContain(`${DOMINIO}/simulador/SYN-2027-P001/`);
  expect(urls.some((u) => u.includes('404'))).toBe(false);
  for (const url of urls) {
    expect(url.startsWith(`${DOMINIO}/`)).toBe(true);
    const ruta = url.slice(DOMINIO.length);
    expect((await request.get(ruta)).status(), ruta).toBe(200);
  }
});

test('each page declares its canonical URL, without the query string', async ({ page }) => {
  for (const ruta of ['/', '/glosario/', '/privacidad/', '/simulador/', '/simulador/SYN-2027-P001/']) {
    await page.goto(ruta);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${DOMINIO}${ruta}`);
  }
  await page.goto('/simulador/?posicion=esquina');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${DOMINIO}/simulador/`);
});
