/**
 * Keeps the block drawing in view while the student acts on it (DESIGN.md section 6, scroll budget):
 * opening a part of the key, choosing another block or turning a layer on or off. Where the drawing
 * sits beside the controls, or stays at the top of the screen (croquis.css), it is already in view and
 * nothing moves; otherwise the page moves just enough to show it whole, without motion if the reader
 * asks for less. External module (ADR-10).
 */

const croquis = document.querySelector<HTMLElement>('[data-croquis]');
const dibujo = croquis?.querySelector<SVGSVGElement>('[data-dibujo]');
const controles = croquis?.querySelector<HTMLElement>('.croquis-controles');
const quieto = window.matchMedia('(prefers-reduced-motion: reduce)');

function verDibujo(): void {
  if (!dibujo) return;
  const caja = dibujo.getBoundingClientRect();
  const alto = window.innerHeight;
  if (caja.top >= 0 && caja.bottom <= alto) return;
  // Taller than the screen: its top goes first. Otherwise the least movement that shows it whole.
  const mover = caja.top < 0 || caja.height > alto ? caja.top : caja.bottom - alto;
  window.scrollBy({ top: mover, behavior: quieto.matches ? 'auto' : 'smooth' });
}

// <details> does not bubble its toggle, so it is caught on the way down; closing a part does nothing.
controles?.addEventListener(
  'toggle',
  (e) => {
    if ((e.target as HTMLDetailsElement).open) verDibujo();
  },
  true,
);
controles?.addEventListener('change', verDibujo);

// On a narrow screen the drawing stays at the top and the controls pass beneath it: a control that
// takes the focus under the drawing moves down into view, so the focus is never hidden (WCAG 2.4.11).
const lienzo = croquis?.querySelector<HTMLElement>('.croquis-lienzo');
controles?.addEventListener('focusin', (e) => {
  if (!lienzo || getComputedStyle(lienzo).position !== 'sticky') return;
  const tapa = lienzo.getBoundingClientRect();
  const caja = (e.target as HTMLElement).getBoundingClientRect();
  const debajo = caja.left < tapa.right && caja.right > tapa.left && caja.top < tapa.bottom && caja.bottom > tapa.top;
  if (debajo) window.scrollBy({ top: caja.top - tapa.bottom - 8 });
});
