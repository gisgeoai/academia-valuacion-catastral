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
    // On arrival the whole map is seen from 768 px wide. A portrait phone gives the map the whole width
    // instead, so it may continue below the fold; a landscape phone is too short. One choice brings it all.
    if (width >= 768 && height >= 500) await expect(mapa).toBeInViewport({ ratio: 0.99 });
    else await expect(mapa).toBeInViewport();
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

test('on a portrait phone the map takes the whole width of the card, unless that would push the panel out of view', async ({ page }) => {
  for (const [width, height, minimo] of [[320, 568, 240], [360, 640, 310], [375, 667, 342], [390, 844, 357]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const dibujo = (await page.locator('.mapa-svg').boundingBox())!;
    const figura = (await page.locator('.mapa-figura').boundingBox())!;
    expect(dibujo.width, `${width}x${height}`).toBeGreaterThanOrEqual(minimo);
    if (width >= 375) expect(figura.width - dibujo.width, `${width}x${height}`).toBeLessThanOrEqual(1);
  }
});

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
    // Written inside the state, where it has the most room (DESIGN.md section 8).
    const estado = figura.locator('.mapa-estado-nombre text:visible');
    await expect(estado).toBeInViewport({ ratio: 1 });
    const caja = (await estado.boundingBox())!;
    const dibujo = (await figura.locator('svg').boundingBox())!;
    expect(caja.x).toBeGreaterThanOrEqual(dibujo.x);
    expect(caja.x + caja.width).toBeLessThanOrEqual(dibujo.x + dibujo.width);
    const estilo = await estado.evaluate((e) => ({ alto: e.getBoundingClientRect().height, eventos: getComputedStyle(e).pointerEvents }));
    expect(estilo.alto).toBeGreaterThanOrEqual(12);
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
  // Computer (session 16): the map on the left from under the entry; beside it, the list and under it the panel.
  expect(lista.x).toBeGreaterThanOrEqual(mapa.x + mapa.width);
  expect(Math.abs(mapa.y - lista.y)).toBeLessThan(2);
  expect(ficha.x).toBeGreaterThanOrEqual(mapa.x + mapa.width);
  expect(ficha.y).toBeGreaterThanOrEqual(lista.y + lista.height);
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

/** The neighbouring states and the state's name (session 16). */
for (const [width, height, largo] of [[320, 568, false], [375, 667, false], [800, 1100, false], [1366, 768, true]] as const) {
  test(`at ${width}x${height} the eight neighbours are named ${largo ? 'in full' : 'by abbreviation'}, at 12 px, inside the map`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const svg = page.locator('.mapa-svg');
    await expect(svg).toHaveAttribute('data-escala', '');
    const caja = (await svg.boundingBox())!;
    const nombres = await page.locator('.mapa-vecinos-nombres text').evaluateAll((textos) =>
      textos.map((t) => {
        const r = t.getBoundingClientRect();
        const visible = [...t.querySelectorAll('tspan')].find((s) => getComputedStyle(s).display !== 'none')!;
        return { texto: visible.textContent, x: r.left, derecha: r.right, y: r.top, abajo: r.bottom, alto: r.height };
      }),
    );
    expect(nombres.map((n) => n.texto)).toEqual(
      largo
        ? ['CDMX', 'Guerrero', 'Hidalgo', 'Michoacán', 'Morelos', 'Puebla', 'Querétaro', 'Tlaxcala']
        : ['CDMX', 'Gro.', 'Hgo.', 'Mich.', 'Mor.', 'Pue.', 'Qro.', 'Tlax.'],
    );
    for (const n of nombres) {
      expect(n.alto, n.texto!).toBeGreaterThanOrEqual(11);
      expect(n.x, n.texto!).toBeGreaterThanOrEqual(caja.x - 0.5);
      expect(n.derecha, n.texto!).toBeLessThanOrEqual(caja.x + caja.width + 0.5);
      expect(n.y, n.texto!).toBeGreaterThanOrEqual(caja.y - 0.5);
      expect(n.abajo, n.texto!).toBeLessThanOrEqual(caja.y + caja.height + 0.5);
    }
    // «Estado de México»: one line on a computer, two below; never hidden from the accessible name.
    const estado = page.locator('.mapa-estado-nombre text:visible');
    await expect(estado).toHaveCount(1);
    await expect(estado.locator('tspan')).toHaveCount(largo ? 0 : 2);
    await expect(page.locator('.mapa-figura figcaption')).toHaveText('Estado de México');
  });
}

test('the neighbours are context only: hidden from assistive technology and never clickable', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.mapa-vecinos')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('.mapa-vecinos-nombres')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('.mapa-vecinos [data-municipio]')).toHaveCount(0);
  await expect(page.getByRole('img', { name: /Mapa de los 125 municipios/ })).toHaveAccessibleName(/Querétaro, Hidalgo, Tlaxcala/);
});

test('the state name steps aside when it would cover the chosen municipality, and comes back for another', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');
  const lista = page.getByLabel('Municipio', { exact: true });
  const nombre = page.locator('.mapa-estado-nombre');
  await lista.selectOption('107'); // Valle de Bravo, under the name
  await expect(nombre).toHaveClass(/apartado/);
  await expect(nombre.locator('text:visible')).toHaveCount(0);
  await lista.selectOption('001'); // Cuautitlán, far from it
  await expect(nombre).not.toHaveClass(/apartado/);
  await expect(nombre.locator('text:visible')).toHaveCount(1);
});

test('the name of a neighbour steps aside when it would cover the chosen municipality, and comes back for another', async ({ page }) => {
  for (const [width, height] of [[375, 667], [1366, 768]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const lista = page.getByLabel('Municipio', { exact: true });
    const tlaxcala = page.locator('.mapa-vecinos-nombres [data-vecino="29"]');
    await lista.selectOption('079'); // Texcoco, under the name of Tlaxcala
    await expect(tlaxcala).toHaveClass(/apartado/);
    await expect(tlaxcala).toBeHidden();
    await expect(page.locator('.mapa-vecinos-nombres text.apartado')).toHaveCount(1);
    await lista.selectOption('001'); // Cuautitlán, under no name
    await expect(tlaxcala).not.toHaveClass(/apartado/);
    await expect(page.locator('.mapa-vecinos-nombres text:visible')).toHaveCount(8);
  }
});
