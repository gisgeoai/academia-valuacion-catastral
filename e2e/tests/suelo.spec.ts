import AxeBuilder from '@axe-core/playwright';

import { expect, test } from './csp.ts';

/**
 * Step 3 «suelo»: the typed factors, the choice of FP with its preview, and the three results, each
 * chosen among the figures the engine offers (`land.expected.opciones`, session 14). The figures used
 * here are the engine's (simulator_cases.json, `land.expected`), copied as a student would.
 */

type Page = import('@playwright/test').Page;
type Locator = import('@playwright/test').Locator;

const paso3 = (page: Page) => page.locator('#paso-suelo');
const comprobar = (page: Page) => paso3(page).getByRole('button', { name: 'Comprobar' }).click();
const posicion = (page: Page, nombre: RegExp) => paso3(page).getByRole('radio', { name: nombre });
const campo = (page: Page, nombre: string) => paso3(page).getByLabel(nombre, { exact: true });
const fila = (page: Page, nombre: string) => paso3(page).locator('li.campo-suelo').filter({ has: page.getByLabel(nombre, { exact: true }) });
const APLICABLE = 'Factor aplicable';
const UNITARIO = 'Valor unitario aplicable, en pesos por m²';
const TERRENO = 'Valor del terreno, en pesos';
const CAMPO_DE: Readonly<Record<string, string>> = { [APLICABLE]: 'factorAplicable', [UNITARIO]: 'valorUnitario', [TERRENO]: 'valorTerreno' };
/** The row of a chosen result, by the legend of its group. */
const filaResultado = (page: Page, nombre: string) => paso3(page).locator(`li.campo-suelo[data-campo="${CAMPO_DE[nombre]}"]`);
/** The choice of a result with the figure the engine wrote, as in simulator_cases.json. */
const opcion = (page: Page, nombre: string, valor: string) => filaResultado(page, nombre).locator(`input[type="radio"][value="${valor}"]`);

/** Solves steps 1 and 2 with the engine's answers, which travel in the page's data attribute. */
async function abrirPaso3(page: Page, clave: string): Promise<void> {
  await page.goto(`/simulador/${clave}/`);
  const caso = JSON.parse((await page.locator('[data-simulador]').getAttribute('data-caso')) ?? 'null');
  const esperada = caso.locate.expected;
  const opcion = esperada.tipo === 'area' ? `Área homogénea ${esperada.codigo}` : `Banda ${esperada.codigos[0]}`;
  await page.getByRole('radio', { name: new RegExp(`^${opcion}`) }).check();
  await page.getByRole('button', { name: 'Comprobar' }).click();
  const textos: Record<string, RegExp> = { 'sin-demerito': /^No:/, 'con-demerito': /^Sí:/, 'no-se-compara': /^No se compara/ };
  for (const m of ['frente', 'fondo', 'superficie']) {
    const grupo = page.getByRole('group', { name: new RegExp(`${m} baja el valor`) });
    await grupo.getByRole('radio', { name: textos[caso.measure.expected[m]] }).check();
  }
  await page.getByRole('button', { name: 'Comprobar' }).click();
  await expect(page.getByRole('heading', { name: 'Calcular el valor del terreno' })).toBeVisible();
}

async function escribir(page: Page, textos: Readonly<Record<string, string>>): Promise<void> {
  for (const [nombre, texto] of Object.entries(textos)) await campo(page, nombre).fill(texto);
}

async function elegir(page: Page, valores: Readonly<Record<string, string>>): Promise<void> {
  for (const [nombre, valor] of Object.entries(valores)) await opcion(page, nombre, valor).check();
}

async function sinViolacionesGraves(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  const graves = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

const enVista = async (l: Locator) => expect(l).toBeInViewport();
/** The group of the factors that are 1.00000 by rule, and its reasons once opened. */
const dados = (page: Page) => paso3(page).locator('.factores-dados');
const abrirDados = async (page: Page) => {
  await dados(page).locator('summary').click();
  return dados(page).locator('li');
};
const verCifras = (page: Page) => paso3(page).locator('summary', { hasText: 'Cómo cambia el valor con cada posición' }).click();

test('happy path: given factors with their reason, FP chosen, results checked; the step is solved at the first try', async ({ page }) => {
  await abrirPaso3(page, 'SYN-2027-P001');
  await expect(page.getByText('PASO 3 · EN CURSO').first()).toBeVisible();
  // Every factor but FP is 1.00000 by rule here: one closed group that keeps the figure in its summary,
  // and inside, each reason with its citation.
  await expect(dados(page).locator('summary')).toHaveText('FFe, FFo, FI, FA, FT y FR valen 1.00000 por regla · ver por qué');
  const razones = await abrirDados(page);
  await expect(razones).toHaveCount(6);
  await expect(razones.first()).toContainText('El frente llega al mínimo (paso 2): vale 1.00000.');
  await expect(razones.first().getByRole('link', { name: /Manual IV\.4\.1\.1 núm\. 1/ })).toBeVisible();
  // The preview shows each factor and its change, never the figures of a position.
  await expect(posicion(page, /^Esquinero/)).toHaveAccessibleName(/1\.10000 \+10[\s ]%/);
  await expect(posicion(page, /^Interior/)).toHaveAccessibleName(/0\.50000 −50[\s ]%/);
  await expect(paso3(page).locator('[data-campo="posicion"]')).not.toContainText('$125,800.00');
  await expect(paso3(page).locator('[data-campo="posicion"] .etiqueta-criterio')).toHaveText(
    'criterio: simplificación didáctica, solo cambia FP · Manual IV.4.1, paso CUARTO, núms. 2 a 5; tabla IV.4.1.1 núm. 6',
  );

  await posicion(page, /^Intermedio/).check();
  // Every factor is 1.00000: each result has the one choice of the rule; its effect shows once chosen.
  for (const nombre of [APLICABLE, UNITARIO, TERRENO]) {
    await expect(filaResultado(page, nombre).getByRole('radio')).toHaveCount(1);
    await expect(filaResultado(page, nombre)).toContainText('Con los datos de este predio solo hay un resultado posible.');
  }
  await expect(filaResultado(page, UNITARIO)).not.toContainText('el mismo de la tabla');
  await elegir(page, { [APLICABLE]: '1.00000', [UNITARIO]: '629.00', [TERRENO]: '125800.00' });
  await expect(opcion(page, UNITARIO, '629.00')).toHaveAccessibleName('$629.00 /m²');
  await expect(opcion(page, UNITARIO, '629.00')).toHaveAccessibleDescription('El factor aplicable es 1.00000: el valor por m² es el mismo de la tabla.');
  await comprobar(page);
  const resultado = paso3(page).getByRole('status');
  await expect(resultado).toBeFocused();
  await enVista(resultado);
  await expect(resultado).toHaveAttribute('data-logro', 'a-la-primera');
  await expect(resultado).toContainText('Paso 3 de 5 listo.');
  await expect(resultado).toContainText('$125,800.00');
  await expect(resultado.getByRole('link', { name: /Manual IV\.4\.1, paso CUARTO, núm\. 5/ })).toBeVisible();
  // Two decimals of the VCT are a criterio of the Academy, labeled next to its rule.
  await expect(resultado.locator('.etiqueta-criterio')).toHaveCount(1);
  await expect(resultado.locator('.etiqueta-criterio')).toHaveText('criterio (2 decimales): lo confirma un valuador certificado o el catastro de tu municipio');
  expect(await page.locator('body').innerText()).not.toMatch(/reglas-valuacion|\.md\b/);
  // After checking, the preview shows the full figures of each position, the parcel's own named.
  await verCifras(page);
  await expect(paso3(page).locator('.cifras-posicion [data-posicion="esquinero"]')).toContainText('$138,380.00');
  await expect(paso3(page).locator('.cifras-posicion [data-posicion="intermedio"]')).toContainText('(este predio)');
  await expect(paso3(page).locator('.cifras-posicion')).toContainText('Aquí solo cambia el factor de posición');
  await expect(page.getByText('PASO 3 · LISTO').first()).toBeVisible();
  await expect(page.getByText('Este paso llega en la siguiente versión del simulador.')).toBeVisible();
  // No step left to practise: the next case is the only primary action.
  const siguiente = resultado.getByRole('link', { name: /^Siguiente caso: .+ SYN-2027-P002$/ });
  await expect(siguiente).toHaveClass(/boton-primario/);
  await expect(page.locator('.boton-primario:visible')).toHaveCount(1);
  await sinViolacionesGraves(page);
});

test('step 2 leads to step 3', async ({ page }) => {
  await abrirPaso3(page, 'SYN-2027-P001');
  const siguiente = page.getByRole('status').filter({ hasText: 'Paso 2 de 5 listo' }).getByRole('link', { name: 'Sigue con el paso 3: calcular el valor del terreno' });
  await expect(siguiente).toHaveAttribute('href', '#paso-suelo');
});

test('a product under 0.50000 left as it is: «falta el piso», explained next to its field with its rule', async ({ page }) => {
  await abrirPaso3(page, 'SYN-2027-P015');
  await expect(paso3(page)).toContainText('Varias posiciones dan lo mismo porque el factor aplicable ya está en su mínimo de 0.50000.');
  await escribir(page, { 'FFe Frente': '0.58571', 'FFo Fondo': '0.73423', 'FI Irregularidad': '0.79240', 'FA Área': '0.98719', 'FT Topografía': '0.98587' });
  await posicion(page, /^Intermedio/).check();
  await elegir(page, { [APLICABLE]: '0.33165', [UNITARIO]: '2180.00', [TERRENO]: '592088.00' });
  // Once chosen, the choice that forgets the floor says what it does, before checking.
  await expect(opcion(page, APLICABLE, '0.33165')).toHaveAccessibleDescription(/^El producto tal cual/);
  await comprobar(page);
  const error = filaResultado(page, APLICABLE).locator('.error-explicado');
  await expect(error).toContainText('El producto es menor que 0.50000 y el factor aplicable no puede quedar abajo de ese mínimo.');
  // The one live summary of the step says what is left.
  await expect(paso3(page).locator('.resumen-revision')).toHaveText('1 campo por revisar.');
  await expect(error.getByRole('link', { name: /Manual IV\.4\.1, paso CUARTO, núm\. 3/ })).toBeVisible();
  await expect(opcion(page, APLICABLE, '0.33165')).toBeFocused();
  await expect(filaResultado(page, APLICABLE).locator('fieldset')).toHaveAttribute('aria-invalid', 'true');
  await expect(opcion(page, APLICABLE, '0.33165')).toHaveAccessibleName(/Incorrecta$/);
  // Scroll budget (DESIGN.md 6.2): the field and its explanation come into view.
  await enVista(error);
  await enVista(opcion(page, APLICABLE, '0.33165'));
  await expect(page.getByText('PASO 3 · REVISAR').first()).toBeVisible();
  // The right factors are marked right, and what the student typed stays.
  await expect(fila(page, 'FFo Fondo')).toContainText('Correcta');
  await expect(opcion(page, APLICABLE, '0.33165')).toBeChecked();
  await sinViolacionesGraves(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await sinViolacionesGraves(page);

  await opcion(page, APLICABLE, '0.50000').check();
  await expect(filaResultado(page, APLICABLE).locator('.error-explicado')).toHaveCount(0);
  await comprobar(page);
  await expect(paso3(page).getByRole('status')).toHaveAttribute('data-logro', 'con-intentos');
});

test('an interior parcel: the six other factors are given, only FP is chosen', async ({ page }) => {
  await abrirPaso3(page, 'SYN-2027-P010');
  for (const f of await (await abrirDados(page)).all()) {
    await expect(f).toContainText('El predio es interior: este factor no se aplica y vale 1.00000.');
    await expect(f.getByRole('link', { name: /IV\.4\.1\.1 núm\. 6, párrafo final/ })).toBeVisible();
  }
  await expect(paso3(page).getByRole('textbox')).toHaveCount(0); // the three results are chosen
  await expect(paso3(page)).toContainText('Un predio interior no tiene frente a la calle: elige la posición para ver su efecto.');
  await expect(paso3(page).locator('.cambio-posicion')).toHaveCount(0);
  await posicion(page, /^Interior/).check();
  await elegir(page, { [APLICABLE]: '0.50000', [UNITARIO]: '122.50', [TERRENO]: '74602.50' });
  await comprobar(page);
  await expect(paso3(page).getByRole('status')).toContainText('$74,602.50');
});

test('the integrator: two typed factors, a corner, and results chosen among the named mistakes', async ({ page }) => {
  await abrirPaso3(page, 'SYN-2027-P033');
  await expect(paso3(page)).toContainText('En un predio interior no se aplican los otros seis factores');
  await expect(posicion(page, /^Interior/)).toHaveAccessibleName(/−41[\s ]%/);
  // The data of a formula, on request, without its result.
  await fila(page, 'FI Irregularidad').getByText('Datos del predio para FI').click();
  await expect(fila(page, 'FI Irregularidad')).toContainText('138.94');
  await expect(fila(page, 'FI Irregularidad')).toContainText('Datos de la ficha de este caso ficticio (paso 2).');
  await expect(fila(page, 'FI Irregularidad')).not.toContainText('0.90983');
  await escribir(page, { 'FI Irregularidad': '0.90983', 'FT Topografía': '0.92838' });
  await posicion(page, /^Esquinero/).check();
  // Four choices of the VCT in ascending order, with thousands; the effect shows once one is chosen.
  await expect(filaResultado(page, TERRENO).getByRole('radio')).toHaveCount(4);
  await expect(filaResultado(page, TERRENO).locator('.opcion-cifra')).toHaveText(['$279,613.52', '$279,613.53', '$279,613.57', '$300,941.27']);
  await opcion(page, TERRENO, '300941.27').check();
  await expect(opcion(page, TERRENO, '300941.27')).toHaveAccessibleDescription(/^Superficie por el valor de la tabla/);
  await elegir(page, { [APLICABLE]: '0.92913', [UNITARIO]: '1649.54', [TERRENO]: '279613.53' });
  // Choosing another one moves the effect with it.
  await expect(filaResultado(page, TERRENO)).not.toContainText('Superficie por el valor de la tabla');
  await expect(filaResultado(page, TERRENO)).toContainText('Es el valor del terreno de este predio.');
  await comprobar(page);
  const resultado = paso3(page).getByRole('status');
  await expect(resultado).toContainText('$1,649.54 /m²');
  await expect(resultado).toContainText('$279,613.53');
});

test('a wrong position with the results of the rule: only the position is wrong, and a mistaken result names its rule', async ({ page }) => {
  await abrirPaso3(page, 'SYN-2027-P005');
  await escribir(page, { 'FFo Fondo': '0.83810', 'FA Área': '0.80693' });
  await posicion(page, /^Esquinero/).check();
  await elegir(page, { [APLICABLE]: '0.67629', [UNITARIO]: '1902.00', [TERRENO]: '1732247.35' });
  await comprobar(page);
  await expect(paso3(page).locator('[data-campo="posicion"] .error-explicado')).toContainText('Esa no es la posición del predio.');
  await expect(posicion(page, /^Esquinero/)).toHaveAccessibleName(/Incorrecta$/);
  await expect(posicion(page, /^Esquinero/)).toBeFocused();
  await expect(filaResultado(page, APLICABLE)).toContainText('Correcta');
  await expect(filaResultado(page, UNITARIO).locator('.error-explicado')).toContainText('Elegiste el valor de la tabla, sin aplicarle el factor.');
  await expect(filaResultado(page, TERRENO)).toContainText('Correcta');
});

test('input notices are not errors: letters and extra decimals are asked again, a result left unchosen too', async ({ page }) => {
  await abrirPaso3(page, 'SYN-2027-P033');
  await posicion(page, /^Esquinero/).check();
  await escribir(page, { 'FI Irregularidad': 'abc', 'FT Topografía': '0.928381' });
  await elegir(page, { [APLICABLE]: '0.92913', [UNITARIO]: '1649.54' });
  await comprobar(page);
  await expect(fila(page, 'FI Irregularidad')).toContainText('Escribe solo números, con punto decimal (por ejemplo 0.85714).');
  await expect(fila(page, 'FT Topografía')).toContainText('Usa como máximo 5 decimales: redondea el último.');
  await expect(filaResultado(page, TERRENO)).toContainText('Elige una opción.');
  await expect(paso3(page).locator('.resumen-revision')).toHaveText('2 campos por revisar y 1 por llenar.Faltan datos en algunos campos; revisamos los que ya llenaste.');
  await expect(filaResultado(page, UNITARIO)).toContainText('Correcta');
  await expect(fila(page, 'FI Irregularidad').locator('.error-explicado')).toHaveCount(0);
  await expect(campo(page, 'FI Irregularidad')).toBeFocused();
  await expect(campo(page, 'FI Irregularidad')).toHaveAttribute('aria-invalid', 'true');
  // No attempt with only notices: no answer to reveal yet.
  await expect(paso3(page).getByRole('button', { name: 'Ver la respuesta correcta' })).toHaveCount(0);
  // The field never takes more than its length.
  await campo(page, 'FT Topografía').fill('1'.repeat(40));
  await expect(campo(page, 'FT Topografía')).toHaveValue('1'.repeat(12));
});

test('the answer is revealed on request after an attempt, and the record is honest', async ({ page }) => {
  await abrirPaso3(page, 'SYN-2027-P015');
  await expect(paso3(page).getByRole('button', { name: 'Ver la respuesta correcta' })).toHaveCount(0);
  await posicion(page, /^Esquinero/).check();
  await escribir(page, { 'FFe Frente': '0.5', 'FFo Fondo': '0.5', 'FI Irregularidad': '0.5', 'FA Área': '0.5', 'FT Topografía': '0.5' });
  await elegir(page, { [APLICABLE]: '0.33165', [UNITARIO]: '4360.00', [TERRENO]: '1184176.00' });
  await comprobar(page);
  await paso3(page).getByRole('button', { name: 'Ver la respuesta correcta' }).click();
  const caja = paso3(page).locator('.respuesta-revelada');
  await expect(caja).toBeFocused();
  await enVista(caja);
  await expect(caja).toContainText('0.73423');
  await expect(caja).toContainText('$592,088.00');
  await expect(posicion(page, /^Intermedio/)).toHaveAccessibleName(/Respuesta correcta$/);
  await expect(posicion(page, /^Esquinero/)).toBeChecked(); // revealing changes no answer
  await expect(opcion(page, TERRENO, '592088.00')).toHaveAccessibleName(/Respuesta correcta$/);
  await expect(opcion(page, TERRENO, '1184176.00')).toBeChecked();
  await expect(paso3(page).getByRole('button', { name: 'Ver la respuesta correcta' })).toHaveCount(0);
  await sinViolacionesGraves(page);

  await escribir(page, { 'FFe Frente': '0.58571', 'FFo Fondo': '0.73423', 'FI Irregularidad': '0.79240', 'FA Área': '0.98719', 'FT Topografía': '0.98587' });
  await posicion(page, /^Intermedio/).check();
  await elegir(page, { [APLICABLE]: '0.50000', [UNITARIO]: '2180.00', [TERRENO]: '592088.00' });
  await comprobar(page);
  const resultado = paso3(page).getByRole('status');
  await expect(resultado).toHaveAttribute('data-logro', 'con-ayuda');
  await expect(resultado).toContainText('En el siguiente caso, inténtalo sin ver la respuesta.');

  await paso3(page).getByRole('button', { name: 'Reiniciar paso 3' }).click();
  await expect(page.getByText('PASO 3 · EN CURSO').first()).toBeVisible();
  await expect(campo(page, 'FFe Frente')).toHaveValue('');
  await expect(campo(page, 'FFe Frente')).toBeFocused();
});

test('step 3 works with the keyboard alone', async ({ page }) => {
  await abrirPaso3(page, 'SYN-2027-P001');
  await posicion(page, /^Interior/).focus();
  await page.keyboard.press('ArrowDown'); // to «Intermedio»
  await expect(posicion(page, /^Intermedio/)).toBeChecked();
  await page.keyboard.press('Tab');
  // The citation links of the results come before each group: tab to its choice, then Space.
  for (const [nombre, valor] of [[APLICABLE, '1.00000'], [UNITARIO, '629.00'], [TERRENO, '125800.00']] as const) {
    while (!(await opcion(page, nombre, valor).evaluate((e) => e === document.activeElement))) await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    await expect(opcion(page, nombre, valor)).toBeChecked();
  }
  await page.keyboard.press('Enter');
  await expect(paso3(page).getByRole('status')).toBeFocused();
  await expect(paso3(page).getByRole('status')).toContainText('$125,800.00');
});

/**
 * Scroll budget of step 3 (DESIGN.md section 6, row «Paso 3»): #paso-suelo of P033 in progress, with
 * the figures by position closed, fits its cap; arriving by «Sigue con el paso 3» shows the title,
 * the instruction and the first field; after «Comprobar» the first field to fix and its explanation
 * are in view with the focus; on solving, the celebration and its three figures are.
 */
const TOPE: Readonly<Record<string, number>> = { '375x667': 2700, '1366x768': 2350 };

for (const [width, height] of [[320, 568], [375, 667], [800, 1100], [1366, 768]] as const) {
  test(`at ${width}x${height} step 3 keeps its scroll budget, has no serious violations nor sideways scroll`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await abrirPaso3(page, 'SYN-2027-P033');
    const tope = TOPE[`${width}x${height}`];
    const alto = (await paso3(page).boundingBox())?.height ?? Infinity;
    if (tope !== undefined) expect(alto).toBeLessThanOrEqual(tope);
    await sinViolacionesGraves(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

    await page.getByRole('link', { name: 'Sigue con el paso 3: calcular el valor del terreno' }).click();
    await enVista(page.getByRole('heading', { name: 'Calcular el valor del terreno' }));
    await enVista(paso3(page).locator('.instruccion'));
    // On a 568 px tall phone the guide of the step leaves the first field just below the fold.
    if (height >= 667) await enVista(campo(page, 'FI Irregularidad'));

    await escribir(page, { 'FI Irregularidad': '0.90983', 'FT Topografía': '0.92838' });
    await posicion(page, /^Esquinero/).check();
    await elegir(page, { [APLICABLE]: '0.92913', [UNITARIO]: '1649.54', [TERRENO]: '279613.52' });
    await comprobar(page);
    await expect(opcion(page, TERRENO, '279613.52')).toBeFocused();
    await enVista(filaResultado(page, TERRENO).locator('.error-explicado'));
    await enVista(opcion(page, TERRENO, '279613.52'));

    await opcion(page, TERRENO, '279613.53').check();
    await comprobar(page);
    const resultado = paso3(page).getByRole('status');
    await expect(resultado).toBeFocused();
    await enVista(resultado.locator('.logro-elogio'));
    for (const cifra of ['0.92913', '$1,649.54 /m²', '$279,613.53']) await enVista(resultado.locator('.resultados-suelo .cifra', { hasText: cifra }));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    await verCifras(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    await sinViolacionesGraves(page);
  });
}
