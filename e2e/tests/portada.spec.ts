import { expect, test } from './csp.ts';

test('the home page leads to the simulator', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Aprende Valuación Catastral');
  // The only «Próximamente» is the commercial-value tab, a hook to the next tool; no step is promised.
  await expect(page.getByText('Próximamente')).toHaveCount(1);
  await expect(page.getByRole('navigation', { name: 'Herramientas' }).getByText('Próximamente')).toHaveCount(1);
  await page.getByRole('link', { name: 'Elegir un caso' }).click();
  await expect(page).toHaveURL(/\/simulador\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Elige un caso' })).toBeVisible();
});

test('the home page says which simulator steps exist, in words and not only by color', async ({ page }) => {
  await page.goto('/');
  const pasos = page.getByRole('list', { name: 'Pasos del simulador' }).getByRole('listitem');
  await expect(pasos).toHaveCount(5);
  await expect(pasos.nth(0)).toContainText('Paso 1 · Ubicar');
  for (const i of [0, 1, 2]) await expect(pasos.nth(i)).toContainText('Disponible');
  for (const i of [3, 4]) await expect(pasos.nth(i)).toContainText('En preparación');
  await expect(page.getByText(/Elige entre 33 predios ficticios/)).toBeVisible();
  await expect(page.locator('.nota-practica')).toContainText('Resultados de práctica: las tablas 2027');
  await expect(page.locator('.nota-practica')).toContainText('entran en vigor el 1 de enero de 2027.');
  await expect(page.locator('.nota-practica').getByRole('link')).toHaveAttribute('href', /dic022\.pdf$/);
});

test('the contact address is excluded from Cloudflare email obfuscation', async ({ page, request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain(
    '<!--email_off--><a href="mailto:contacto@catastroabierto.org">contacto@catastroabierto.org</a><!--/email_off-->',
  );
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'contacto@catastroabierto.org' })).toHaveAttribute(
    'href',
    'mailto:contacto@catastroabierto.org',
  );
});

/** Adds a <script src> to the page and tells whether the browser ran it or refused it. */
async function cargarScript(page: import('@playwright/test').Page, src: string): Promise<'cargado' | 'bloqueado'> {
  return page.evaluate(
    (url) =>
      new Promise<'cargado' | 'bloqueado'>((resolve) => {
        const s = document.createElement('script');
        s.src = url;
        s.onload = () => resolve('cargado');
        s.onerror = () => resolve('bloqueado');
        document.head.append(s);
      }),
    src,
  );
}

test('the CSP lets the Cloudflare Web Analytics beacon run, and nothing else from its host', async ({ page, problemas }) => {
  // A local stand-in for the beacon: the test checks the policy, not Cloudflare's network.
  await page.route('https://static.cloudflareinsights.com/**', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: 'void 0;' }),
  );
  await page.goto('/');
  // The path Cloudflare documents and the versioned path it actually injects.
  expect(await cargarScript(page, 'https://static.cloudflareinsights.com/beacon.min.js')).toBe('cargado');
  expect(await cargarScript(page, 'https://static.cloudflareinsights.com/beacon.min.js/vce701823e78c4301a35b7e0')).toBe(
    'cargado',
  );
  expect(await cargarScript(page, 'https://static.cloudflareinsights.com/otro.js')).toBe('bloqueado');
  // That refusal is the expected one; nothing else may have been reported.
  const rechazos = problemas.splice(0);
  expect(rechazos).toHaveLength(1);
  expect(rechazos[0]).toContain('otro.js');
});

test('the educational notice does not mention how visits are counted', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('footer.aviso-uso-educativo')).not.toContainText('Cloudflare');
});
