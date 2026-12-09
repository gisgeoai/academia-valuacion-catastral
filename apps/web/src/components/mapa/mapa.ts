/**
 * Behavior of the State of Mexico map (MapaEstado.astro). Shows the panel of the chosen
 * municipality and marks its outline; the panels and the figures are already in the page, so
 * nothing is computed or formatted here. Loaded as an external module (ADR-10).
 */

export function elegir(raiz: HTMLElement, codigo: string): void {
  for (const ficha of raiz.querySelectorAll<HTMLElement>('[data-ficha]')) ficha.hidden = ficha.dataset.ficha !== codigo;
  for (const path of raiz.querySelectorAll<SVGPathElement>('[data-municipio]')) {
    path.classList.toggle('mapa-elegido', path.dataset.municipio === codigo);
  }
  const vacio = raiz.querySelector<HTMLElement>('[data-mapa-vacio]');
  if (vacio) vacio.hidden = codigo !== '';
  const lista = raiz.querySelector<HTMLSelectElement>('[data-mapa-lista]');
  if (lista && lista.value !== codigo) lista.value = codigo;
}

/**
 * After a click on the map, brings the municipality's panel into view and moves the focus to it,
 * so the reader does not have to scroll to find it. On a wide screen the panel is already beside the
 * map and nothing moves ('nearest'). The motion respects prefers-reduced-motion. Only for the map:
 * a keyboard user choosing in the list keeps the focus in the list.
 */
export function llevarALaFicha(raiz: HTMLElement, codigo: string): void {
  const ficha = raiz.querySelector<HTMLElement>(`[data-ficha="${codigo}"]`);
  if (!ficha) return;
  const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  ficha.scrollIntoView({ behavior: sinMovimiento ? 'auto' : 'smooth', block: 'nearest' });
  ficha.focus({ preventScroll: true });
}

for (const raiz of document.querySelectorAll<HTMLElement>('[data-mapa]')) {
  const lista = raiz.querySelector<HTMLSelectElement>('[data-mapa-lista]');
  lista?.addEventListener('change', () => elegir(raiz, lista.value));
  raiz.querySelector('svg')?.addEventListener('click', (e) => {
    const codigo = (e.target as Element).closest<SVGPathElement>('[data-municipio]')?.dataset.municipio;
    if (codigo) {
      elegir(raiz, codigo);
      llevarALaFicha(raiz, codigo);
    }
  });
}
