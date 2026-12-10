import { expect } from './csp.ts';

type Page = import('@playwright/test').Page;

/** Opens a case and answers step 1 with the given option. */
export async function contestarPaso1(page: Page, clave: string, opcion: RegExp): Promise<void> {
  await page.goto(`/simulador/${clave}/`);
  await page.getByRole('radio', { name: opcion }).check();
  await page.getByRole('button', { name: 'Comprobar' }).click();
}

/** Opens a case and answers step 1 right: the sketch is complete. */
export async function ubicar(page: Page, clave: string, opcion: RegExp): Promise<void> {
  await contestarPaso1(page, clave, opcion);
  await expect(page.locator('#croquis')).toHaveAttribute('data-ubicado', '');
}
