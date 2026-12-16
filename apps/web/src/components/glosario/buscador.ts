/**
 * The glossary search box: suggestions from the first letter, as an ARIA 1.2 combobox with a listbox
 * (WCAG 2.2: 4.1.2 name and role, 2.1.1 keyboard, 4.1.3 status messages). Arrow keys move through the
 * suggestions, Enter opens the chosen term, Escape closes the list and a second Escape clears the box.
 * The terms are read from the page itself, so nothing is duplicated. Without JavaScript the box stays
 * hidden and the topics still open by hand. Loaded as an external module (ADR-10).
 */

import { sugerir, type TerminoBuscable } from '../../lib/buscar-terminos.ts';

const raiz = document.querySelector<HTMLElement>('[data-buscador]');
const campo = raiz?.querySelector<HTMLInputElement>('input[role="combobox"]') ?? null;
const lista = raiz?.querySelector<HTMLUListElement>('[role="listbox"]') ?? null;
const estado = raiz?.querySelector<HTMLElement>('[role="status"]') ?? null;

function terminosDeLaPagina(): readonly TerminoBuscable[] {
  return [...document.querySelectorAll<HTMLElement>('.glosario-termino dt[id]')].map((dt) => ({
    id: dt.id,
    termino: dt.textContent?.trim() ?? '',
    tema: dt.closest('section')?.querySelector('h2')?.textContent?.trim() ?? '',
    sencillo: dt.nextElementSibling?.querySelector('p')?.textContent ?? '',
  }));
}

if (raiz && campo && lista && estado) {
  const terminos = terminosDeLaPagina();
  let sugeridos: readonly TerminoBuscable[] = [];
  let activa = -1;

  const cerrar = (): void => {
    lista.hidden = true;
    campo.setAttribute('aria-expanded', 'false');
    campo.removeAttribute('aria-activedescendant');
    activa = -1;
  };

  const marcar = (i: number): void => {
    activa = i;
    lista.querySelectorAll('[role="option"]').forEach((op, k) => op.setAttribute('aria-selected', String(k === i)));
    if (i < 0) {
      campo.removeAttribute('aria-activedescendant');
      return;
    }
    const op = lista.children[i] as HTMLElement;
    campo.setAttribute('aria-activedescendant', op.id);
    op.scrollIntoView({ block: 'nearest' });
  };

  const ir = (t: TerminoBuscable): void => {
    cerrar();
    campo.value = t.termino;
    estado.textContent = '';
    if (window.location.hash === `#${t.id}`) window.dispatchEvent(new HashChangeEvent('hashchange'));
    else window.location.hash = t.id;
    const dt = document.getElementById(t.id);
    if (dt) {
      dt.tabIndex = -1;
      dt.focus({ preventScroll: true });
    }
  };

  const dibujar = (): void => {
    sugeridos = sugerir(terminos, campo.value);
    lista.replaceChildren(
      ...sugeridos.map((t, i) => {
        const li = document.createElement('li');
        li.id = `sugerencia-${t.id}`;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', 'false');
        const nombre = document.createElement('span');
        nombre.textContent = t.termino;
        const tema = document.createElement('span');
        tema.className = 'glosario-sugerencia-tema';
        tema.textContent = t.tema;
        li.append(nombre, tema);
        // mousedown, not click: the box keeps the focus, so the list is not closed by blur first.
        li.addEventListener('mousedown', (e) => {
          e.preventDefault();
          ir(sugeridos[i]!);
        });
        return li;
      }),
    );
    if (campo.value.trim() === '') {
      cerrar();
      estado.textContent = '';
      return;
    }
    const n = sugeridos.length;
    estado.textContent =
      n === 0 ? `Ningún término contiene «${campo.value.trim()}».` : n === 1 ? '1 término sugerido.' : `${n} términos sugeridos.`;
    lista.hidden = n === 0;
    campo.setAttribute('aria-expanded', String(n > 0));
    marcar(-1);
  };

  campo.addEventListener('input', dibujar);
  campo.addEventListener('keydown', (e) => {
    const abierta = !lista.hidden && sugeridos.length > 0;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!abierta) dibujar();
      if (sugeridos.length > 0) marcar((activa + 1) % sugeridos.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (abierta) marcar(activa <= 0 ? sugeridos.length - 1 : activa - 1);
    } else if (e.key === 'Enter') {
      if (abierta) {
        e.preventDefault();
        ir(sugeridos[Math.max(activa, 0)]!);
      }
    } else if (e.key === 'Escape') {
      if (abierta) {
        e.preventDefault();
        cerrar();
      } else if (campo.value !== '') {
        e.preventDefault();
        campo.value = '';
        estado.textContent = '';
      }
    }
  });
  campo.addEventListener('blur', cerrar);
  raiz.hidden = false;
}
