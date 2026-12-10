/**
 * Keeps the position filter of the case list in the URL (?posicion=<slug>) so it travels between
 * pages, survives a reload and the browser's back button. Loaded as an external module (ADR-10).
 *
 * - On the list, the CSS :has() filter works without this script; here the chosen radio is read from
 *   and written to the URL, and every case link carries it. After a change, the heading of the chosen
 *   screen and its first case are brought into view (scroll budget, DESIGN.md section 6).
 * - On a case page, both versions of previous / next are already in the HTML (CasosVecinos.astro);
 *   this only shows the one of the case's own position when the URL asks for it.
 * Nothing is computed here: every link and label was written at build time.
 */

const PARAMETRO = 'posicion';

/** The URL of the page with the filter set, or without the parameter for «Todas». */
export function conPosicion(url: string, posicion: string | null): string {
  const u = new URL(url, window.location.href);
  if (posicion === null) u.searchParams.delete(PARAMETRO);
  else u.searchParams.set(PARAMETRO, posicion);
  return u.pathname + u.search + u.hash;
}

function posicionPedida(): string | null {
  return new URLSearchParams(window.location.search).get(PARAMETRO);
}

const MARGEN = 16;

/**
 * Scroll budget (DESIGN.md section 6): after choosing a filter, its heading and first case come into
 * view by themselves, moving the page the least, and not at all if they already show. If both do not
 * fit, the case wins. Respects prefers-reduced-motion.
 */
function mostrarResultado(posicion: string | null): void {
  const bloque = document.querySelector<HTMLElement>(`.resultado-filtro[data-resultado="${CSS.escape(posicion ?? 'todas')}"]`);
  const primero = document.querySelector<HTMLElement>(
    posicion === null ? '.lista-casos li' : `.lista-casos li[data-posicion="${CSS.escape(posicion)}"]`,
  );
  if (bloque === null || primero === null) return;
  const arriba = bloque.getBoundingClientRect().top;
  const abajo = primero.getBoundingClientRect().bottom;
  const alto = window.innerHeight;
  let mover = 0;
  if (abajo - arriba + 2 * MARGEN > alto) mover = abajo - alto + MARGEN; // they do not fit: the case wins
  else if (arriba < 0) mover = arriba - MARGEN;
  else if (abajo > alto) mover = abajo - alto + MARGEN;
  if (mover === 0) return;
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollBy({ top: mover, behavior: reducido ? 'auto' : 'smooth' });
}

function sincronizarLista(filtro: HTMLFieldSetElement): void {
  const radios = [...filtro.querySelectorAll<HTMLInputElement>('input[type="radio"][data-posicion]')];
  const todas = filtro.querySelector<HTMLInputElement>('#filtro-todas');
  const enlaces = [...document.querySelectorAll<HTMLAnchorElement>('.lista-casos a')];

  const aplicar = (posicion: string | null) => {
    for (const a of enlaces) a.href = conPosicion(a.getAttribute('href') ?? '', posicion);
    const actual = window.location.pathname + window.location.search + window.location.hash;
    const nueva = conPosicion(actual, posicion);
    if (nueva !== actual) history.replaceState(history.state, '', nueva);
  };

  const pedida = posicionPedida();
  const radio = radios.find((r) => r.dataset.posicion === pedida);
  if (radio) radio.checked = true;
  else if (todas) todas.checked = true; // no parameter, or one that is not a position with cases
  aplicar(radio ? pedida : null);

  filtro.addEventListener('change', () => {
    const posicion = radios.find((r) => r.checked)?.dataset.posicion ?? null;
    aplicar(posicion);
    mostrarResultado(posicion);
  });
}

function sincronizarCaso(): void {
  const pedida = posicionPedida();
  const conFiltro = document.querySelector<HTMLElement>(`[data-vecinos="posicion"][data-posicion="${CSS.escape(pedida ?? '')}"]`);
  if (pedida === null || conFiltro === null) return; // another position, or none: «Todas», as built
  conFiltro.hidden = false;
  const todas = document.querySelector<HTMLElement>('[data-vecinos="todas"]');
  if (todas) todas.hidden = true;
  const volver = document.querySelector<HTMLAnchorElement>(`.volver a[data-posicion="${CSS.escape(pedida)}"]`);
  if (volver?.dataset.hrefFiltro) volver.href = volver.dataset.hrefFiltro;
}

const filtro = document.querySelector<HTMLFieldSetElement>('.filtro-casos');
if (filtro) sincronizarLista(filtro);
else sincronizarCaso();
