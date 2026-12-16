import { expect, test } from './csp.ts';

test('the home page and every case page lead to the glossary', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'glosario', exact: true }).click();
  await expect(page).toHaveURL(/\/glosario\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Palabras de la valuación catastral');
  await page.goto('/simulador/SYN-2027-P001/');
  await expect(page.locator('.normas-pie').getByRole('link', { name: 'glosario' })).toHaveAttribute('href', '/glosario/');
});

test('a term shows its plain definition and, on request, the official text with its link', async ({ page }) => {
  await page.goto('/glosario/#banda-de-valor');
  const termino = page.locator('.glosario-termino').filter({ has: page.locator('#banda-de-valor') });
  await expect(termino).toContainText('Un tramo de calle dentro de un área homogénea');
  const cita = termino.locator('details');
  await expect(cita.locator('blockquote')).toBeHidden();
  await cita.locator('summary').click();
  await expect(cita.locator('blockquote')).toContainText('Las bandas de valor son tramos de vialidad');
  await expect(cita.getByRole('link')).toHaveAttribute('href', /\/pdf\/cod\/vig\/codvig007\.pdf#page=213$/);
});

test('the official text opens with the keyboard', async ({ page }) => {
  await page.goto('/glosario/');
  await page.getByRole('button', { name: 'Condominios' }).focus();
  await page.keyboard.press('Enter');
  await page.locator('#indiviso ~ dd summary').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#indiviso ~ dd blockquote')).toContainText('Al porcentaje determinado para cada unidad condominal');
});

test('the glossary says it is a draft pending review', async ({ page }) => {
  await page.goto('/glosario/');
  await expect(page.locator('.aviso-borrador')).toContainText('pendientes de revisión por un valuador certificado');
});

test('the terms of each topic are listed in alphabetical order', async ({ page }) => {
  await page.goto('/glosario/');
  const orden = new Intl.Collator('es-MX', { sensitivity: 'base' });
  for (const seccion of await page.locator('main section').all()) {
    const terminos = (await seccion.locator('dt').allTextContents()).map((t) => t.trim());
    expect(terminos.length).toBeGreaterThan(0);
    expect(terminos).toEqual([...terminos].sort((a, b) => orden.compare(a, b)));
  }
});

test('no public page names an internal file of the repository', async ({ page }) => {
  for (const ruta of ['/', '/simulador/', '/simulador/SYN-2027-P001/', '/glosario/']) {
    await page.goto(ruta);
    const html = await page.content();
    expect(html, ruta).not.toMatch(/reglas-valuacion|\.md\b|github\.com\/[^"]*\/blob\//);
    expect(await page.locator('body').innerText(), ruta).not.toMatch(/reglas-valuacion|\.md\b/);
  }
});

test('the term «Criterio» says who to ask', async ({ page }) => {
  await page.goto('/glosario/#criterio');
  const termino = page.locator('.glosario-termino').filter({ has: page.locator('#criterio') });
  await expect(termino).toContainText('valuador certificado');
  await expect(termino).toContainText('IGECEM');
  await expect(termino.getByRole('link', { name: /CFEM, art\. 169/ })).toHaveAttribute('href', /codvig007\.pdf#page=205$/);
});

test('every topic is closed on arrival under its own heading, which opens and closes it', async ({ page }) => {
  await page.goto('/glosario/');
  const botones = page.getByRole('heading', { level: 2 }).getByRole('button');
  await expect(botones).toHaveCount(5);
  for (const boton of await botones.all()) await expect(boton).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#banda-de-valor')).toBeHidden();
  const tablas = page.getByRole('heading', { level: 2, name: 'Las tablas de valores' }).getByRole('button');
  await expect(page.locator('section.glosario-tema').nth(1).locator('.glosario-tema-nombres')).toContainText('Banda de valor');
  await tablas.click();
  await expect(tablas).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#banda-de-valor')).toBeVisible();
  await tablas.press('Enter');
  await expect(tablas).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#banda-de-valor')).toBeHidden();
});

test('a link to a term or to a topic opens only that topic', async ({ page }) => {
  await page.goto('/glosario/#indiviso');
  await expect(page.locator('#indiviso')).toBeInViewport();
  await expect(page.locator('.glosario-tema-boton[aria-expanded="true"]')).toHaveCount(1);
  await page.getByRole('navigation', { name: 'Temas del glosario' }).getByRole('link', { name: 'Las tablas de valores' }).click();
  await expect(page.locator('#area-homogenea')).toBeVisible();
  await expect(page.locator('.glosario-tema-boton[aria-expanded="true"]')).toHaveCount(2);
});

test('without JavaScript every topic is shown open', async ({ browser }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const page = await contexto.newPage();
  await page.goto('/glosario/');
  await expect(page.locator('#indiviso')).toBeVisible();
  await contexto.close();
});

test('the closed glossary fits in a short page (scroll budget)', async ({ page }) => {
  // With every topic open the page measured 8,475 px at 320 x 568 and 5,889 px at 1366 x 768.
  for (const [ancho, alto, tope] of [[320, 568, 2800], [375, 667, 2550], [1366, 768, 2050]] as const) {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto('/glosario/');
    const altura = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(altura, `${ancho} x ${alto}`).toBeLessThanOrEqual(tope);
    await expect(page.getByRole('combobox', { name: 'Buscar un término' }), 'search box on arrival').toBeInViewport({ ratio: 1 });
  }
});

test('the search box suggests terms from the first letter and opens the chosen one', async ({ page }) => {
  await page.goto('/glosario/');
  const campo = page.getByRole('combobox', { name: 'Buscar un término' });
  await expect(campo).toBeVisible();
  await campo.fill('i');
  const lista = page.getByRole('listbox', { name: 'Términos sugeridos' });
  await expect(lista).toBeVisible();
  await expect(campo).toHaveAttribute('aria-expanded', 'true');
  await expect(lista.getByRole('option').first()).toContainText('Indiviso');
  await expect(page.getByRole('status')).toContainText('sugerido');
  await lista.getByRole('option', { name: /Indiviso/ }).click();
  await expect(page).toHaveURL(/#indiviso$/);
  await expect(page.locator('#indiviso')).toBeInViewport();
  await expect(page.locator('#indiviso ~ dd > p').first()).toBeVisible();
});

test('the search works with the keyboard, without accents, and Escape closes then clears', async ({ page }) => {
  await page.goto('/glosario/');
  const campo = page.getByRole('combobox', { name: 'Buscar un término' });
  await campo.focus();
  await page.keyboard.type('area h');
  await page.keyboard.press('ArrowDown');
  await expect(campo).toHaveAttribute('aria-activedescendant', 'sugerencia-area-homogenea');
  await page.keyboard.press('Enter');
  await expect(page.locator('#area-homogenea')).toBeInViewport();
  await campo.focus();
  await campo.fill('zzz');
  await expect(page.getByRole('status')).toContainText('Ningún término');
  await expect(page.getByRole('listbox')).toBeHidden();
  await campo.fill('cat');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(campo).toHaveValue('');
});
