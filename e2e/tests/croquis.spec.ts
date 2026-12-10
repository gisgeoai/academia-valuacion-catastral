import { expect, test } from './csp.ts';

/** One synthetic case for each position of the Manual (IV.4.1.1 num. 6). */
const CASOS = [
  { clave: 'SYN-2027-P001', posicion: 'intermedio', nombre: 'Intermedio', frentes: 1 },
  { clave: 'SYN-2027-P006', posicion: 'esquinero', nombre: 'Esquinero', frentes: 2 },
  { clave: 'SYN-2027-P007', posicion: 'cabecero', nombre: 'Cabecero', frentes: 3 },
  { clave: 'SYN-2027-P008', posicion: 'manzanero', nombre: 'Manzanero', frentes: 4 },
  { clave: 'SYN-2027-P009', posicion: 'frentes-no-contiguos', nombre: 'Con frentes no contiguos', frentes: 2 },
  { clave: 'SYN-2027-P010', posicion: 'interior', nombre: 'Interior', frentes: 0 },
] as const;

for (const c of CASOS) {
  test(`${c.clave}: the block sketch draws a ${c.posicion} parcel and says it in words`, async ({ page }) => {
    await page.goto(`/simulador/${c.clave}/`);
    const croquis = page.getByRole('img', { name: new RegExp(`Croquis de la manzana: predio ${c.nombre.toLowerCase()}`) });
    await expect(croquis).toBeVisible();
    await expect(croquis).toHaveAttribute('data-posicion', c.posicion);
    await expect(croquis.locator('.croquis-frente')).toHaveCount(c.frentes);
    await expect(page.locator('.croquis-datos')).toContainText(c.nombre);
    await expect(page.locator('.croquis-datos')).toContainText('Manual IV.4.1.1 núm. 6');
    await expect(page.getByText('Croquis esquemático, sin escala ni medidas.')).toBeVisible();
  });
}

test('an irregular parcel is drawn skewed and named irregular', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P033/');
  await expect(page.locator('.croquis-datos')).toContainText('Irregular');
  await expect(page.locator('.croquis-datos')).toContainText('Esquinero');
});

test('the sketch gives no measurement away: frontage and depth are step 2', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  await expect(page.locator('.croquis')).not.toContainText(/\d+\.\d{2}/);
});
