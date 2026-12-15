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
  await expect(cita.getByRole('link')).toHaveAttribute('href', /\/pdf\/cod\/vig\/codvig007\.pdf$/);
});

test('the official text opens with the keyboard', async ({ page }) => {
  await page.goto('/glosario/');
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
    const terminos = await seccion.locator('dt').allInnerTexts();
    expect(terminos.length).toBeGreaterThan(0);
    expect(terminos).toEqual([...terminos].sort((a, b) => orden.compare(a, b)));
  }
});

test('no public page names an internal file of the repository', async ({ page }) => {
  for (const ruta of ['/', '/simulador/', '/simulador/SYN-2027-P001/', '/glosario/']) {
    await page.goto(ruta);
    // The case travels to the simulator as engine data in data-caso, where a criterio keeps its internal
    // reference for traceability (commit 0092533); the page shows who confirms it, never the reference.
    const html = (await page.content()).replace(/ data-caso="[^"]*"/g, '');
    expect(html, ruta).not.toMatch(/reglas-valuacion|\.md\b|github\.com\/[^"]*\/blob\//);
    expect(await page.locator('body').innerText(), ruta).not.toMatch(/reglas-valuacion|\.md\b/);
  }
});

test('the term «Criterio» says who to ask', async ({ page }) => {
  await page.goto('/glosario/#criterio');
  const termino = page.locator('.glosario-termino').filter({ has: page.locator('#criterio') });
  await expect(termino).toContainText('valuador certificado');
  await expect(termino).toContainText('IGECEM');
  await expect(termino.getByRole('link', { name: /CFEM, art\. 169/ })).toHaveAttribute('href', /codvig007\.pdf$/);
});
