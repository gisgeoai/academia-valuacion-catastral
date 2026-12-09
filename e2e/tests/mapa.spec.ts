import { readFileSync } from 'node:fs';

import { expect, test } from './csp.ts';

const MAPA = JSON.parse(readFileSync(new URL('../../data/map/2027/state_map.json', import.meta.url), 'utf8')) as {
  municipalities: { cadastral_code: string; name: string; published: { homogeneous_areas: number; lowest: { value_per_m2: string; source: { page: number } } } }[];
};
const cuautitlan = MAPA.municipalities.find((m) => m.cadastral_code === '001')!;
const miles = (v: string) => v.replace(/\B(?=(\d{3})+(?!\d))(?=.*\.)/g, ',');

test('the home page map draws the 125 municipalities and lists them for the keyboard', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('img', { name: /Mapa de los 125 municipios/ })).toBeVisible();
  await expect(page.locator('[data-municipio]')).toHaveCount(125);
  await expect(page.getByLabel('Municipio', { exact: true }).locator('option')).toHaveCount(126);
  await expect(page.getByText('Elige un municipio en el mapa o en la lista.')).toBeVisible();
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
  await expect(page.getByText('Elige un municipio en el mapa o en la lista.')).toBeHidden();
  await expect(page.locator('[data-ficha]:visible')).toHaveCount(1);
});

test('clicking a municipality on the map chooses it in the list too', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-municipio="001"]').click({ force: true });
  await expect(page.getByLabel('Municipio', { exact: true })).toHaveValue('001');
  await expect(page.getByRole('region', { name: cuautitlan.name })).toBeVisible();
});

test('the map credits INEGI, says what was changed and that the outlines are not official', async ({ page }) => {
  await page.goto('/');
  const creditos = page.locator('.mapa-creditos');
  await expect(creditos).toContainText('Fuente: INEGI, Marco Geoestadístico 2024');
  await expect(creditos).toContainText('no es un producto de INEGI');
  await expect(creditos).toContainText('fuente oficial de la división político-administrativa');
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
