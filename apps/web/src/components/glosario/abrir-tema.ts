/**
 * The glossary topics are closed <details> on arrival (scroll budget, DESIGN.md section 6). A link to
 * a term (/glosario/#indiviso) or to a topic (#tema-2) must still land on visible text, so this opens
 * the topic that holds the target and scrolls to it. Loaded as an external module (ADR-10).
 */

function abrirDestino(): void {
  const id = decodeURIComponent(window.location.hash.slice(1));
  if (id === '') return;
  const destino = document.getElementById(id);
  if (destino === null) return;
  const tema =
    destino.closest<HTMLDetailsElement>('details.glosario-tema') ??
    destino.closest('section')?.querySelector<HTMLDetailsElement>('details.glosario-tema') ??
    null;
  if (tema === null) return;
  if (!tema.open) tema.open = true;
  destino.scrollIntoView({ block: 'start' });
}

abrirDestino();
window.addEventListener('hashchange', abrirDestino);
