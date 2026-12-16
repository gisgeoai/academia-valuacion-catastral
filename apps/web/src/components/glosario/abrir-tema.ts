/**
 * Glossary topics fold under their own heading (scroll budget, DESIGN.md section 6). Each h3 holds a
 * button with aria-expanded that shows or hides the topic's terms (WAI-ARIA disclosure pattern), so
 * the heading keeps its level for screen readers. Only one topic is open at a time (maintainer,
 * session 16): opening one closes the others, and the heading the reader clicked stays where it was.
 * The terms are `hidden="until-found"`: the browser's find-in-page can still reach them and opens the
 * topic (beforematch). A link to a term (/glosario/#indiviso) or to a topic (#tema-2) opens that topic.
 * Loaded as an external module (ADR-10).
 */

const SECCIONES = [...document.querySelectorAll('section.glosario-tema')];

function botonDe(seccion: Element): HTMLButtonElement | null {
  return seccion.querySelector<HTMLButtonElement>('.glosario-tema-boton');
}

function estaAbierto(seccion: Element): boolean {
  return botonDe(seccion)?.getAttribute('aria-expanded') === 'true';
}

function plegar(seccion: Element, abierto: boolean): void {
  const boton = botonDe(seccion);
  const contenido = seccion.querySelector<HTMLElement>('.glosario-tema-contenido');
  if (boton === null || contenido === null) return;
  boton.setAttribute('aria-expanded', String(abierto));
  if (abierto) contenido.removeAttribute('hidden');
  else contenido.setAttribute('hidden', 'until-found');
}

/** Opens one topic and closes the rest, or closes it. */
export function abrirTema(seccion: Element, abierto = true): void {
  if (abierto) for (const otra of SECCIONES) if (otra !== seccion) plegar(otra, false);
  plegar(seccion, abierto);
}

function abrirDestino(): void {
  const id = decodeURIComponent(window.location.hash.slice(1));
  if (id === '') return;
  const destino = document.getElementById(id);
  const seccion = destino?.closest('section.glosario-tema');
  if (!destino || !seccion) return;
  abrirTema(seccion);
  destino.scrollIntoView({ block: 'start' });
}

for (const seccion of SECCIONES) {
  const boton = botonDe(seccion);
  boton?.addEventListener('click', () => {
    // Closing a long topic above would pull this heading up: keep it under the reader's pointer.
    const antes = boton.getBoundingClientRect().top;
    abrirTema(seccion, !estaAbierto(seccion));
    const despues = boton.getBoundingClientRect().top;
    if (despues !== antes) window.scrollBy({ top: despues - antes, behavior: 'instant' });
  });
  seccion.querySelector('.glosario-tema-contenido')?.addEventListener('beforematch', () => abrirTema(seccion));
}

abrirDestino();
window.addEventListener('hashchange', abrirDestino);
