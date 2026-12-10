/**
 * The flow of the parcel simulator as a state machine (ADR-06, XState).
 *
 * Five steps (PLAN §5, screen 3): ubicar → medir → suelo → construcción → total. Steps 1 and 2 are
 * built; the others are blocked until they are, and then say they come in the next version. Each step
 * has the states of DESIGN.md section 9: pendiente, en curso, válido, error, bloqueado. A parcel whose
 * step 1 ends without a VUS (ambiguous band, block off the table) has nothing to value: it stops there.
 *
 * The machine decides nothing about cadastral rules: whether an answer is right comes from the engine
 * (`evaluarUbicacion`, `evaluarMedidas`), and the machine only moves between states and keeps what the
 * student chose, so a wrong answer never erases it (WCAG 3.3.7, DESIGN.md section 10).
 */

import { assign, setup } from 'xstate';

import {
  evaluarMedidas,
  MEDIDAS,
  type Comparacion,
  type ErrorMedida,
  type Medida,
  type MedidasEsperadas,
  type RespuestaMedidas,
} from '../../../../../packages/motor-valuacion/src/ejercicio-medir.ts';
import {
  evaluarUbicacion,
  type ErrorUbicacion,
  type RespuestaUbicacion,
  type UbicacionEsperada,
} from '../../../../../packages/motor-valuacion/src/ejercicio-ubicar.ts';

export interface EntradaSimulador {
  readonly esperada: UbicacionEsperada;
  /** Null when the case ends at step 1. */
  readonly medidas: MedidasEsperadas | null;
}

export interface ContextoSimulador extends EntradaSimulador {
  readonly seleccion: RespuestaUbicacion | null;
  readonly error: ErrorUbicacion | null;
  readonly comparaciones: Partial<RespuestaMedidas>;
  readonly erroresMedidas: readonly ErrorMedida[];
  /** «Comprobar» was pressed with something left to answer in the current step. */
  readonly faltaSeleccion: boolean;
}

export type EventoSimulador =
  | { readonly type: 'ELEGIR'; readonly respuesta: RespuestaUbicacion }
  | { readonly type: 'COMPARAR'; readonly medida: Medida; readonly comparacion: Comparacion }
  | { readonly type: 'COMPROBAR' };

/** The three answers, or null while one is missing. */
function completas(c: Partial<RespuestaMedidas>): RespuestaMedidas | null {
  return MEDIDAS.every((m) => c[m] !== undefined) ? (c as RespuestaMedidas) : null;
}

function erroresDe({ comparaciones, medidas }: ContextoSimulador): readonly ErrorMedida[] {
  const respuesta = completas(comparaciones);
  return respuesta === null || medidas === null ? [] : evaluarMedidas(respuesta, medidas);
}

const comprobarUbicacion = [
  { guard: 'sinSeleccion', actions: 'marcarFaltaSeleccion' },
  { guard: 'terminaEnUbicar', target: '#simulador.detenido', actions: 'limpiarError' },
  { guard: 'esCorrecta', target: '#simulador.medir', actions: 'limpiarError' },
  { target: '#simulador.ubicar.error', actions: 'guardarError' },
] as const;

const comprobarMedidas = [
  { guard: 'faltanComparaciones', actions: 'marcarFaltaSeleccion' },
  { guard: 'medidasCorrectas', target: '#simulador.suelo', actions: 'guardarErroresMedidas' },
  { target: '#simulador.medir.error', actions: 'guardarErroresMedidas' },
] as const;

const ubicacionCorrecta = ({ seleccion, esperada }: ContextoSimulador): boolean =>
  seleccion !== null && evaluarUbicacion(seleccion, esperada).correcta;

export const maquinaSimulador = setup({
  types: {
    context: {} as ContextoSimulador,
    events: {} as EventoSimulador,
    input: {} as EntradaSimulador,
  },
  guards: {
    sinSeleccion: ({ context }) => context.seleccion === null,
    esCorrecta: ({ context }) => ubicacionCorrecta(context),
    terminaEnUbicar: ({ context }) => context.medidas === null && ubicacionCorrecta(context),
    faltanComparaciones: ({ context }) => completas(context.comparaciones) === null,
    medidasCorrectas: ({ context }) => erroresDe(context).length === 0,
    quedanOtrosErrores: ({ context, event }) =>
      event.type === 'COMPARAR' && context.erroresMedidas.some((e) => e.medida !== event.medida),
  },
  actions: {
    elegir: assign(({ event }) =>
      event.type === 'ELEGIR' ? { seleccion: event.respuesta, faltaSeleccion: false } : {},
    ),
    // A new answer clears the error of its own measure; the other errors stay until they change too.
    comparar: assign(({ context, event }) =>
      event.type === 'COMPARAR'
        ? {
            comparaciones: { ...context.comparaciones, [event.medida]: event.comparacion },
            erroresMedidas: context.erroresMedidas.filter((e) => e.medida !== event.medida),
            faltaSeleccion: false,
          }
        : {},
    ),
    marcarFaltaSeleccion: assign({ faltaSeleccion: true }),
    limpiarError: assign({ error: null }),
    guardarError: assign(({ context }) => {
      if (context.seleccion === null) return {};
      const evaluacion = evaluarUbicacion(context.seleccion, context.esperada);
      return { error: evaluacion.correcta ? null : evaluacion.error };
    }),
    guardarErroresMedidas: assign(({ context }) => ({ erroresMedidas: erroresDe(context) })),
  },
}).createMachine({
  id: 'simulador',
  context: ({ input }) => ({
    ...input,
    seleccion: null,
    error: null,
    comparaciones: {},
    erroresMedidas: [],
    faltaSeleccion: false,
  }),
  initial: 'ubicar',
  states: {
    ubicar: {
      initial: 'enCurso',
      states: {
        enCurso: {
          on: { ELEGIR: { actions: 'elegir' }, COMPROBAR: comprobarUbicacion },
        },
        error: {
          // Changing the answer clears the error; the previous choice stays until then.
          on: { ELEGIR: { target: 'enCurso', actions: ['elegir', 'limpiarError'] }, COMPROBAR: comprobarUbicacion },
        },
      },
    },
    medir: {
      initial: 'enCurso',
      states: {
        enCurso: {
          on: { COMPARAR: { actions: 'comparar' }, COMPROBAR: comprobarMedidas },
        },
        error: {
          on: {
            COMPARAR: [{ guard: 'quedanOtrosErrores', actions: 'comparar' }, { target: 'enCurso', actions: 'comparar' }],
            COMPROBAR: comprobarMedidas,
          },
        },
      },
    },
    // Step 3 onward is not built yet: reaching it means step 2 is valid.
    suelo: { type: 'final' },
    // Step 1 is valid and its answer is that there is no VUS.
    detenido: { type: 'final' },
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

/** How many of the five steps can be practised. */
export const PASOS_DISPONIBLES = 2;

/** Where the student is: the step in progress, and whether it has an error or the case stopped. */
export interface Avance {
  readonly paso: number;
  readonly situacion: 'en-curso' | 'error' | 'detenido';
}

/** The five steps and their states, from where the student is. */
export function pasosDelSimulador({ paso, situacion }: Avance): readonly Paso[] {
  return TITULOS_PASOS.map((titulo, i) => {
    const numero = i + 1;
    if (numero < paso || (numero === paso && situacion === 'detenido')) return { numero, titulo, estado: 'valido' };
    if (situacion === 'detenido') return { numero, titulo, estado: 'bloqueado', nota: 'Este caso termina en el paso 1: sin VUS no hay valor que calcular.' };
    if (numero > paso) return { numero, titulo, estado: 'bloqueado', nota: `Se abre al terminar el paso ${i}.` };
    if (numero > PASOS_DISPONIBLES) {
      return { numero, titulo, estado: 'pendiente', nota: 'Este paso llega en la siguiente versión del simulador.' };
    }
    return { numero, titulo, estado: situacion };
  });
}
