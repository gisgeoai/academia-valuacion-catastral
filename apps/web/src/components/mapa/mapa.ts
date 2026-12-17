/**
 * Behavior of the State of Mexico map (MapaEstado.astro). Shows the panel of the chosen
 * municipality and marks its outline; the panels and the figures are already in the page, so
 * nothing is computed or formatted here. Loaded as an external module (ADR-10).
 */

interface Caja {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Whether two boxes overlap (touching edges do not count). */
export function seCruzan(a: Caja, b: Caja): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** Points spread over a box (corners, edges and inside), to test what a name actually covers. */
export function puntosDe(caja: Caja, columnas = 8, filas = 3): { x: number; y: number }[] {
  const puntos = [];
  for (let i = 0; i <= columnas; i++) {
    for (let j = 0; j <= filas; j++) puntos.push({ x: caja.x + (caja.width * i) / columnas, y: caja.y + (caja.height * j) / filas });
  }
  return puntos;
}

/**
 * Whether a name, drawn as SVG text, covers the chosen municipality: their boxes cross and some point of
 * the name falls on the municipality's fill or outline (a box alone would hide names beside a concave one).
 */
function tapa(texto: SVGTextElement, municipio: SVGPathElement): boolean {
  const caja = texto.getBBox();
  if (caja.width === 0 || !seCruzan(caja, municipio.getBBox())) return false;
  const svg = municipio.ownerSVGElement;
  if (!svg) return true;
  const punto = svg.createSVGPoint();
  return puntosDe(caja).some(({ x, y }) => {
    punto.x = x;
    punto.y = y;
    return municipio.isPointInFill(punto) || municipio.isPointInStroke(punto);
  });
}

export function elegir(raiz: HTMLElement, codigo: string): void {
  for (const ficha of raiz.querySelectorAll<HTMLElement>('[data-ficha]')) ficha.hidden = ficha.dataset.ficha !== codigo;
  for (const path of raiz.querySelectorAll<SVGPathElement>('[data-municipio]')) {
    const elegido = path.dataset.municipio === codigo;
    path.classList.toggle('mapa-elegido', elegido);
    // Drawn last, so the neighbors do not cover its outline: the smallest municipalities need it.
    if (elegido) path.parentNode?.append(path);
  }
  // «Estado de México» and the name of a neighbour step aside when they would cover the chosen
  // municipality; the panel names it, and the map's description names the neighbours.
  const elegido = raiz.querySelector<SVGPathElement>('.mapa-elegido');
  const nombre = raiz.querySelector<SVGGElement>('.mapa-estado-nombre');
  if (nombre) {
    const texto = [...nombre.querySelectorAll<SVGTextElement>('text')].find((t) => t.getBBox().width > 0);
    nombre.classList.toggle('apartado', !!elegido && !!texto && tapa(texto, elegido));
  }
  for (const vecino of raiz.querySelectorAll<SVGTextElement>('.mapa-vecinos-nombres text')) {
    vecino.classList.toggle('apartado', !!elegido && tapa(vecino, elegido));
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

/**
 * The names on the map are SVG text, so they shrink with the drawing. Its scale (drawn width over
 * the width of the viewBox) goes into --mapa-escala and the stylesheet divides the size by it, so a
 * name reads at the same size on any screen. Without JS the stylesheet keeps a size per breakpoint.
 */
export function escala(anchoDibujado: number, anchoDelDibujo: number): number {
  return anchoDibujado > 0 && anchoDelDibujo > 0 ? anchoDibujado / anchoDelDibujo : 1;
}

if (typeof document !== 'undefined') {
  for (const svg of document.querySelectorAll<SVGSVGElement>('.mapa-svg')) {
    const ajustar = (): void => {
      svg.style.setProperty('--mapa-escala', escala(svg.getBoundingClientRect().width, svg.viewBox.baseVal.width).toFixed(4));
      svg.dataset.escala = '';
    };
    ajustar();
    new ResizeObserver(ajustar).observe(svg);
  }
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
