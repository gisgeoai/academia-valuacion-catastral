/**
 * «Cambia de manzana»: puts the block chosen in the radios into the cadastral key, outlines it in the
 * sketch and says what did not change. The case itself stays the same; restarting step 1 puts its own
 * block back. External module (ADR-10).
 */

import { CLAVE } from '../../content/simulador/clave.ts';
import { EVENTO_UBICADO } from './evento-ubicado.ts';

const croquis = document.querySelector<HTMLElement>('[data-croquis]');
const anuncio = croquis?.querySelector<HTMLElement>('[data-anuncio]');

function ponerManzana(manzana: string): void {
  const digitos = croquis?.querySelector('[data-digitos-manzana]');
  if (digitos) digitos.textContent = manzana;
  for (const otra of croquis?.querySelectorAll('[data-manzana]') ?? []) {
    otra.toggleAttribute('data-elegida', otra.getAttribute('data-manzana') === manzana);
  }
}

croquis?.querySelector('[data-cambiar-manzana]')?.addEventListener('change', (e) => {
  ponerManzana((e.target as HTMLInputElement).value);
  // The sentence is always the same: emptied first, a screen reader says it on every change.
  if (!anuncio) return;
  anuncio.textContent = '';
  setTimeout(() => (anuncio.textContent = CLAVE.cambio), 50);
});

document.addEventListener(EVENTO_UBICADO, (e) => {
  if ((e as CustomEvent<boolean>).detail) return;
  const delCaso = [...(croquis?.querySelectorAll<HTMLInputElement>('[data-cambiar-manzana] input') ?? [])].find((r) => r.defaultChecked);
  if (delCaso === undefined || delCaso.checked) return;
  delCaso.checked = true;
  ponerManzana(delCaso.value);
  if (anuncio) anuncio.textContent = '';
});
