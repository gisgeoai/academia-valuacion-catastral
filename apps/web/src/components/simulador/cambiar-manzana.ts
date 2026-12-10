/**
 * «Cambia de manzana»: puts the block chosen in the radios into the cadastral key, outlines it in the
 * sketch and says what did not change. The case itself stays the same. External module (ADR-10).
 */

import { CLAVE } from '../../content/simulador/clave.ts';

const croquis = document.querySelector<HTMLElement>('[data-croquis]');
const anuncio = croquis?.querySelector<HTMLElement>('[data-anuncio]');

croquis?.querySelector('[data-cambiar-manzana]')?.addEventListener('change', (e) => {
  const manzana = (e.target as HTMLInputElement).value;
  const digitos = croquis.querySelector('[data-digitos-manzana]');
  if (digitos) digitos.textContent = manzana;
  for (const otra of croquis.querySelectorAll('[data-manzana]')) {
    otra.toggleAttribute('data-elegida', otra.getAttribute('data-manzana') === manzana);
  }
  // The sentence is always the same: emptied first, a screen reader says it on every change.
  if (!anuncio) return;
  anuncio.textContent = '';
  setTimeout(() => (anuncio.textContent = CLAVE.cambio), 50);
});
