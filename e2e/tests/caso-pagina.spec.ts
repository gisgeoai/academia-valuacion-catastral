import AxeBuilder from '@axe-core/playwright';

import { expect, test } from './csp.ts';
import { ubicar } from './ubicar.ts';

/**
 * The case page as a whole (DESIGN.md section 6, scroll budget): how tall it is, what is in view on
 * arrival, where the steps are said, and the drawing kept in view while the student acts on it.
 */

type Page = import('@playwright/test').Page;
const dibujo = (page: Page) => page.locator('[data-dibujo]');
const casilla = (page: Page, nombre: string) => page.getByRole('group', { name: 'Capas del croquis' }).getByRole('checkbox', { name: nombre });
const alto = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight);
const desborde = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

// Before this layout (production, 10-dic-2026): 2,902 px, 4,451 px and 5,412 px.
const TAMANOS = [
  { nombre: 'PC', viewport: { width: 1366, height: 768 }, maximo: 2150, alLlegar: ['h1', '.avance-nav', '.ficha-datos', '.paso h2', '.paso legend'] },
  { nombre: 'tableta', viewport: { width: 800, height: 1100 }, maximo: 3400, alLlegar: ['h1', '.avance-nav', '.ficha-datos', '[data-dibujo]'] },
  { nombre: 'teléfono', viewport: { width: 375, height: 667 }, maximo: 4600, alLlegar: ['h1', '.avance-nav', '.ficha-datos'] },
] as const;

for (const t of TAMANOS) {
  test.describe(`${t.nombre} ${t.viewport.width} × ${t.viewport.height}`, () => {
    test.use({ viewport: t.viewport });

    test('the page fits its height budget, and what matters is whole in view on arrival', async ({ page }) => {
      await page.goto('/simulador/SYN-2027-P020/');
      await expect(page.locator('.paso')).toHaveCount(1);
      expect(await alto(page)).toBeLessThanOrEqual(t.maximo);
      for (const sel of t.alLlegar) await expect(page.locator(sel).first(), sel).toBeInViewport({ ratio: 1 });
      expect(await desborde(page)).toBe(0);
    });

    test('the drawing stays whole in view while every part of the key opens and every block is chosen', async ({ page }) => {
      await ubicar(page, 'SYN-2027-P020', /dos bandas con valor distinto/);
      for (const id of ['municipio', 'zona', 'manzana', 'predio', 'edificio', 'departamento']) {
        await page.locator(`[data-parte="${id}"] summary`).click();
        await expect(page.locator(`[data-parte="${id}"]`)).toHaveAttribute('open', '');
        await expect(dibujo(page), id).toBeInViewport({ ratio: 1 });
      }
      for (const manzana of ['519', '520', '522', '532', '521 (la del caso)']) {
        await page.getByRole('group', { name: 'Cambia de manzana' }).getByRole('radio', { name: manzana }).check();
        await expect(dibujo(page), manzana).toBeInViewport({ ratio: 1 });
      }
      await casilla(page, 'Bandas de valor').uncheck();
      await expect(dibujo(page)).toBeInViewport({ ratio: 1 });
    });
  });
}

test('where the student is, said once: a bar of five steps, and the step keeps its epigraph', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  const avance = page.getByRole('navigation', { name: 'Pasos del simulador' });
  await expect(avance).toHaveCount(1);
  await expect(avance).toContainText('Paso 1 de 5 · Ubicar, en curso');
  await expect(avance.getByRole('listitem')).toHaveText([/^1\s*Ubicar: en curso$/, /^2\s*Medir: bloqueado$/, /^3\s*Suelo: bloqueado$/, /^4\s*Construcción: bloqueado$/, /^5\s*Total: bloqueado$/]);
  await expect(avance.locator('[aria-current="step"]')).toContainText('Ubicar');
  await expect(page.getByText('PASO 1 · EN CURSO')).toHaveCount(1);
  await expect(page.getByText('PASO 2 · BLOQUEADO')).toHaveCount(0);
  await expect(page.getByText(/Conoce los pasos que siguen|Dónde encaja este paso|ESTÁS AQUÍ/)).toHaveCount(0);
});

test('the route of the calculation is the one place to read ahead, from step 1 to step 5', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  const ruta = page.getByRole('region', { name: 'El cálculo en 5 pasos' });
  await expect(ruta.getByRole('listitem').filter({ has: page.locator('summary, a') })).toHaveCount(5);
  const titulos = await ruta.locator('.guia-ruta > li').evaluateAll((li) => li.map((l) => (l.querySelector('summary, a')?.textContent ?? '').trim()));
  expect(titulos.map((x) => x.slice(0, 7))).toEqual(['Paso 1:', 'Paso 2:', 'Paso 3:', 'Paso 4:', 'Paso 5:']);
  // An open step points to its guide instead of repeating it.
  await ruta.getByRole('link', { name: 'Paso 1: Ubicar' }).click();
  await expect(page.locator('#guia-1')).toBeInViewport();
  await expect(page.locator('[data-guia="1"]')).toHaveCount(1);
  // Once step 1 is right, step 2 has its guide in the step and only a link in the route.
  await ubicar(page, 'SYN-2027-P001', /Área homogénea 111/);
  await expect(ruta.getByRole('link', { name: 'Paso 2: Medir' })).toBeVisible();
  await expect(page.locator('[data-guia="2"]')).toHaveCount(1);
  await expect(ruta.locator('summary')).toHaveText([/^Paso 3: Suelo/, /^Paso 4: Construcción/, /^Paso 5: Total/]);
});

test('the official texts of the step are still on the page, with their links', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  const normas = page.getByRole('region', { name: 'Normas que usa el paso 1' });
  await normas.locator('summary').click();
  await expect(normas.getByRole('link').first()).toBeVisible();
  await expect(page.getByRole('region', { name: 'Normas que usa el paso 2' })).toHaveCount(1);
});

test.describe('layers of the sketch', () => {
  test('there are none before step 1, and they come with it, all on', async ({ page }) => {
    await page.goto('/simulador/SYN-2027-P020/');
    await expect(page.getByRole('checkbox')).toHaveCount(0);
    await ubicar(page, 'SYN-2027-P020', /dos bandas con valor distinto/);
    for (const nombre of ['Área homogénea', 'Bandas de valor', 'Otras manzanas']) await expect(casilla(page, nombre)).toBeChecked();
    await expect(dibujo(page)).toHaveAccessibleDescription(/Capas a la vista: área homogénea, bandas de valor y otras manzanas\./);
  });

  test('each one turns its layer and its legend off and on, with the keyboard, and the description says so', async ({ page }) => {
    await ubicar(page, 'SYN-2027-P020', /dos bandas con valor distinto/);
    const leyenda = page.locator('.croquis-leyenda');
    await casilla(page, 'Área homogénea').focus();
    await page.keyboard.press('Space');
    await expect(casilla(page, 'Área homogénea')).not.toBeChecked();
    await expect(page.locator('#croquis [data-capa="area"]:visible')).toHaveCount(0);
    await expect(leyenda.locator('[data-leyenda="area"]')).toBeHidden();
    await expect(page.locator('.croquis-manzana-en-area')).not.toHaveCSS('fill', 'none');

    await casilla(page, 'Bandas de valor').uncheck();
    await expect(page.locator('#croquis [data-capa="banda"]:visible')).toHaveCount(0);
    await expect(dibujo(page)).toHaveAccessibleDescription(/Capas a la vista: otras manzanas\./);

    // The block chosen in «Cambia de manzana» stays drawn with the other blocks off.
    await page.getByRole('group', { name: 'Cambia de manzana' }).getByRole('radio', { name: '519' }).check();
    await casilla(page, 'Otras manzanas').uncheck();
    await expect(page.locator('#croquis [data-capa="otras"]:visible')).toHaveCount(1);
    await expect(page.locator('#croquis [data-capa="otras"]:visible')).toHaveAttribute('data-manzana', '519');
    await expect(dibujo(page)).toHaveAccessibleDescription(/Capas apagadas: solo se ven la manzana del caso y el predio\./);

    await casilla(page, 'Área homogénea').check();
    await expect(page.locator('#croquis [data-capa="area"]:visible')).not.toHaveCount(0);
    await expect(leyenda.locator('[data-leyenda="area"]')).toBeVisible();
  });

  test('a case draws only the layers it has: one area of a single block has no other blocks', async ({ page }) => {
    await ubicar(page, 'SYN-2027-P030', /^Área homogénea 279/);
    await expect(page.getByRole('group', { name: 'Capas del croquis' }).getByRole('checkbox')).toHaveCount(1);
    await expect(casilla(page, 'Área homogénea')).toBeVisible();
  });

  test('a block off the table has no layer at all', async ({ page }) => {
    await ubicar(page, 'SYN-2027-P023', /La manzana no aparece en la tabla/);
    await expect(page.getByRole('checkbox')).toHaveCount(0);
  });

  test('restarting step 1 hides them again and turns them all back on', async ({ page }) => {
    await ubicar(page, 'SYN-2027-P020', /dos bandas con valor distinto/);
    await casilla(page, 'Área homogénea').uncheck();
    await page.getByRole('button', { name: 'Reiniciar paso 1' }).click();
    await expect(page.locator('#croquis')).not.toHaveAttribute('data-ubicado');
    await expect(page.getByRole('checkbox')).toHaveCount(0);
    await expect(dibujo(page)).not.toHaveAccessibleDescription(/capa|área|banda/i);
    await ubicar(page, 'SYN-2027-P020', /dos bandas con valor distinto/);
    await expect(casilla(page, 'Área homogénea')).toBeChecked();
  });

  test('each one is a 44 px target', async ({ page }) => {
    await ubicar(page, 'SYN-2027-P020', /dos bandas con valor distinto/);
    for (const etiqueta of await page.locator('.croquis-capas label').all()) {
      const caja = await etiqueta.boundingBox();
      expect(caja?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
  });
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`with layers off and the route open there is no serious violation, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await ubicar(page, 'SYN-2027-P020', /dos bandas con valor distinto/);
    await casilla(page, 'Área homogénea').uncheck();
    await page.locator('.guia-ruta summary').first().click();
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  });
}

for (const width of [320, 375]) {
  test.describe(`phone ${width} px wide`, () => {
    test.use({ viewport: { width, height: 740 } });

    test('nothing goes sideways, before and after step 1, and the focus is never under the drawing', async ({ page }) => {
      await page.goto('/simulador/SYN-2027-P021/');
      expect(await desborde(page)).toBe(0);
      await ubicar(page, 'SYN-2027-P021', /^Banda 300/);
      await page.locator('.guia-ruta summary').first().click();
      expect(await desborde(page)).toBe(0);
      // Back through the key with the keyboard: every part shows below the drawing that stays on top.
      await page.locator('.croquis-capas input').last().focus();
      for (let i = 0; i < 10; i++) {
        await page.keyboard.press('Shift+Tab');
        const tapada = await page.evaluate(() => {
          const foco = document.activeElement?.getBoundingClientRect();
          const lienzo = document.querySelector('.croquis-lienzo')?.getBoundingClientRect();
          if (!foco || !lienzo || !document.activeElement?.closest('.croquis-controles')) return false;
          return foco.top < lienzo.bottom - 1 && foco.bottom > lienzo.top;
        });
        expect(tapada).toBe(false);
      }
    });
  });
}
