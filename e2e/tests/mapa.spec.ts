import { readFileSync } from 'node:fs';

import { expect, test } from './csp.ts';

const MAPA = JSON.parse(readFileSync(new URL('../../data/map/2027/state_map.json', import.meta.url), 'utf8')) as {
  municipalities: {
    cadastral_code: string;
    name: string;
    published: {
      homogeneous_areas: number;
      lowest: { value_per_m2: string; source: { page: number; line: number } };
      highest: { value_per_m2: string; source: { page: number; line: number } };
    };
  }[];
};
const cuautitlan = MAPA.municipalities.find((m) => m.cadastral_code === '001')!;
const miles = (v: string) => v.replace(/\B(?=(\d{3})+(?!\d))(?=.*\.)/g, ',');

test('the home page map draws the 125 municipalities and lists them for the keyboard', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('img', { name: /Mapa de los 125 municipios/ })).toBeVisible();
  await expect(page.locator('[data-municipio]')).toHaveCount(125);
  await expect(page.getByLabel('Municipio', { exact: true }).locator('option')).toHaveCount(126);
  await expect(page.getByText('Son 125 municipios: elige el tuyo en el mapa o en la lista.')).toBeVisible();
});

test('choosing a municipality in the list shows what the tables publish, with the source of each figure', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Municipio', { exact: true }).selectOption({ label: cuautitlan.name });
  const ficha = page.getByRole('region', { name: cuautitlan.name });
  await expect(ficha).toBeVisible();
  await expect(ficha).toContainText(String(cuautitlan.published.homogeneous_areas));
  await expect(ficha).toContainText(miles(cuautitlan.published.lowest.value_per_m2));
  await expect(ficha).toContainText(`Decreto 386 · 2027 · pág. ${cuautitlan.published.lowest.source.page}`);
  await expect(page.locator('[data-municipio="001"]')).toHaveClass(/mapa-elegido/);
  await expect(page.getByText('Son 125 municipios: elige el tuyo en el mapa o en la lista.')).toBeHidden();
  await expect(page.locator('[data-ficha]:visible')).toHaveCount(1);
});

test('clicking a municipality on the map chooses it in the list too', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-municipio="001"]').click({ force: true });
  await expect(page.getByLabel('Municipio', { exact: true })).toHaveValue('001');
  await expect(page.getByRole('region', { name: cuautitlan.name })).toBeVisible();
});

test('the map credits INEGI and names the state, in one line on a computer; the notice says what was changed and that the outlines are not official', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');
  const creditos = page.locator('.mapa-creditos');
  await expect(creditos).toHaveText('Fuente: INEGI (abre en otra pestaña), Marco Geoestadístico 2024; contornos simplificados, no oficiales.');
  await expect(creditos.getByRole('link', { name: /^INEGI/ })).toHaveAttribute('href', 'https://www.inegi.org.mx/temas/mg/');
  expect((await creditos.boundingBox())!.height).toBeLessThan(24);
  // On the narrowest phone the state does not fit in one line: two at most.
  await page.setViewportSize({ width: 320, height: 568 });
  expect((await creditos.boundingBox())!.height).toBeLessThan(44);
  // The long home notice is gone (session 16): one short line in the footer, nothing else.
  await expect(page.getByRole('region', { name: 'Aviso de uso educativo' })).toHaveCount(0);
  await expect(page.locator('footer.aviso-uso-educativo')).toHaveText(/^Uso educativo: predios ficticios; no son avalúos ni valores catastrales oficiales\. Privacidad$/);
});

/** Scroll budget (DESIGN.md section 6). */
for (const [width, height] of [[320, 568], [375, 667], [390, 844], [800, 1100], [844, 390], [1366, 650], [1440, 900]] as const) {
  test(`at ${width}x${height} the list, the whole map and the panel are visible without scrolling by hand`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const lista = page.getByLabel('Municipio', { exact: true });
    const mapa = page.getByRole('img', { name: /Mapa de los 125 municipios/ });
    await expect(lista).toBeInViewport({ ratio: 1 });
    // A landscape phone is too short for the title and the whole map; one choice brings it all.
    if (height >= 500) await expect(mapa).toBeInViewport({ ratio: 0.99 });
    for (const elegir of [
      () => lista.selectOption('001'),
      () => page.locator('[data-municipio="001"]').click({ force: true }),
    ]) {
      await page.goto('/');
      await elegir();
      await expect(page.getByRole('region', { name: cuautitlan.name })).toBeInViewport({ ratio: 0.99 });
      await expect(mapa).toBeInViewport({ ratio: 0.99 });
      await expect(lista).toBeInViewport({ ratio: 0.99 });
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test('on a phone, clicking the map brings the municipality panel into view and focuses it', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto('/');
  const mapa = page.getByRole('img', { name: /Mapa de los 125 municipios/ });
  await mapa.scrollIntoViewIfNeeded();
  const ficha = page.getByRole('region', { name: cuautitlan.name });
  await page.locator('[data-municipio="001"]').click({ force: true });
  await expect(ficha).toBeInViewport();
  await expect(ficha).toBeFocused();
});

test('choosing in the list keeps the focus in the list', async ({ page }) => {
  await page.goto('/');
  const lista = page.getByLabel('Municipio', { exact: true });
  await lista.focus();
  await lista.selectOption('001');
  await expect(lista).toBeFocused();
});

test('with reduced motion the panel still comes into view, without animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto('/');
  await page.getByRole('img', { name: /Mapa de los 125 municipios/ }).scrollIntoViewIfNeeded();
  await page.locator('[data-municipio="001"]').click({ force: true });
  await expect(page.getByRole('region', { name: cuautitlan.name })).toBeInViewport();
});

test('the map names the state on the drawing, readable and without taking the clicks', async ({ page }) => {
  for (const [width, height] of [[320, 568], [375, 667], [800, 1100], [1366, 768]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const figura = page.getByRole('figure', { name: 'Estado de México' });
    await expect(figura).toBeVisible();
    await expect(figura.getByRole('img', { name: /Mapa de los 125 municipios del Estado de México/ })).toBeVisible();
    const estado = figura.locator('figcaption');
    await expect(estado).toBeInViewport();
    const caja = (await estado.boundingBox())!;
    const dibujo = (await figura.boundingBox())!;
    // Inside the figure, at its bottom right corner.
    expect(caja.x + caja.width).toBeLessThanOrEqual(dibujo.x + dibujo.width + 1);
    expect(caja.y + caja.height).toBeLessThanOrEqual(dibujo.y + dibujo.height + 1);
    expect(caja.y).toBeGreaterThan(dibujo.y + dibujo.height / 2);
    const estilo = await estado.evaluate((e) => ({ size: parseFloat(getComputedStyle(e).fontSize), eventos: getComputedStyle(e).pointerEvents }));
    expect(estilo.size).toBeGreaterThanOrEqual(13);
    expect(estilo.eventos).toBe('none');
  }
});

test('the list, the map and the panel of the chosen municipality are in one card, in that order', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');
  const tarjeta = page.getByRole('region', { name: 'El suelo de tu municipio' });
  const borde = await tarjeta.evaluate((e) => getComputedStyle(e).borderTopWidth);
  expect(borde).toBe('1px');
  await tarjeta.getByLabel('Municipio', { exact: true }).selectOption('001');
  const lista = (await tarjeta.getByLabel('Municipio', { exact: true }).boundingBox())!;
  const mapa = (await tarjeta.getByRole('img', { name: /Mapa de los 125 municipios/ }).boundingBox())!;
  const ficha = (await tarjeta.getByRole('region', { name: cuautitlan.name }).boundingBox())!;
  // Computer: the list above the map, the panel beside them, from the height of the list.
  expect(mapa.y).toBeGreaterThanOrEqual(lista.y + lista.height);
  expect(ficha.x).toBeGreaterThanOrEqual(mapa.x + mapa.width);
  expect(Math.abs(ficha.y - lista.y)).toBeLessThan(24);
  // Phone: the same card, one column: list, map, panel.
  await page.setViewportSize({ width: 375, height: 667 });
  const movil = { mapa: (await tarjeta.getByRole('img', { name: /Mapa/ }).boundingBox())!, ficha: (await tarjeta.getByRole('region', { name: cuautitlan.name }).boundingBox())! };
  expect(movil.ficha.y).toBeGreaterThanOrEqual(movil.mapa.y + movil.mapa.height);
});

test('on a computer the entry of the map reads in two lines, and the simulator block is seen on arrival', async ({ page }) => {
  for (const [width, height] of [[1366, 650], [1366, 768], [1440, 900]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const entrada = page.locator('.mapa-entrada');
    const renglones = await entrada.evaluate((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)));
    expect(renglones).toBe(2);
    expect((await entrada.boundingBox())!.width).toBeGreaterThan(600);
    await expect(page.getByRole('heading', { name: 'Practica con un predio' })).toBeInViewport();
    await expect(page.getByRole('link', { name: 'Elegir un caso' })).toBeInViewport({ ratio: 1 });
  }
});

test('each source chip of the panel opens the official decree at its page, in a new tab', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Municipio', { exact: true }).selectOption('001');
  const ficha = page.getByRole('region', { name: cuautitlan.name });
  const chips = ficha.locator('a.chip-fuente');
  await expect(chips).toHaveCount(2);
  for (const [i, dato] of [cuautitlan.published.lowest, cuautitlan.published.highest].entries()) {
    const { page: pagina, line } = dato.source;
    const chip = chips.nth(i);
    await expect(chip).toHaveAccessibleName(`Decreto 386 · 2027 · pág. ${pagina}, renglón ${line} (PDF oficial, abre en otra pestaña)`);
    await expect(chip).toHaveAttribute('href', new RegExp(`/dic022\\.pdf#page=${pagina}$`));
    await expect(chip).toHaveAttribute('target', '_blank');
    await expect(chip).toHaveAttribute('rel', 'noopener noreferrer');
  }
});
