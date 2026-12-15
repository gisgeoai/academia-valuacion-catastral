import { expect, test } from './csp.ts';

const PDF = 'https://legislacion.edomex.gob.mx/sites/legislacion.edomex.gob.mx/files/files/pdf';
const OFICIALES = {
  CFEM: `${PDF}/cod/vig/codvig007.pdf`,
  Reglamento: `${PDF}/rgl/vig/rglvig117.pdf`,
  Manual: `${PDF}/gct/2024/may292.pdf`,
  Decreto: `${PDF}/gct/2026/dic022.pdf`,
};

test('every case page lists the official texts of the step, each with its official PDF at its page', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  const normas = page.getByRole('region', { name: 'Normas que usa el paso 1' });
  // Closed on arrival, so the page stays short; one click opens the list.
  await expect(normas.getByRole('link')).toHaveCount(0);
  await normas.getByText('Ver las 4 normas y para qué sirve cada una').click();
  await expect(normas.getByRole('link', { name: /Manual Catastral, apartado IV\.4\.1/ })).toHaveAttribute('href', `${OFICIALES.Manual}#page=44`);
  await expect(normas.getByRole('link', { name: /CFEM, arts\. 187, 189 y 191/ })).toHaveAttribute('href', `${OFICIALES.CFEM}#page=213`);
  // The tables are cited by record, each chip at its page: the list opens the decree at its start.
  await expect(normas.getByRole('link', { name: /Decreto 386/ })).toHaveAttribute('href', OFICIALES.Decreto);
  for (const enlace of await normas.getByRole('list').getByRole('link').all()) {
    await expect(enlace).toHaveAttribute('target', '_blank');
    await expect(enlace).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(enlace).toHaveAccessibleName(/PDF oficial, abre en otra pestaña/);
  }
});

test('a source chip opens the decree at the page of the record, but not inside a radio option', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  await expect(page.locator('label.opcion a')).toHaveCount(0);
  await page.getByRole('radio', { name: /Área homogénea 111/ }).check();
  await page.getByRole('button', { name: 'Comprobar' }).click();
  const chip = page.getByRole('link', { name: /Decreto 386 · 2027 · pág\. 72, renglón 25/ }).first();
  await expect(chip).toHaveAttribute('href', `${OFICIALES.Decreto}#page=72`);
});

test('the rule of an explained error links to its official text', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  await page.getByRole('radio', { name: /La manzana no aparece en la tabla/ }).check();
  await page.getByRole('button', { name: 'Comprobar' }).click();
  await expect(page.getByRole('link', { name: /Manual IV\.4\.1, paso SEGUNDO/ })).toHaveAttribute('href', `${OFICIALES.Manual}#page=44`);
});

test('the block sketch citation links to the Manual', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P006/');
  await expect(page.getByRole('link', { name: /Manual IV\.4\.1\.1 núm\. 6/ })).toHaveAttribute('href', `${OFICIALES.Manual}#page=51`);
});

test('a linked source chip is a 44 px target without a taller chip', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  await page.getByRole('radio', { name: /Área homogénea 111/ }).check();
  await page.getByRole('button', { name: 'Comprobar' }).click();
  const chip = page.locator('a.chip-fuente').first();
  const caja = await chip.boundingBox();
  expect(caja?.height ?? 0).toBeLessThan(44);
  // 21 px above and below the centre of the chip still hit it: 44 px or more in all.
  for (const dy of [-21, 21]) {
    expect(await chip.evaluate((el, d) => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2 + d));
    }, dy)).toBe(true);
  }
});
