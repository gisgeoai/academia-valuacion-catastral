/**
 * logro-paso (DESIGN.md section 9): the result of a solved step. An animated check, a short praise, what
 * the student now knows, the answer with its seal (children), and the next action.
 *
 * The block is a polite live region and takes the focus when it appears (the parent does it), so a
 * screen reader reads it once, in order. The animation is CSS only, under a second, and off with
 * `prefers-reduced-motion`; nothing covers or delays the text.
 */

import { useState, type ReactNode, type Ref } from 'react';

import { LOGRO } from '../../content/simulador/logro.ts';
import { elegirElogio } from './elogio.ts';
import type { Logro as ComoSeResolvio } from './maquina.ts';

/** Where to go next: a step of this case, or the next case of the list. */
export type Siguiente = { readonly tipo: 'paso'; readonly href: string; readonly texto: string } | { readonly tipo: 'caso' };

interface Props {
  /** The case and the step, to choose the praise. */
  readonly clave: string;
  readonly paso: 1 | 2 | 3;
  readonly logro: ComoSeResolvio;
  readonly avance: string;
  readonly siguiente: Siguiente;
  readonly children: ReactNode;
  readonly ref?: Ref<HTMLDivElement>;
}

interface Destino {
  readonly href: string;
  readonly texto: string;
  /** The key of the next case, kept on one line. */
  readonly clave?: string;
  /** What the next case teaches, as its link on the page says it. */
  readonly titulo?: string;
}

/**
 * The next case, taken from the «Caso siguiente» link the page already shows (CasosVecinos, the
 * version that matches the filter in the URL), so that the order and the filter are the page's own.
 * At the end of the list, the list itself.
 */
function siguienteCaso(): Destino {
  const enlace = document.querySelector<HTMLAnchorElement>('nav.casos-vecinos:not([hidden]) a[rel="next"]');
  const clave = enlace?.querySelector('.vecino-clave')?.textContent?.trim();
  const titulo = enlace?.querySelector('.vecino-titulo')?.textContent?.trim();
  const href = enlace?.getAttribute('href');
  if (href == null || clave === undefined || clave === '') return { href: '/simulador/', texto: LOGRO.otroCaso };
  return titulo ? { href, texto: LOGRO.siguienteCaso, clave, titulo } : { href, texto: LOGRO.siguienteCaso, clave };
}

export function Logro({ clave, paso, logro, avance, siguiente, children, ref }: Props) {
  // Read once, when the step is solved: the page does not change its neighbours afterwards.
  const [destino] = useState<Destino>(() => (siguiente.tipo === 'paso' ? siguiente : siguienteCaso()));
  return (
    <div className="resultado logro" role="status" tabIndex={-1} ref={ref} data-logro={logro}>
      <div className="logro-cabeza">
        <svg className="logro-insignia" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
          <circle cx="16" cy="16" r="14" pathLength={1} />
          <path d="M9.5 16.5l4.5 4.5 8.5-9" pathLength={1} />
        </svg>
        <div>
          <p className="logro-elogio">{elegirElogio(clave, paso, logro)}</p>
          <p className="logro-avance">{avance}</p>
          {logro === 'con-ayuda' ? <p className="logro-avance">{LOGRO.invitacion}</p> : null}
        </div>
      </div>
      {children}
      <p className="logro-siguiente">
        {/* The next case is the only action left on the page: then it is the primary one. */}
        <a className={siguiente.tipo === 'caso' ? 'boton-primario' : undefined} href={destino.href}>
          <span>{destino.texto}</span>
          {destino.titulo === undefined ? null : <span className="logro-titulo-caso">{destino.titulo}</span>}
          {destino.clave === undefined ? null : (
            <>
              {' '}
              <span className="clave sin-corte">{destino.clave}</span>
            </>
          )}
        </a>
      </p>
    </div>
  );
}
