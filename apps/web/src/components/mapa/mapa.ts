/**
 * Behavior of the State of Mexico map (MapaEstado.astro). Shows the panel of the chosen
 * municipality and marks its outline; the panels and the figures are already in the page, so
 * nothing is computed or formatted here. Loaded as an external module (ADR-10).
 */

export function elegir(raiz: HTMLElement, codigo: string): void {
  for (const ficha of raiz.querySelectorAll<HTMLElement>('[data-ficha]')) ficha.hidden = ficha.dataset.ficha !== codigo;
  for (const path of raiz.querySelectorAll<SVGPathElement>('[data-municipio]')) {
    const elegido = path.dataset.municipio === codigo;
    path.classList.toggle('mapa-elegido', elegido);
    // Drawn last, so the neighbors do not cover its outline: the smallest municipalities need it.
    if (elegido) path.parentNode?.append(path);
  }
  const vacio = raiz.querySelector<HTMLElement>('[data-mapa-vacio]');
  if (vacio) vacio.hidden = codigo !== '';
  const lista = raiz.querySelector<HTMLSelectElement>('[data-mapa-lista]');
  if (lista && lista.value !== codigo) lista.value = codigo;
}

/**
 * How far to scroll so that a block [top, bottom] (viewport coordinates) is completely visible, with a
 * margin. 0 when it already is; null when it is taller than the viewport and cannot fit.
 */
export function desplazamiento(top: number, bottom: number, alto: number, margen: number): number | null {
  if (bottom - top + 2 * margen > alto) return null;
  if (top < margen) return top - margen;
  if (bottom > alto - margen) return bottom - alto + margen;
  return 0;
}

const MARGEN = 8;

/**
 * After a choice, in the list or on the map, brings the list, the whole map and the panel into view
 * together, so nobody scrolls to find the answer (scroll budget, DESIGN.md section 6). If they do not
 * fit (zoomed text, very short screens) the panel comes first. Nothing moves when all is visible. The
 * motion respects prefers-reduced-motion.
 */
export function mostrarEleccion(raiz: HTMLElement, codigo: string): void {
  const ficha = raiz.querySelector<HTMLElement>(`[data-ficha="${codigo}"]`);
  const control = raiz.querySelector<HTMLElement>('[data-mapa-control]');
  const mapa = raiz.querySelector('.mapa-svg');
  if (!ficha || !control || !mapa) return;
  const f = ficha.getBoundingClientRect();
  const arriba = Math.min(control.getBoundingClientRect().top, f.top);
  const abajo = Math.max(f.bottom, mapa.getBoundingClientRect().bottom);
  const alto = document.documentElement.clientHeight;
  const top = desplazamiento(arriba, abajo, alto, MARGEN) ?? desplazamiento(f.top, f.bottom, alto, MARGEN) ?? f.top - MARGEN;
  if (top === 0) return;
  const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollBy({ top, behavior: sinMovimiento ? 'auto' : 'smooth' });
}

if (typeof document !== 'undefined') {
  for (const raiz of document.querySelectorAll<HTMLElement>('[data-mapa]')) {
    const lista = raiz.querySelector<HTMLSelectElement>('[data-mapa-lista]');
    // Choosing in the list keeps the focus in the list: a keyboard user may go on to the next one.
    lista?.addEventListener('change', () => {
      elegir(raiz, lista.value);
      mostrarEleccion(raiz, lista.value);
    });
    raiz.querySelector('.mapa-svg')?.addEventListener('click', (e) => {
      const codigo = (e.target as Element).closest<SVGPathElement>('[data-municipio]')?.dataset.municipio;
      if (!codigo) return;
      elegir(raiz, codigo);
      mostrarEleccion(raiz, codigo);
      raiz.querySelector<HTMLElement>(`[data-ficha="${codigo}"]`)?.focus({ preventScroll: true });
    });
  }
}
