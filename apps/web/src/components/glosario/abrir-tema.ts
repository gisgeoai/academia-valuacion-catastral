/**
 * Glossary topics fold under their own heading (scroll budget, DESIGN.md section 6). Each h2 holds a
 * button with aria-expanded that shows or hides the topic's terms (WAI-ARIA disclosure pattern), so
 * the heading keeps its level for screen readers. The terms are `hidden="until-found"`: the browser's
 * find-in-page can still reach them and opens the topic (beforematch). A link to a term
 * (/glosario/#indiviso) or to a topic (#tema-2) opens that topic. Loaded as an external module (ADR-10).
 */

function botonDe(seccion: Element): HTMLButtonElement | null {
  return seccion.querySelector<HTMLButtonElement>('.glosario-tema-boton');
}

function contenidoDe(seccion: Element): HTMLElement | null {
  return seccion.querySelector<HTMLElement>('.glosario-tema-contenido');
}

export function abrirTema(seccion: Element, abierto = true): void {
  const boton = botonDe(seccion);
  const contenido = contenidoDe(seccion);
  if (boton === null || contenido === null) return;
  boton.setAttribute('aria-expanded', String(abierto));
  if (abierto) contenido.removeAttribute('hidden');
  else contenido.setAttribute('hidden', 'until-found');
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

for (const seccion of document.querySelectorAll('section.glosario-tema')) {
  botonDe(seccion)?.addEventListener('click', (e) => {
    const abierto = (e.currentTarget as HTMLElement).getAttribute('aria-expanded') === 'true';
    abrirTema(seccion, !abierto);
  });
  contenidoDe(seccion)?.addEventListener('beforematch', () => abrirTema(seccion));
}

abrirDestino();
window.addEventListener('hashchange', abrirDestino);
