/**
 * The glossary search box: suggestions from the first letter, as an ARIA 1.2 combobox with a listbox
 * (WCAG 2.2: 4.1.2 name and role, 2.1.1 keyboard, 4.1.3 status messages). Arrow keys move through the
 * suggestions, Enter opens the chosen term, Escape closes the list and a second Escape clears the box.
 * Approved mockup: up to 5 suggestions below 768 px and 8 from there; the count line («22 términos
 * coinciden; se muestran 5.») sits above the list, outside it; each option shows the term, with the
 * matching letters marked, and its topic below. The typed text only ever enters the page as text
 * (textContent and <mark> nodes, never innerHTML) and the page moves only to the id of a listed term.
 * The terms are read from the page itself. Without JavaScript the box stays hidden. External module (ADR-10).
 */

import { buscar, textoConteo, tramoCoincidente, type TerminoBuscable } from '../../lib/buscar-terminos.ts';

const raiz = document.querySelector<HTMLElement>('[data-buscador]');
const campo = raiz?.querySelector<HTMLInputElement>('input[role="combobox"]') ?? null;
const lista = raiz?.querySelector<HTMLUListElement>('[role="listbox"]') ?? null;
const estado = raiz?.querySelector<HTMLElement>('[role="status"]') ?? null;
const ANCHO = window.matchMedia('(min-width: 768px)');

function terminosDeLaPagina(): readonly TerminoBuscable[] {
  return [...document.querySelectorAll<HTMLElement>('.glosario-termino dt[id]')].map((dt) => ({
    id: dt.id,
    termino: dt.textContent?.trim() ?? '',
    tema: dt.closest<HTMLElement>('section.glosario-tema')?.dataset.tema ?? '',
    sencillo: dt.nextElementSibling?.querySelector('p')?.textContent ?? '',
  }));
}

/** The term's name with the matching part inside a <mark>, built as nodes. */
function nombreMarcado(termino: string, consulta: string): Node[] {
  const tramo = tramoCoincidente(termino, consulta);
  if (tramo === null) return [document.createTextNode(termino)];
  const marca = document.createElement('mark');
  marca.textContent = termino.slice(tramo[0], tramo[1]);
  return [document.createTextNode(termino.slice(0, tramo[0])), marca, document.createTextNode(termino.slice(tramo[1]))];
}

if (raiz && campo && lista && estado) {
  // The glossary's terms come first; the construction typologies of the special section follow.
  const todosLosTerminos = terminosDeLaPagina();
  const esTipologia = (t: TerminoBuscable) => t.id.startsWith('tipologia-');
  const terminos = todosLosTerminos.filter((t) => !esTipologia(t));
  const tipologias = todosLosTerminos.filter(esTipologia);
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
    const todos = [...buscar(terminos, campo.value), ...buscar(tipologias, campo.value)];
    sugeridos = todos.slice(0, ANCHO.matches ? 8 : 5);
    lista.replaceChildren(
      ...sugeridos.map((t, i) => {
        const li = document.createElement('li');
        li.id = `sugerencia-${t.id}`;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', 'false');
        const nombre = document.createElement('span');
        nombre.className = 'glosario-sugerencia-nombre';
        nombre.append(...nombreMarcado(t.termino, campo.value));
        const tema = document.createElement('span');
        tema.className = 'glosario-sugerencia-tema';
        tema.textContent = t.tema;
        // A term with an icon (the construction typologies) shows it in its suggestion too: a drawing
        // of what it is, cloned from the page, never built from the typed text.
        const icono = document.getElementById(t.id)?.querySelector('svg.icono');
        if (icono) {
          li.classList.add('con-icono');
          li.append(icono.cloneNode(true));
        }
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
    estado.textContent = textoConteo(todos.length, sugeridos.length);
    lista.hidden = sugeridos.length === 0;
    campo.setAttribute('aria-expanded', String(sugeridos.length > 0));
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
