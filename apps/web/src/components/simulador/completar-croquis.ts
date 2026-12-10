/**
 * Completes the block sketch when step 1 is right, and hides the answer again when the step is
 * restarted: the stylesheet shows the area, the bands and the codes under [data-ubicado], and the
 * drawing takes the matching text alternative. aria-describedby reads hidden text too, so it must name
 * only the active description. External module (ADR-10).
 */

import { EVENTO_UBICADO } from './evento-ubicado.ts';

document.addEventListener(EVENTO_UBICADO, (e) => {
  const ubicado = (e as CustomEvent<boolean>).detail;
  const croquis = document.querySelector<HTMLElement>('[data-croquis]');
  croquis?.toggleAttribute('data-ubicado', ubicado);
  // After step 1, the description says which layers are on too (capas-croquis.ts keeps it current).
  const despues = croquis?.querySelector('#croquis-capas') ? 'croquis-desc-despues croquis-capas' : 'croquis-desc-despues';
  croquis?.querySelector('[data-dibujo]')?.setAttribute('aria-describedby', ubicado ? despues : 'croquis-desc-antes');
});
