/** What every step shares about attempts: the mark of a checked option and the restart button. */

import { useEffect, useRef, type RefObject } from 'react';

import { INTENTOS } from '../../content/simulador/intentos.ts';
import { IconoSvg } from './piezas.tsx';

/** The class of an option with its mark; `correcta` is undefined while the option has not been checked. */
export function claseOpcion(correcta: boolean | undefined): string {
  if (correcta === undefined) return 'opcion';
  return correcta ? 'opcion opcion-correcta' : 'opcion opcion-incorrecta';
}

/** Inside the label, so a screen reader says it with the option; sign and word, never color alone. */
export function Marca({ correcta }: { correcta: boolean | undefined }) {
  if (correcta === undefined) return null;
  return (
    <span className="marca">
      <span aria-hidden="true">{correcta ? '✓ ' : '✗ '}</span>
      {correcta ? INTENTOS.correcta : INTENTOS.incorrecta}
    </span>
  );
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
