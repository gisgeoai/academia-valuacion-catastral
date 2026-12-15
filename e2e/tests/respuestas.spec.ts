import AxeBuilder from '@axe-core/playwright';

import { expect, test } from './csp.ts';
import { ubicar } from './ubicar.ts';

/**
 * Answer feedback: after a wrong check the right answer can be revealed (without skipping the check),
 * and a solved step celebrates with a praise that depends on how it was solved and points to what
 * comes next (DESIGN.md section 9, `respuesta-revelada` and `logro-paso`).
 */

type Page = import('@playwright/test').Page;
const comprobar = (page: Page) => page.getByRole('button', { name: 'Comprobar' }).click();
const revelar = (page: Page) => page.getByRole('button', { name: /^Ver la respuesta correcta/ });
const reiniciar = (page: Page, paso: number) => page.getByRole('button', { name: `Reiniciar paso ${paso}` });
const pregunta = (page: Page, medida: string) => page.getByRole('group', { name: new RegExp(`${medida} baja el valor`) });
const logro = (page: Page) => page.locator('.logro');

async function sinViolacionesGraves(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  const graves = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

/** Answers the three questions of step 2 with the option that starts with `inicio`. */
async function contestarTodas(page: Page, inicio: RegExp): Promise<void> {
  for (const m of ['frente', 'fondo', 'superficie']) await pregunta(page, m).getByRole('radio', { name: inicio }).check();
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`step 1: after a wrong check the right answer can be revealed, and still has to be checked (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/simulador/SYN-2027-P001/');
    await expect(revelar(page)).toHaveCount(0); // first the student tries
    await page.getByRole('radio', { name: /La manzana no aparece/ }).check();
    await comprobar(page);
    await revelar(page).click();

    const correcta = page.getByRole('radio', { name: /Área homogénea 111/ });
    await expect(correcta).toHaveAccessibleName(/Respuesta correcta$/);
    await expect(correcta).toBeFocused();
    await expect(correcta).not.toBeChecked(); // revealing never answers for the student
    await expect(page.getByRole('radio', { name: /La manzana no aparece/ })).toHaveAccessibleName(/Incorrecta$/);
    await expect(page.getByRole('radio', { name: /Respuesta correcta$/ })).toHaveCount(1);
    const caja = page.locator('.respuesta-revelada');
    await expect(caja).toContainText('el VUS es el del área homogénea');
    await expect(caja).toContainText('CFEM art. 191, segundo párrafo');
    await expect(caja).toContainText('Elige la opción marcada y comprueba para seguir.');
    await expect(revelar(page)).toHaveCount(0);
    await expect(page.getByText('PASO 1 · REVISAR').first()).toBeVisible();
    await sinViolacionesGraves(page);

    await correcta.check();
    await comprobar(page);
    await expect(logro(page)).toHaveAttribute('data-logro', 'con-ayuda');
    await expect(logro(page)).toContainText('En el siguiente caso, inténtalo sin ver la respuesta.');
    await expect(logro(page)).not.toContainText('a la primera');
    await sinViolacionesGraves(page);
  });

  test(`step 2: each wrong measure offers its own answer (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await ubicar(page, 'SYN-2027-P003', /Área homogénea 011/);
    await contestarTodas(page, /^No:/);
    await comprobar(page);
    // The frontage was right: nothing to reveal there.
    await expect(revelar(page)).toHaveCount(2);
    await expect(pregunta(page, 'frente').getByRole('button')).toHaveCount(0);
    await pregunta(page, 'fondo').getByRole('button', { name: 'Ver la respuesta correcta del fondo' }).click();

    const si = pregunta(page, 'fondo').getByRole('radio', { name: /^Sí:/ });
    await expect(si).toHaveAccessibleName(/Respuesta correcta$/);
    await expect(si).toBeFocused();
    await expect(pregunta(page, 'fondo').getByRole('radio', { name: /^No:/ })).toHaveAccessibleName(/Incorrecta$/);
    await expect(pregunta(page, 'fondo').locator('.respuesta-revelada')).toContainText('Manual IV.4.1.1 núm. 2');
    await expect(pregunta(page, 'superficie').getByRole('radio', { name: /Respuesta correcta$/ })).toHaveCount(0);
    await expect(pregunta(page, 'superficie').getByRole('button', { name: 'Ver la respuesta correcta de la superficie' })).toBeVisible();
    await expect(page.getByText('PASO 2 · REVISAR').first()).toBeVisible();
    await sinViolacionesGraves(page);

    await si.check();
    await pregunta(page, 'superficie').getByRole('radio', { name: /^Sí:/ }).check();
    await comprobar(page);
    await expect(logro(page).last()).toHaveAttribute('data-logro', 'con-ayuda');
    await sinViolacionesGraves(page);
  });
}

test('a revealed answer comes from the engine: an ambiguous band is answered by asking for the code', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P020/');
  await page.getByRole('radio', { name: /Banda 711/ }).check();
  await comprobar(page);
  await revelar(page).click();
  await expect(page.getByRole('radio', { name: /Respuesta correcta$/ })).toHaveAccessibleName(/dos bandas con valor distinto/);
  await expect(page.locator('.respuesta-revelada')).toContainText('criterio: lo confirma un valuador certificado');
});

test('first-try success: the praise says so and points to step 2', async ({ page }) => {
  await ubicar(page, 'SYN-2027-P001', /Área homogénea 111/);
  const resultado = page.getByRole('status');
  await expect(resultado).toBeFocused();
  await expect(resultado).toHaveAttribute('data-logro', 'a-la-primera');
  await expect(resultado.locator('.logro-elogio')).toContainText('a la primera');
  await expect(resultado).toContainText('Paso 1 de 5 listo. Ya sabes de dónde sale el VUS de un predio.');
  await expect(resultado).not.toContainText('inténtalo sin ver la respuesta');
  const siguiente = resultado.getByRole('link', { name: 'Sigue con el paso 2: medir el predio' });
  await expect(siguiente).toHaveAttribute('href', '#paso-medir');
  await siguiente.click();
  await expect(page.locator('#paso-medir')).toBeInViewport();
});

test('success after errors: a different praise, the progress, and step 3 as what comes next', async ({ page }) => {
  await ubicar(page, 'SYN-2027-P003', /Área homogénea 011/);
  await contestarTodas(page, /^No:/);
  await comprobar(page);
  for (const m of ['fondo', 'superficie']) await pregunta(page, m).getByRole('radio', { name: /^Sí:/ }).check();
  await comprobar(page);
  const resultado = page.getByRole('status').last();
  await expect(resultado).toBeFocused();
  await expect(resultado).toHaveAttribute('data-logro', 'con-intentos');
  await expect(resultado.locator('.logro-elogio')).not.toContainText('a la primera');
  await expect(resultado).toContainText('Paso 2 de 5 listo.');
  const siguiente = resultado.getByRole('link', { name: 'Sigue con el paso 3: calcular el valor del terreno' });
  await expect(siguiente).toHaveAttribute('href', '#paso-suelo');
  await expect(siguiente).not.toHaveClass(/boton-primario/);
  // The only primary action left is «Comprobar» of step 3.
  await expect(page.locator('.boton-primario:visible')).toHaveCount(1);
});

test('the praise is the same every time the case is replayed', async ({ page }) => {
  await ubicar(page, 'SYN-2027-P001', /Área homogénea 111/);
  const primera = await page.locator('.logro-elogio').textContent();
  await reiniciar(page, 1).click();
  await page.getByRole('radio', { name: /Área homogénea 111/ }).check();
  await comprobar(page);
  await expect(page.locator('.logro-elogio')).toHaveText(primera ?? '');
});

test('the next case follows the position filter of the URL, and the last case leads back to the list', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P023/?posicion=intermedio');
  await page.getByRole('radio', { name: /La manzana no aparece/ }).check();
  await comprobar(page);
  await expect(page.getByRole('status').getByRole('link', { name: /^Siguiente caso: .+ SYN-2027-P024$/ })).toHaveAttribute(
    'href',
    '/simulador/SYN-2027-P024/?posicion=intermedio',
  );

  await ubicar(page, 'SYN-2027-P033', /^Banda 300/);
  await contestarTodas(page, /^No:/);
  await comprobar(page);
  const paso3 = page.locator('#paso-suelo');
  await paso3.getByLabel('FI Irregularidad').fill('0.90983');
  await paso3.getByLabel('FT Topografía').fill('0.92838');
  await paso3.getByRole('radio', { name: /^Esquinero/ }).check();
  await paso3.getByLabel('Factor aplicable', { exact: true }).fill('0.92913');
  await paso3.getByLabel('Valor unitario aplicable, en pesos por m²').fill('1649.54');
  await paso3.getByLabel('Valor del terreno, en pesos').fill('279613.53');
  await comprobar(page);
  const ultimo = paso3.getByRole('status').getByRole('link', { name: 'Elige otro caso de la lista' });
  await expect(ultimo).toHaveAttribute('href', '/simulador/');
  await expect(ultimo).toHaveClass(/boton-primario/);
});

test('the check is animated for under a second, and not at all with reduced motion', async ({ page }) => {
  const duraciones = () =>
    page.locator('.logro-insignia, .logro-insignia *').evaluateAll((nodos) =>
      nodos.map((n) => {
        const s = getComputedStyle(n);
        const ms = (t: string) => Math.max(...t.split(',').map((x) => parseFloat(x) * (x.trim().endsWith('ms') ? 1 : 1000)));
        return { nombre: s.animationName, total: ms(s.animationDuration) + ms(s.animationDelay) };
      }),
    );
  await ubicar(page, 'SYN-2027-P001', /Área homogénea 111/);
  const animado = await duraciones();
  expect(animado.some((d) => d.nombre !== 'none')).toBe(true);
  expect(Math.max(...animado.map((d) => d.total))).toBeLessThanOrEqual(1000);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await reiniciar(page, 1).click();
  await page.getByRole('radio', { name: /Área homogénea 111/ }).check();
  await comprobar(page);
  expect((await duraciones()).every((d) => d.nombre === 'none')).toBe(true);
  await expect(page.locator('.logro-insignia')).toBeVisible();
});

test('restarting step 1 clears the reveal and the celebration', async ({ page }) => {
  await page.goto('/simulador/SYN-2027-P001/');
  await page.getByRole('radio', { name: /dos bandas/ }).check();
  await comprobar(page);
  await revelar(page).click();
  await reiniciar(page, 1).click();
  await expect(page.getByRole('radio', { name: /orrecta$/ })).toHaveCount(0);
  await expect(page.locator('.respuesta-revelada')).toHaveCount(0);
  await expect(revelar(page)).toHaveCount(0);

  // A solved step restarted and solved again is a first try again.
  await page.getByRole('radio', { name: /Área homogénea 111/ }).check();
  await comprobar(page);
  await expect(logro(page)).toHaveAttribute('data-logro', 'a-la-primera');
  await reiniciar(page, 1).click();
  await expect(logro(page)).toHaveCount(0);
});

test('restarting step 2 clears its reveals and its celebration', async ({ page }) => {
  await ubicar(page, 'SYN-2027-P003', /Área homogénea 011/);
  await contestarTodas(page, /^No:/);
  await comprobar(page);
  await pregunta(page, 'fondo').getByRole('button', { name: /^Ver la respuesta correcta/ }).click();
  await reiniciar(page, 2).click();
  await expect(page.locator('.respuesta-revelada')).toHaveCount(0);
  await expect(page.getByRole('radio', { name: /orrecta$/ })).toHaveCount(0);

  await contestarTodas(page, /^No:/);
  await pregunta(page, 'fondo').getByRole('radio', { name: /^Sí:/ }).check();
  await pregunta(page, 'superficie').getByRole('radio', { name: /^Sí:/ }).check();
  await comprobar(page);
  await expect(logro(page).last()).toHaveAttribute('data-logro', 'a-la-primera');
  await reiniciar(page, 2).click();
  await expect(logro(page)).toHaveCount(1); // step 1 keeps its own
});

for (const ancho of [320, 375]) {
  test.describe(`phone ${ancho} px wide`, () => {
    test.use({ viewport: { width: ancho, height: 667 } });

    test('the revealed answer comes into view, and nothing pushes the page sideways', async ({ page }) => {
      await page.goto('/simulador/SYN-2027-P003/');
      await page.getByRole('radio', { name: /La manzana no aparece/ }).check();
      await comprobar(page);
      await revelar(page).click();
      await expect(page.getByRole('radio', { name: /Respuesta correcta$/ })).toBeInViewport();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

      await page.getByRole('radio', { name: /Respuesta correcta$/ }).check();
      await comprobar(page);
      await expect(page.getByRole('status')).toBeInViewport();
      await contestarTodas(page, /^No:/);
      await comprobar(page);
      await pregunta(page, 'superficie').getByRole('button', { name: /^Ver la respuesta correcta/ }).click();
      await expect(pregunta(page, 'superficie').getByRole('radio', { name: /Respuesta correcta$/ })).toBeInViewport();
      for (const m of ['fondo', 'superficie']) await pregunta(page, m).getByRole('radio', { name: /^Sí:/ }).check();
      await comprobar(page);
      const resultado = page.getByRole('status').last();
      await expect(resultado).toBeInViewport();
      expect((await resultado.getByRole('link').last().boundingBox())?.height).toBeGreaterThanOrEqual(44);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    });
  });
}
