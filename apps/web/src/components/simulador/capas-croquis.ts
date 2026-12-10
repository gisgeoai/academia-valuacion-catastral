/**
 * «Capas del croquis»: native checkboxes that turn the area, the bands and the other blocks on and off.
 * The stylesheet hides a layer by itself (:has), so the drawing obeys even without this module; this
 * only keeps the text alternative in words («Capas a la vista: …») and, when step 1 is restarted,
 * turns every layer back on, so the next time the sketch completes it shows everything again.
 * External module (ADR-10).
 */

import { textoDeCapas, type Capa } from '../../content/simulador/croquis.ts';
import { EVENTO_UBICADO } from './evento-ubicado.ts';

const croquis = document.querySelector<HTMLElement>('[data-croquis]');
const casillas = [...(croquis?.querySelectorAll<HTMLInputElement>('[data-capa-control]') ?? [])];
const estado = croquis?.querySelector<HTMLElement>('[data-capas-estado]');

function decir(): void {
  if (estado) estado.textContent = textoDeCapas(casillas.filter((c) => c.checked).map((c) => c.value as Capa));
}

croquis?.querySelector('[data-capas]')?.addEventListener('change', decir);

document.addEventListener(EVENTO_UBICADO, (e) => {
  if ((e as CustomEvent<boolean>).detail) return;
  for (const c of casillas) c.checked = true;
  decir();
});
