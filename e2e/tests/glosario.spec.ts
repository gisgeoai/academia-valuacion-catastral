import AxeBuilder from '@axe-core/playwright';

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
  await expect(page.locator('.aviso-borrador:visible')).toHaveCount(1);
  await expect(page.locator('.aviso-borrador:visible')).toContainText('pendientes de revisión por un valuador certificado');
});

test('the terms of each topic are listed in alphabetical order', async ({ page }) => {
  await page.goto('/glosario/');
  const orden = new Intl.Collator('es-MX', { sensitivity: 'base' });
  for (const seccion of await page.locator('.glosario-temas section.glosario-tema').all()) {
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

test('the topics are listed A to Z under «Temas», closed, each with its count and summary', async ({ page }) => {
  await page.goto('/glosario/');
  await expect(page.getByRole('heading', { level: 2, name: 'Temas' })).toBeVisible();
  const botones = page.locator('.glosario-temas').getByRole('heading', { level: 3 }).getByRole('button');
  await expect(botones).toHaveCount(5);
  await expect(page.locator('.glosario-temas .glosario-tema-titulo')).toHaveText([
    /^Condominios · 3/, /^Palabras de este sitio · 2/, /^Tablas de valores · 5/, /^Terreno e inmueble · 8/, /^Valor catastral · 4/,
  ]);
  for (const boton of await botones.all()) await expect(boton).toHaveAttribute('aria-expanded', 'false');
  await expect(botones.nth(2)).toContainText('El valor del m² que se publica');
});

test('the heading of a topic opens and closes it, with the mouse or the keyboard', async ({ page }) => {
  await page.goto('/glosario/');
  const tablas = page.getByRole('heading', { level: 3, name: /Tablas de valores/ }).getByRole('button');
  await expect(page.locator('#banda-de-valor')).toBeHidden();
  await tablas.click();
  await expect(tablas).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#banda-de-valor')).toBeVisible();
  await tablas.press('Enter');
  await expect(tablas).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#banda-de-valor')).toBeHidden();
});

test('only one topic is open at a time, and its heading stays at the top while its terms scroll', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/glosario/');
  await expect(page.getByRole('button', { name: /Abrir todo/ })).toHaveCount(0);
  const terreno = page.getByRole('heading', { level: 3, name: /Terreno e inmueble/ }).getByRole('button');
  const tablas = page.getByRole('heading', { level: 3, name: /Tablas de valores/ }).getByRole('button');
  await tablas.click();
  await terreno.click();
  await expect(terreno).toHaveAttribute('aria-expanded', 'true');
  await expect(tablas).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.glosario-tema-boton[aria-expanded="true"]')).toHaveCount(1);
  await page.locator('#zona-catastral').scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 300);
  const arriba = await terreno.evaluate((e) => Math.round(e.getBoundingClientRect().top));
  expect(arriba).toBeGreaterThanOrEqual(0);
  expect(arriba).toBeLessThanOrEqual(2);
  await expect(terreno).toBeInViewport({ ratio: 1 });
});

test('a letter of the A-Z index lists its terms and each one opens its topic', async ({ page }) => {
  await page.goto('/glosario/');
  const indice = page.getByRole('navigation', { name: 'Índice alfabético' });
  await expect(indice.getByRole('button')).toHaveCount(11);
  const c = indice.getByRole('button', { name: /^C/ });
  await c.click();
  await expect(c).toHaveAttribute('aria-expanded', 'true');
  await expect(indice.locator('.indice-az-conteo')).toHaveText('3 términos empiezan con C.');
  await expect(indice.locator('.indice-az-lista a')).toHaveText(['Catastro', 'Clave catastral', 'Criterio']);
  await indice.getByRole('link', { name: 'Criterio' }).click();
  await expect(page.locator('#criterio')).toBeInViewport();
  await expect(c).toHaveAttribute('aria-expanded', 'false');
});

test('a link to a term or to a topic opens only that topic, and the term is marked', async ({ page }) => {
  await page.goto('/glosario/#indiviso');
  await expect(page.locator('#indiviso')).toBeInViewport();
  await expect(page.locator('.glosario-tema-boton[aria-expanded="true"]')).toHaveCount(1);
  const fondo = await page.locator('.glosario-termino:has(#indiviso)').evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(fondo).not.toBe('rgba(0, 0, 0, 0)');
  await page.goto('/glosario/#tema-3');
  await expect(page.locator('#area-homogenea')).toBeVisible();
  await expect(page.locator('.glosario-tema-boton[aria-expanded="true"]')).toHaveCount(1);
});

test('without JavaScript every topic is shown open', async ({ browser }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const page = await contexto.newPage();
  await page.goto('/glosario/');
  await expect(page.locator('#indiviso')).toBeVisible();
  await contexto.close();
});

test('on arrival the search box, the A-Z index and the five closed topics are in view (scroll budget)', async ({ page }) => {
  // With every topic open the page measured 8,475 px at 320 x 568 and 5,889 px at 1366 x 768.
  for (const [ancho, alto, tope] of [[375, 667, 1500], [800, 1100, 1300], [1366, 768, 1300]] as const) {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto('/glosario/');
    const altura = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(altura, `${ancho} x ${alto}`).toBeLessThanOrEqual(tope);
    await expect(page.getByRole('combobox', { name: 'Busca un término' }), 'search box').toBeInViewport({ ratio: 1 });
    await expect(page.locator('.letra-az').last(), 'A-Z index').toBeInViewport({ ratio: 1 });
    if (alto >= 667) await expect(page.locator('.glosario-temas .glosario-tema-boton').last(), 'last topic').toBeInViewport({ ratio: 1 });
  }
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/glosario/');
  await expect(page.getByRole('combobox', { name: 'Busca un término' })).toBeInViewport({ ratio: 1 });
});

test('the search box suggests terms from the first letter and opens the chosen one', async ({ page }) => {
  await page.goto('/glosario/');
  const campo = page.getByRole('combobox', { name: 'Busca un término' });
  await expect(campo).toBeVisible();
  await campo.fill('i');
  const lista = page.getByRole('listbox', { name: 'Términos sugeridos' });
  await expect(lista).toBeVisible();
  await expect(campo).toHaveAttribute('aria-expanded', 'true');
  await expect(lista.getByRole('option').first()).toContainText('Indiviso');
  await expect(page.locator('.glosario-buscador-estado')).toHaveText(/^\d+ términos? coincid/);
  await lista.getByRole('option', { name: /Indiviso/ }).click();
  await expect(page).toHaveURL(/#indiviso$/);
  await expect(page.locator('#indiviso')).toBeInViewport();
  await expect(page.locator('#indiviso ~ dd > p').first()).toBeVisible();
});

test('the search works with the keyboard, without accents, and Escape closes then clears', async ({ page }) => {
  await page.goto('/glosario/');
  const campo = page.getByRole('combobox', { name: 'Busca un término' });
  await campo.focus();
  await page.keyboard.type('area h');
  await page.keyboard.press('ArrowDown');
  await expect(campo).toHaveAttribute('aria-activedescendant', 'sugerencia-area-homogenea');
  await page.keyboard.press('Enter');
  await expect(page.locator('#area-homogenea')).toBeInViewport();
  await campo.focus();
  await campo.fill('zzz');
  await expect(page.locator('.glosario-buscador-estado')).toHaveText('Ningún término coincide.');
  await expect(page.getByRole('listbox')).toBeHidden();
  await campo.fill('cat');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(campo).toHaveValue('');
});

test('the suggestions show the topic under each term and mark the letters that match; text typed stays text', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/glosario/');
  const campo = page.getByRole('combobox', { name: 'Busca un término' });
  await expect(campo).toHaveAttribute('placeholder', 'Por ejemplo, indiviso');
  await expect(campo).toHaveAttribute('maxlength', '40');
  await campo.fill('a');
  await expect(page.getByRole('option')).toHaveCount(5);
  await expect(page.locator('.glosario-buscador-estado')).toHaveText(/términos coinciden; se muestran 5\./);
  const primera = page.getByRole('option').first();
  await expect(primera.locator('mark')).toHaveText('A');
  await expect(primera.locator('.glosario-sugerencia-tema')).toHaveText('Terreno e inmueble');
  await campo.fill('<img src=x onerror=alert(1)>');
  await expect(page.locator('.glosario-buscador img')).toHaveCount(0);
  await expect(page.locator('.glosario-buscador-estado')).toHaveText('Ningún término coincide.');
});

test('the special section lists the 119 typologies, closed; a search shows a typology with its icon and opens it', async ({ page }) => {
  await page.goto('/glosario/');
  await expect(page.getByRole('heading', { level: 2, name: 'Sección especial' })).toBeVisible();
  const boton = page.getByRole('button', { name: /Tipologías de construcción · 119/ });
  await expect(boton).toHaveAttribute('aria-expanded', 'false');
  const campo = page.getByRole('combobox', { name: 'Busca un término' });
  await campo.fill('hd2');
  const opcion = page.getByRole('listbox', { name: 'Términos sugeridos' }).getByRole('option').first();
  await expect(opcion).toContainText('HD2 · Habitacional regular media');
  await expect(opcion.locator('svg[data-icono="tipo-habitacional"]')).toHaveCount(1);
  await opcion.click();
  await expect(page).toHaveURL(/#tipologia-hd2$/);
  await expect(boton).toHaveAttribute('aria-expanded', 'true');
  const entrada = page.locator('#tipologia-hd2 ~ dd');
  await expect(entrada).toContainText('Muro de carga confinados con cadenas y castillos de concreto armado.');
  await entrada.getByText(/Texto oficial · Reglamento, art. 48, pág. 51/).click();
  await expect(entrada.getByRole('link', { name: /Reglamento del Título Quinto/ })).toHaveAttribute('href', /rglvig117\.pdf#page=51$/);
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
});
