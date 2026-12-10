import { expect, test } from './csp.ts';

/**
 * Previous / next that follow the position filter of the case list (?posicion=<slug>), and the
 * filter that follows them back to the list.
 */

type Page = import('@playwright/test').Page;
const filtro = (page: Page) => page.getByRole('group', { name: 'Posición del predio en la manzana' });
const casosVisibles = (page: Page) => page.getByRole('link', { name: / SYN-2027-P\d{3}$/ }).filter({ visible: true });
const vecinos = (page: Page) => page.getByRole('navigation', { name: 'Otros casos' });
/**
 * The filtered version is shown by a module once the page loads: wait for it, and for the page to
 * finish loading, before leaving it (a navigation with requests in flight trips the CSP fixture).
 */
async function conFiltro(page: Page, contexto: string): Promise<void> {
  await page.waitForLoadState('load');
  await expect(vecinos(page)).toContainText(contexto);
}

test('choosing a position on the list writes it in the URL and in every case link', async ({ page }) => {
  await page.goto('/simulador/');
  await filtro(page).getByRole('radio', { name: 'Esquinero (3)' }).check();
  await expect(page).toHaveURL(/\/simulador\/\?posicion=esquinero$/);
  await expect(page.getByRole('link', { name: / SYN-2027-P006$/ })).toHaveAttribute('href', '/simulador/SYN-2027-P006/?posicion=esquinero');
  await filtro(page).getByRole('radio', { name: 'Todas (33)' }).check();
  await expect(page).toHaveURL(/\/simulador\/$/);
  await expect(page.getByRole('link', { name: / SYN-2027-P006$/ })).toHaveAttribute('href', '/simulador/SYN-2027-P006/');
});

test('opening the list with a position in the URL chooses it; an unknown one means «Todas»', async ({ page }) => {
  await page.goto('/simulador/?posicion=esquinero');
  await expect(filtro(page).getByRole('radio', { name: 'Esquinero (3)' })).toBeChecked();
  await expect(casosVisibles(page)).toHaveCount(3);
  await page.goto('/simulador/?posicion=volado');
  await expect(filtro(page).getByRole('radio', { name: 'Todas (33)' })).toBeChecked();
  await expect(casosVisibles(page)).toHaveCount(33);
  await expect(page).toHaveURL(/\/simulador\/$/);
});

test('the browser back button returns to the list with its filter', async ({ page }) => {
  await page.goto('/simulador/');
  await filtro(page).getByRole('radio', { name: 'Esquinero (3)' }).check();
  await page.getByRole('link', { name: / SYN-2027-P030$/ }).click();
  await expect(page).toHaveURL(/\/SYN-2027-P030\/\?posicion=esquinero$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/simulador\/\?posicion=esquinero$/);
  await page.waitForLoadState('load');
  await expect(filtro(page).getByRole('radio', { name: 'Esquinero (3)' })).toBeChecked();
  await expect(casosVisibles(page)).toHaveCount(3);
});

test('next walks the cases of the position, then crosses to the next position and the list follows', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P006/?posicion=esquinero');
  await conFiltro(page, 'Esquinero · caso 1 de 3');
  await expect(vecinos(page)).toHaveCount(1);
  await vecinos(page).locator('a[rel="next"]').click();
  await expect(page).toHaveURL(/\/SYN-2027-P030\/\?posicion=esquinero$/);
  await conFiltro(page, 'Esquinero · caso 2 de 3');
  await vecinos(page).locator('a[rel="next"]').click();
  await expect(page).toHaveURL(/\/SYN-2027-P033\/\?posicion=esquinero$/);
  await conFiltro(page, 'Esquinero · caso 3 de 3');
  const siguiente = vecinos(page).locator('a[rel="next"]');
  await expect(siguiente).toHaveAccessibleName('Caso siguiente Cabecero con el doble del fondo base SYN-2027-P007 pasa a Cabecero');
  await siguiente.click();
  await expect(page).toHaveURL(/\/SYN-2027-P007\/\?posicion=cabecero$/);
  await conFiltro(page, 'Cabecero · caso 1 de 1');
  await expect(page.getByRole('navigation', { name: 'Volver' }).getByRole('link')).toHaveAttribute('href', '/simulador/?posicion=cabecero');
  await vecinos(page).locator('summary').click();
  await vecinos(page).getByRole('link', { name: 'Cabecero (1)' }).click();
  await expect(page).toHaveURL(/\/simulador\/\?posicion=cabecero$/);
  await expect(filtro(page).getByRole('radio', { name: 'Cabecero (1)' })).toBeChecked();
  await expect(casosVisibles(page)).toHaveCount(1);
});

test('previous crosses back to the last case of the previous position', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P006/?posicion=esquinero');
  await conFiltro(page, 'Esquinero · caso 1 de 3');
  const anterior = vecinos(page).locator('a[rel="prev"]');
  await expect(anterior).toHaveAccessibleName('Caso anterior Predio rústico de uso agrícola SYN-2027-P032 pasa a Intermedio');
  await anterior.click();
  await expect(page).toHaveURL(/\/SYN-2027-P032\/\?posicion=intermedio$/);
  await conFiltro(page, 'Intermedio · caso 26 de 26');
  await expect(vecinos(page).locator('a[rel="next"]')).toHaveAttribute('href', '/simulador/SYN-2027-P006/?posicion=esquinero');
});

test('the very first and very last case of the walk leave out the missing direction', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/?posicion=intermedio');
  await conFiltro(page, 'Intermedio · caso 1 de 26');
  await expect(vecinos(page).locator('a[rel="prev"]')).toHaveCount(0);
  await expect(vecinos(page).locator('a[rel="next"]')).toHaveAttribute('href', '/simulador/SYN-2027-P002/?posicion=intermedio');
  await page.goto('/simulador/SYN-2027-P010/?posicion=interior');
  await conFiltro(page, 'Interior · caso 1 de 1');
  await expect(vecinos(page).locator('a[rel="next"]')).toHaveCount(0);
  await expect(vecinos(page).locator('a[rel="prev"]')).toHaveAccessibleName('Caso anterior Frentes a dos calles no contiguas SYN-2027-P009 pasa a Con frentes no contiguos');
});

test('a position that is not the case\'s own is ignored: the page behaves as «Todas»', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P006/?posicion=intermedio');
  await expect(vecinos(page)).not.toContainText('caso 1 de');
  await expect(vecinos(page).locator('a[rel="prev"]')).toHaveAttribute('href', '/simulador/SYN-2027-P005/');
  await expect(page.getByRole('navigation', { name: 'Volver' }).getByRole('link')).toHaveAttribute('href', '/simulador/');
});

test('without the parameter the case page is the one built for «Todas»', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P033/');
  await expect(vecinos(page)).toHaveCount(1);
  await expect(vecinos(page).locator('a[rel="next"]')).toHaveCount(0);
  await expect(vecinos(page).locator('.menu-casos a[aria-current="true"]')).toHaveText('Todos (33)');
});

test('the filtered walk works with the keyboard alone', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P030/?posicion=esquinero');
  await conFiltro(page, 'Esquinero · caso 2 de 3');
  const nav = vecinos(page);
  await nav.locator('a[rel="prev"]').focus();
  await page.keyboard.press('Tab');
  await expect(nav.locator('summary')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(nav.locator('a[rel="next"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/SYN-2027-P033\/\?posicion=esquinero$/);
  await conFiltro(page, 'Esquinero · caso 3 de 3');
  await vecinos(page).locator('a[rel="next"]').focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/SYN-2027-P007\/\?posicion=cabecero$/);
  await conFiltro(page, 'Cabecero · caso 1 de 1');
});
