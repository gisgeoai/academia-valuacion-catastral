import { expect, test } from './csp.ts';

test('the case list links every synthetic parcel', async ({ page }) => {
  await page.goto('/simulador/');
  await expect(page.getByRole('link', { name: / SYN-2027-P\d{3}$/ })).toHaveCount(33);
  await expect(page.getByText('Resultados de práctica:')).toBeVisible();
});

test('step 1 mounts under the site CSP, with the rail and the published records', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  await expect(page.getByText('Paso 1 de 5')).toBeVisible();
  await expect(page.getByText('PASO 1 · EN CURSO').first()).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Pasos del simulador' }).getByRole('listitem').nth(1)).toHaveText(/^2\s*Medir: bloqueado$/);
  const area = page.getByRole('radio', { name: /Área homogénea 111/ });
  await expect(area).toBeVisible();
  // The published figure with its source chip, exactly as the engine wrote it.
  await expect(page.getByText('$629.00 /m²').first()).toBeVisible();
  await expect(page.getByText('Decreto 386 · 2027 · pág. 72, renglón 25').first()).toBeVisible();
});

test('checking with nothing chosen asks for a choice', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  await page.getByRole('button', { name: 'Comprobar' }).click();
  await expect(page.getByText('Elige una opción antes de comprobar.')).toBeVisible();
});

test('a wrong answer explains the rule, keeps the choice and takes the focus to it', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  const fuera = page.getByRole('radio', { name: /La manzana no aparece en la tabla/ });
  await fuera.check();
  await page.getByRole('button', { name: 'Comprobar' }).click();
  await expect(page.getByText('La manzana sí aparece en la tabla publicada.')).toBeVisible();
  await expect(page.locator('.error-explicado').getByText('Manual IV.4.1, paso SEGUNDO')).toBeVisible();
  await expect(page.getByText('PASO 1 · REVISAR').first()).toBeVisible();
  await expect(fuera).toBeChecked();
  await expect(fuera).toBeFocused();
  await expect(page.getByRole('group', { name: /De dónde sale el VUS/ })).toHaveAttribute('aria-invalid', 'true');
});

test('the right answer makes step 1 valid and opens step 2', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  await page.getByRole('radio', { name: /Área homogénea 111/ }).check();
  await page.getByRole('button', { name: 'Comprobar' }).click();
  const resultado = page.getByRole('status');
  await expect(resultado).toContainText('Tu respuesta: Área homogénea 111');
  await expect(resultado).toContainText('$629.00 /m²');
  await expect(resultado).toBeFocused();
  await expect(page.getByText('PASO 1 · LISTO').first()).toBeVisible();
  await expect(page.getByText('Paso 2 de 5')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Medir el predio y compararlo' })).toBeVisible();
});

test('an ambiguous band: picking one shows both candidates and never picks for the student', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P020/');
  await page.getByRole('radio', { name: /Banda 721/ }).check();
  await page.getByRole('button', { name: 'Comprobar' }).click();
  const error = page.locator('.error-explicado');
  await expect(error).toContainText('Banda 711');
  await expect(error).toContainText('Banda 721');
  await expect(error).toContainText('criterio: lo confirma un valuador certificado o el catastro de tu municipio');
  await expect(error).not.toContainText('.md');
});

test('a block off the table: the right answer is to refuse', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P023/');
  await expect(page.getByRole('radio', { name: /Área homogénea/ })).toHaveCount(0);
  await page.getByRole('radio', { name: /La manzana no aparece en la tabla/ }).check();
  await page.getByRole('button', { name: 'Comprobar' }).click();
  await expect(page.getByRole('status')).toContainText('Paso 1 de 5 listo');
  // Nothing to value: the case stops and says so, instead of announcing a step 2.
  await expect(page.getByText('Este caso termina en el paso 1', { exact: false }).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Medir el predio y compararlo' })).toHaveCount(0);
});

test('the whole step works with the keyboard alone', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  await page.getByRole('radio', { name: /Área homogénea 111/ }).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Comprobar' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toContainText('Paso 1 de 5 listo');
});
