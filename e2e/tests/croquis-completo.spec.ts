import AxeBuilder from '@axe-core/playwright';

import { expect, test } from './csp.ts';
import { contestarPaso1, ubicar } from './ubicar.ts';

/** The sketch before and after step 1: it never gives the answer away, and completes with it. */

type Page = import('@playwright/test').Page;
const croquis = (page: Page) => page.locator('#croquis');
const dibujo = (page: Page) => page.getByRole('img', { name: /^Croquis de la manzana/ });
const franjas = (page: Page) => page.locator('#croquis [data-capa="banda"]:visible');
const area = (page: Page) => page.locator('#croquis [data-capa="area"]:visible');
/** The codes written on the drawing, of the case block and of the others. */
const rotulos = async (page: Page) =>
  (await page.locator('#croquis svg text:visible').allTextContents()).filter((t) => /^\d{3} \d{2} \d{3}$/.test(t));

async function sinRevelar(page: Page): Promise<void> {
  const visible = await croquis(page).innerText();
  for (const dato of ['Área', 'Banda', '711', '721', '054', '520']) expect(visible).not.toContain(dato);
  await expect(dibujo(page)).not.toHaveAccessibleDescription(/área|banda|711|721|054|520/i);
  await expect(area(page)).toHaveCount(0);
  await expect(franjas(page)).toHaveCount(0);
  expect(await rotulos(page)).toEqual(['101 08 521']);
  await expect(croquis(page).getByRole('radio')).toHaveCount(0);
}

test('before step 1 the sketch gives nothing away', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P020/');
  await expect(croquis(page)).toContainText('Resuelve el paso 1 para completar el croquis.');
  await expect(page.locator('#croquis svg text:visible', { hasText: 'CALLE SALVADOR DIAZ MIRON' })).toHaveCount(1);
  await sinRevelar(page);
});

test('a wrong answer reveals nothing either', async ({ page }) => {
  await contestarPaso1(page, 'SYN-2027-P020', /^Banda 721/);
  await expect(page.locator('.error-explicado')).toBeVisible();
  await sinRevelar(page);
});

test('every case looks the same before step 1: four blocks without a code', async ({ page }) => {
  for (const clave of ['P001', 'P022', 'P023', 'P030']) {
    await page.goto(`/simulador/SYN-2027-${clave}/`);
    await expect(page.locator('[data-dibujo] .croquis-otra:visible')).toHaveCount(4);
    expect(await rotulos(page)).toHaveLength(1);
  }
});

test('the right answer completes the sketch, and the focus stays on the result', async ({ page }) => {
  await ubicar(page, 'SYN-2027-P020', /dos bandas con valor distinto/);
  const resultado = page.getByRole('status');
  await expect(resultado).toBeFocused();
  await expect(resultado).toBeInViewport();
  await expect(area(page)).toContainText('El área continúa');
  expect((await rotulos(page)).sort()).toEqual(['101 08 519', '101 08 520', '101 08 521', '101 08 522', '101 08 532']);
  await expect(dibujo(page)).toHaveAccessibleDescription(/área homogénea 054, tipo H2\. En CALLE SALVADOR DIAZ MIRON hay banda de valor: 711 y 721\..*519, 520, 522 y 532/);
  await expect(page.getByText('Resuelve el paso 1 para completar el croquis.')).toBeHidden();
  await expect(page.getByText('pero eso no significa que sean vecinas.')).toBeVisible();

  await resultado.getByRole('link', { name: 'Ver el croquis completo' }).press('Enter');
  await expect(croquis(page)).toBeFocused();
  await expect(croquis(page).getByRole('heading', { name: 'Croquis de la manzana' })).toBeInViewport();
});

const DOS_BANDAS = 'La tabla publica dos bandas en esta calle; no dice qué tramo corresponde a cada una.';
for (const c of [
  { clave: 'SYN-2027-P016', opcion: /^Banda 388/, bandas: ['388'], franjas: 1, nota: false },
  { clave: 'SYN-2027-P017', opcion: /^Banda 301/, bandas: ['301', '308', '300'], franjas: 2, nota: false },
  { clave: 'SYN-2027-P020', opcion: /dos bandas con valor distinto/, bandas: ['711', '721'], franjas: 1, nota: true },
  { clave: 'SYN-2027-P021', opcion: /^Banda 300/, bandas: ['300', '311', '312', '314'], franjas: 3, nota: true },
]) {
  test(`${c.clave}: one strip per street (${c.franjas}), and every band code in the list`, async ({ page }) => {
    await ubicar(page, c.clave, c.opcion);
    await expect(franjas(page)).toHaveCount(c.franjas);
    const lista = page.getByRole('list', { name: 'Bandas de valor de la manzana' });
    for (const codigo of c.bandas) await expect(lista).toContainText(`Banda ${codigo} · `);
    await expect(lista.getByText(DOS_BANDAS)).toHaveCount(c.nota ? 1 : 0);
    await expect(croquis(page)).not.toContainText('$');
  });
}

test('P021 says which band the case declares', async ({ page }) => {
  await ubicar(page, 'SYN-2027-P021', /^Banda 300/);
  await expect(page.getByText('El caso declara la banda 300.')).toBeVisible();
});

for (const { clave, opcion } of [
  { clave: 'SYN-2027-P018', opcion: /^Área homogénea 029/ },
  { clave: 'SYN-2027-P019', opcion: /^Área homogénea 001/ },
]) {
  test(`${clave}: a band that is not on the main access is drawn away from it`, async ({ page }) => {
    await ubicar(page, clave, opcion);
    await expect(franjas(page)).toHaveCount(1);
    await expect(franjas(page)).not.toHaveAttribute('data-lado', 'norte');
  });
}

test('P022: the new block has its own outline and takes blocks of the area that contains it', async ({ page }) => {
  await ubicar(page, 'SYN-2027-P022', /^Área homogénea 043/);
  await expect(page.getByText('Manzana nueva: aún no aparece en la tabla.')).toBeVisible();
  await expect(page.locator('.croquis-manzana-nueva')).not.toHaveCSS('stroke-dasharray', 'none');
  expect(await rotulos(page)).toHaveLength(5);
});

test('P023: off the table there is no area, no band, no other code and no block to change to', async ({ page }) => {
  await ubicar(page, 'SYN-2027-P023', /La manzana no aparece en la tabla/);
  await expect(page.locator('figcaption').getByText('La tabla no publica esta manzana: no hay área que dibujar.')).toBeVisible();
  await expect(area(page)).toHaveCount(0);
  await expect(franjas(page)).toHaveCount(0);
  expect(await rotulos(page)).toEqual(['035 04 999']);
  await expect(croquis(page).getByRole('radio')).toHaveCount(0);
});

test('P030: an area of a single block does not go on', async ({ page }) => {
  await ubicar(page, 'SYN-2027-P030', /^Área homogénea 279/);
  await expect(page.locator('figcaption').getByText('En la tabla, esta área tiene una sola manzana.')).toBeVisible();
  await expect(area(page)).toHaveCount(1);
  await expect(page.getByText('El área continúa')).toHaveCount(0);
  await expect(croquis(page).getByRole('radio')).toHaveCount(0);
});

test('the disclaimer is read before the drawing', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  const aviso = page.getByText('Esquema, no mapa.');
  await expect(aviso).toBeVisible();
  expect(await aviso.evaluate((p) => !!(p.compareDocumentPosition(document.querySelector('[data-dibujo]')!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} theme`, () => {
    test.use({ colorScheme });

    test('no serious accessibility violation before or after step 1', async ({ page }) => {
      const graves = async () => {
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        return violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
      };
      await page.goto('/simulador/SYN-2027-P021/');
      expect(await graves()).toEqual([]);
      await ubicar(page, 'SYN-2027-P021', /^Banda 300/);
      await page.locator('[data-parte="manzana"] summary').click();
      expect(await graves()).toEqual([]);
    });
  });
}

test.describe('phone 320 px wide', () => {
  test.use({ viewport: { width: 320, height: 740 } });

  for (const { clave, opcion } of [
    { clave: 'SYN-2027-P020', opcion: /dos bandas con valor distinto/ },
    { clave: 'SYN-2027-P021', opcion: /^Banda 300/ },
  ]) {
    test(`${clave}: the complete sketch fits, with text of 13 px or more that never overlaps`, async ({ page }) => {
      await ubicar(page, clave, opcion);
      await expect(page.getByRole('status')).toBeInViewport();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
      const textos = await page.locator('[data-dibujo]').evaluate((svg) => {
        const marco = svg.getBoundingClientRect();
        const escala = marco.width / (svg as SVGSVGElement).viewBox.baseVal.width;
        return [...svg.querySelectorAll('text')]
          .filter((t) => t.getBoundingClientRect().width > 0)
          .map((t) => {
            const r = t.getBoundingClientRect();
            return {
              px: parseFloat(getComputedStyle(t).fontSize) * escala,
              dentro: r.left >= marco.left && r.right <= marco.right && r.top >= marco.top && r.bottom <= marco.bottom,
              caja: [r.left, r.right, r.top, r.bottom] as [number, number, number, number],
            };
          });
      });
      for (const t of textos) {
        expect(t.px).toBeGreaterThanOrEqual(13);
        expect(t.dentro).toBe(true);
      }
      const encimados = textos.filter((a, i) =>
        textos.some((b, j) => j > i && a.caja[0] < b.caja[1] && b.caja[0] < a.caja[1] && a.caja[2] < b.caja[3] && b.caja[2] < a.caja[3]),
      );
      expect(encimados).toEqual([]);
    });
  }
});
