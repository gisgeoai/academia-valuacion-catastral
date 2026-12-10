/**
 * Completes the block sketch when step 1 is right: the stylesheet shows the area, the bands and the
 * codes under [data-ubicado], and the drawing takes its complete text alternative. aria-describedby
 * reads hidden text too, so it must name only the active description. External module (ADR-10).
 */

import { EVENTO_UBICADO } from './evento-ubicado.ts';

document.addEventListener(EVENTO_UBICADO, () => {
  const croquis = document.querySelector<HTMLElement>('[data-croquis]');
  croquis?.setAttribute('data-ubicado', '');
  croquis?.querySelector('[data-dibujo]')?.setAttribute('aria-describedby', 'croquis-desc-despues');
});
