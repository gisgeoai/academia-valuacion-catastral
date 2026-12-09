/**
 * The flow of the parcel simulator as a state machine (ADR-06, XState).
 *
 * Five steps (PLAN §5, screen 3): ubicar → medir → suelo → construcción → total. Only step 1 is built;
 * the others are blocked until it is valid, and then say they come in the next version. Each step has
 * the states of DESIGN.md section 9: pendiente, en curso, válido, error, bloqueado.
 *
 * The machine decides nothing about cadastral rules: whether an answer is right comes from the engine
 * (`evaluarUbicacion`), and the machine only moves between states and keeps what the student chose,
 * so a wrong answer never erases it (WCAG 3.3.7, DESIGN.md section 10).
 */

import { assign, setup } from 'xstate';

import {
  evaluarUbicacion,
  type ErrorUbicacion,
  type RespuestaUbicacion,
  type UbicacionEsperada,
} from '../../../../../packages/motor-valuacion/src/ejercicio-ubicar.ts';

export interface ContextoSimulador {
  readonly esperada: UbicacionEsperada;
  readonly seleccion: RespuestaUbicacion | null;
  readonly error: ErrorUbicacion | null;
  /** «Comprobar» was pressed with nothing chosen. */
  readonly faltaSeleccion: boolean;
}

export type EventoSimulador =
  | { readonly type: 'ELEGIR'; readonly respuesta: RespuestaUbicacion }
  | { readonly type: 'COMPROBAR' };

const comprobar = [
  { guard: 'sinSeleccion', actions: 'marcarFaltaSeleccion' },
  { guard: 'esCorrecta', target: '#simulador.medir', actions: 'limpiarError' },
  { target: '#simulador.ubicar.error', actions: 'guardarError' },
] as const;

export const maquinaSimulador = setup({
  types: {
    context: {} as ContextoSimulador,
    events: {} as EventoSimulador,
    input: {} as { readonly esperada: UbicacionEsperada },
  },
  guards: {
    sinSeleccion: ({ context }) => context.seleccion === null,
    esCorrecta: ({ context }) =>
      context.seleccion !== null && evaluarUbicacion(context.seleccion, context.esperada).correcta,
  },
  actions: {
    elegir: assign(({ event }) =>
      event.type === 'ELEGIR' ? { seleccion: event.respuesta, faltaSeleccion: false } : {},
    ),
    marcarFaltaSeleccion: assign({ faltaSeleccion: true }),
    limpiarError: assign({ error: null }),
    guardarError: assign(({ context }) => {
      if (context.seleccion === null) return {};
      const evaluacion = evaluarUbicacion(context.seleccion, context.esperada);
      return { error: evaluacion.correcta ? null : evaluacion.error };
    }),
  },
}).createMachine({
  id: 'simulador',
  context: ({ input }) => ({ esperada: input.esperada, seleccion: null, error: null, faltaSeleccion: false }),
  initial: 'ubicar',
  states: {
    ubicar: {
      initial: 'enCurso',
      states: {
        enCurso: {
          on: { ELEGIR: { actions: 'elegir' }, COMPROBAR: comprobar },
        },
        error: {
          // Changing the answer clears the error; the previous choice stays until then.
          on: { ELEGIR: { target: 'enCurso', actions: ['elegir', 'limpiarError'] }, COMPROBAR: comprobar },
        },
      },
    },
    // Step 2 onward is not built yet: reaching it means step 1 is valid.
    medir: { type: 'final' },
  },
});

export type EstadoPaso = 'pendiente' | 'en-curso' | 'valido' | 'error' | 'bloqueado';

export interface Paso {
  readonly numero: number;
  readonly titulo: string;
  readonly estado: EstadoPaso;
  /** For a blocked or pending step: what is missing, and where it is resolved (DESIGN.md section 9). */
  readonly nota?: string;
}

export const TITULOS_PASOS = ['Ubicar', 'Medir', 'Suelo', 'Construcción', 'Total'] as const;

/** The five steps and their states, from the state of the machine. */
export function pasosDelSimulador(enUbicar: 'enCurso' | 'error' | 'listo'): readonly Paso[] {
  const primero: EstadoPaso = enUbicar === 'listo' ? 'valido' : enUbicar === 'error' ? 'error' : 'en-curso';
  return TITULOS_PASOS.map((titulo, i) => {
    if (i === 0) return { numero: 1, titulo, estado: primero };
    if (i === 1 && enUbicar === 'listo') {
      return { numero: 2, titulo, estado: 'pendiente', nota: 'Este paso llega en la siguiente versión del simulador.' };
    }
    return { numero: i + 1, titulo, estado: 'bloqueado', nota: `Se abre al terminar el paso ${i}.` };
  });
}
