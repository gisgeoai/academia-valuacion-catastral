/**
 * The A–Z index of the glossary. Without JavaScript each letter is a link to the first term with that
 * letter. With it, a letter is a toggle (role=button, aria-expanded) that shows below the row the
 * terms that start with it, each a link to the term, and announces how many there are. Only one
 * letter is open at a time. The list is built from the page itself. Loaded as an external module (ADR-10).
 */

import { letraDe } from '../../lib/buscar-terminos.ts';

const panel = document.querySelector<HTMLElement>('#indice-az-panel');
const conteo = panel?.querySelector<HTMLElement>('.indice-az-conteo') ?? null;
const lista = panel?.querySelector<HTMLUListElement>('.indice-az-lista') ?? null;
const letras = [...document.querySelectorAll<HTMLAnchorElement>('.letra-az')];

function terminosCon(letra: string): { id: string; nombre: string }[] {
  return [...document.querySelectorAll<HTMLElement>('.glosario-temas .glosario-termino dt[id]')]
    .map((dt) => ({ id: dt.id, nombre: dt.textContent?.trim() ?? '' }))
    .filter((t) => letraDe(t.nombre) === letra)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es-MX', { sensitivity: 'base' }));
}

function cerrar(): void {
  if (!panel) return;
  panel.hidden = true;
  for (const a of letras) a.setAttribute('aria-expanded', 'false');
}

function abrir(a: HTMLAnchorElement): void {
  if (!panel || !conteo || !lista) return;
  const letra = a.dataset.letra ?? '';
  const terminos = terminosCon(letra);
  lista.replaceChildren(
    ...terminos.map((t) => {
      const li = document.createElement('li');
      const enlace = document.createElement('a');
      enlace.href = `#${t.id}`;
      enlace.textContent = t.nombre;
      enlace.addEventListener('click', cerrar);
      li.append(enlace);
      return li;
    }),
  );
  for (const otra of letras) otra.setAttribute('aria-expanded', String(otra === a));
  conteo.textContent = terminos.length === 1 ? `1 término empieza con ${letra}.` : `${terminos.length} términos empiezan con ${letra}.`;
  panel.hidden = false;
}

if (panel && conteo && lista) {
  for (const a of letras) {
    a.setAttribute('role', 'button');
    a.setAttribute('aria-expanded', 'false');
    a.setAttribute('aria-controls', panel.id);
    const alternar = (e: Event): void => {
      e.preventDefault();
      if (a.getAttribute('aria-expanded') === 'true') cerrar();
      else abrir(a);
    };
    a.addEventListener('click', alternar);
    // A role=button answers to Space as well as Enter.
    a.addEventListener('keydown', (e) => {
      if (e.key === ' ') alternar(e);
      if (e.key === 'Escape') cerrar();
    });
  }
}
