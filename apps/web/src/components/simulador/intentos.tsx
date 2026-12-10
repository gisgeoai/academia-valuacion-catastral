/** What every step shares about attempts: the marks of an option, the reveal and the restart button. */

import { useEffect, useRef, type RefObject } from 'react';

import { INTENTOS } from '../../content/simulador/intentos.ts';
import type { RespuestaExplicada } from '../../content/simulador/ubicar.ts';
import { IconoSvg, Regla } from './piezas.tsx';

/**
 * The class of an option with its mark; `correcta` is undefined while the option has not been checked.
 * `revelada` marks the right option once the student asked to see it; the student's own mark wins.
 */
export function claseOpcion(correcta: boolean | undefined, revelada = false): string {
  if (correcta === undefined) return revelada ? 'opcion opcion-revelada' : 'opcion';
  return correcta ? 'opcion opcion-correcta' : 'opcion opcion-incorrecta';
}

/** Inside the label, so a screen reader says it with the option; sign and word, never color alone. */
export function Marca({ correcta, revelada = false }: { correcta: boolean | undefined; revelada?: boolean }) {
  if (correcta === undefined) {
    if (!revelada) return null;
    return (
      <span className="marca">
        <span aria-hidden="true">✓ </span>
        {INTENTOS.respuestaCorrecta}
      </span>
    );
  }
  return (
    <span className="marca">
      <span aria-hidden="true">{correcta ? '✓ ' : '✗ '}</span>
      {correcta ? INTENTOS.correcta : INTENTOS.incorrecta}
    </span>
  );
}

/** «Ver la respuesta correcta», offered after a wrong check; `deQue` tells a screen reader which one. */
export function BotonRevelar({ alRevelar, deQue }: { alRevelar: () => void; deQue?: string }) {
  return (
    <button type="button" className="boton-secundario boton-revelar" onClick={alRevelar}>
      {INTENTOS.verRespuesta}
      {deQue === undefined ? null : <span className="solo-lector"> {deQue}</span>}
    </button>
  );
}

/** respuesta-revelada (DESIGN.md section 9): why the marked option is right, its rule, and what to do. */
export function RespuestaRevelada({ id, respuesta }: { id?: string; respuesta: RespuestaExplicada }) {
  return (
    <div className="respuesta-revelada" id={id}>
      <p className="etiqueta">
        <span aria-hidden="true">✓ </span>
        {INTENTOS.epigrafeRespuesta}
      </p>
      <p>{respuesta.porque}</p>
      <Regla citas={respuesta.citas} />
      <p>{INTENTOS.eligeYComprueba}</p>
    </div>
  );
}

/**
 * Wraps a reveal so that the focus, whose button goes away, lands on the revealed option: a screen
 * reader then says the option with its mark, and the explanation is announced by its live region.
 */
export function useRevelar(contenedor: RefObject<HTMLElement | null>): (revelar: () => void, donde?: string) => void {
  const pedido = useRef<string | null>(null);
  useEffect(() => {
    if (pedido.current === null) return;
    const donde = pedido.current;
    pedido.current = null;
    contenedor.current?.querySelector<HTMLInputElement>(`${donde} .opcion-revelada input`)?.focus();
  });
  return (revelar, donde = '') => {
    pedido.current = donde;
    revelar();
  };
}

export function BotonReiniciar({ paso, alReiniciar }: { paso: number; alReiniciar: () => void }) {
  return (
    <button type="button" className="boton-secundario con-icono" onClick={alReiniciar}>
      <IconoSvg nombre="reiniciar" />
      <span>{INTENTOS.reiniciar(paso)}</span>
    </button>
  );
}

/** Wraps a restart so that the focus, whose button goes away, lands on the first option of the step. */
export function useReinicio(seccion: RefObject<HTMLElement | null>, reiniciar: () => void): () => void {
  const pedido = useRef(false);
  useEffect(() => {
    if (!pedido.current) return;
    pedido.current = false;
    seccion.current?.querySelector<HTMLInputElement>('input[type="radio"]')?.focus();
  });
  return () => {
    pedido.current = true;
    reiniciar();
  };
}
