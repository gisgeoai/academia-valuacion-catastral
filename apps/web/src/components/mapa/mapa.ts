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

for (const raiz of document.querySelectorAll<HTMLElement>('[data-mapa]')) {
  const lista = raiz.querySelector<HTMLSelectElement>('[data-mapa-lista]');
  lista?.addEventListener('change', () => elegir(raiz, lista.value));
  raiz.querySelector('svg')?.addEventListener('click', (e) => {
    const codigo = (e.target as Element).closest<SVGPathElement>('[data-municipio]')?.dataset.municipio;
    if (codigo) elegir(raiz, codigo);
  });
}
