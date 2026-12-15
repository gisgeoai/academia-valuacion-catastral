/**
 * The flow of the parcel simulator as a state machine (ADR-06, XState).
 *
 * Five steps (PLAN §5, screen 3): ubicar → medir → suelo → construcción → total. Steps 1 to 3 are
 * built; the others are blocked until they are, and then say they come in the next version. Each step
 * has the states of DESIGN.md section 9: pendiente, en curso, válido, error, bloqueado. A parcel whose
 * step 1 ends without a VUS (ambiguous band, block off the table) has nothing to value: it stops there.
 *
 * The machine decides nothing about cadastral rules: whether an answer is right comes from the engine
 * (`evaluarUbicacion`, `evaluarMedidas`, `evaluarSuelo`), and the machine only moves between states and keeps what the
 * student chose, so a wrong answer never erases it (WCAG 3.3.7, DESIGN.md section 10).
 *
 * Attempts are unlimited: every option already checked keeps its mark until the student restarts that
 * step. Restarting step 1 closes step 2 but keeps its answers: each restart erases only its own step.
 *
 * After a wrong check the student may ask to see the right answer (of step 1, or of one measure of
 * step 2). Revealing changes no answer and no state: the student still chooses and checks. The machine
 * remembers it until the step is restarted, and `logroDelPaso` says whether a step was solved at the
 * first try, after attempts or with the answer revealed.
 *
 * Step 3 is typed, not chosen: the machine keeps the texts as the student wrote them and the position
 * chosen for FP, and `evaluarSuelo` reads and checks them. A text the engine cannot read is a notice to
 * fix the input, not an attempt; a check with a broken rule is one. Editing a field clears what the
 * last check said about it, and nothing else.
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
  CAMPOS_SUELO,
  evaluarSuelo,
  type CampoSuelo,
  type EvaluacionSuelo,
  type RespuestaSuelo,
  type SueloEsperado,
} from '../../../../../packages/motor-valuacion/src/ejercicio-suelo.ts';
import type { PosicionEnManzana } from '../../../../../packages/motor-valuacion/src/terreno.ts';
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
  /** Null when the case ends at step 1. */
  readonly suelo: SueloEsperado | null;
}

/** The fields of step 3 the student types: every one but FP, which is chosen. */
export type CampoEscrito = Exclude<CampoSuelo, 'posicion'>;

/** The options of each measure already checked: true if right, false if wrong. */
export type MarcasMedidas = Readonly<Partial<Record<Medida, Readonly<Partial<Record<Comparacion, boolean>>>>>>;

export interface ContextoSimulador extends EntradaSimulador {
  readonly seleccion: RespuestaUbicacion | null;
  readonly error: ErrorUbicacion | null;
  /** The wrong options of step 1 already checked. */
  readonly descartadas: readonly RespuestaUbicacion[];
  readonly comparaciones: Partial<RespuestaMedidas>;
  readonly erroresMedidas: readonly ErrorMedida[];
  readonly marcasMedidas: MarcasMedidas;
  /** «Comprobar» was pressed with something left to answer in the current step. */
  readonly faltaSeleccion: boolean;
  /**
   * The student asked to see the right answer of step 1 after a wrong check. It stays once the step
   * is valid, so that a future instructor panel can tell help from mastery; only a restart clears it.
   */
  readonly ubicarRevelada: boolean;
  /** The measures of step 2 whose right answer the student asked to see, in the order asked. */
  readonly medidasReveladas: readonly Medida[];
  /** Step 3: the texts as typed, by field. */
  readonly textosSuelo: Readonly<Partial<Record<CampoEscrito, string>>>;
  /** Step 3: the position chosen for FP. */
  readonly posicionSuelo: PosicionEnManzana | null;
  /** Step 3: what the last check said, without the fields edited since. */
  readonly evaluacionSuelo: EvaluacionSuelo | null;
  /** Step 3: the fields whose current answer was checked. */
  readonly comprobadosSuelo: readonly CampoSuelo[];
  /** Step 3: the positions already checked: true if right, false if wrong. */
  readonly marcasPosicion: Readonly<Partial<Record<PosicionEnManzana, boolean>>>;
  /** Step 3: checks that broke a rule. A notice to fix the input is not one. */
  readonly intentosSuelo: number;
  /** Step 3: the student asked to see the answer. */
  readonly sueloRevelado: boolean;
}

export type EventoSimulador =
  | { readonly type: 'ELEGIR'; readonly respuesta: RespuestaUbicacion }
  | { readonly type: 'COMPARAR'; readonly medida: Medida; readonly comparacion: Comparacion }
  | { readonly type: 'COMPROBAR' }
  | { readonly type: 'REVELAR_UBICAR' }
  | { readonly type: 'REVELAR_MEDIDA'; readonly medida: Medida }
  | { readonly type: 'REINICIAR_UBICAR' }
  | { readonly type: 'REINICIAR_MEDIR' }
  | { readonly type: 'ESCRIBIR'; readonly campo: CampoEscrito; readonly texto: string }
  | { readonly type: 'ELEGIR_POSICION'; readonly posicion: PosicionEnManzana }
  | { readonly type: 'REVELAR_SUELO' }
  | { readonly type: 'REINICIAR_SUELO' };

/** Whether an option of step 1 is the right one: the engine decides, as it does when checking. */
export function esRespuestaEsperada(respuesta: RespuestaUbicacion, esperada: UbicacionEsperada): boolean {
  return evaluarUbicacion(respuesta, esperada).correcta;
}

/** How a step was solved: the celebration says it, and a future instructor panel can count it. */
export type Logro = 'a-la-primera' | 'con-intentos' | 'con-ayuda';

export function logroDelPaso(c: ContextoSimulador, paso: 1 | 2 | 3): Logro {
  if (paso === 3) {
    if (c.sueloRevelado) return 'con-ayuda';
    return c.intentosSuelo > 0 ? 'con-intentos' : 'a-la-primera';
  }
  if (paso === 1) {
    if (c.ubicarRevelada) return 'con-ayuda';
    return c.descartadas.length > 0 ? 'con-intentos' : 'a-la-primera';
  }
  if (c.medidasReveladas.length > 0) return 'con-ayuda';
  return MEDIDAS.some((m) => conMarcaIncorrecta(c.marcasMedidas, m)) ? 'con-intentos' : 'a-la-primera';
}

function conMarcaIncorrecta(marcas: MarcasMedidas, m: Medida): boolean {
  return Object.values(marcas[m] ?? {}).includes(false);
}

/** The three answers, or null while one is missing. */
function completas(c: Partial<RespuestaMedidas>): RespuestaMedidas | null {
  return MEDIDAS.every((m) => c[m] !== undefined) ? (c as RespuestaMedidas) : null;
}

function erroresDe({ comparaciones, medidas }: ContextoSimulador): readonly ErrorMedida[] {
  const respuesta = completas(comparaciones);
  return respuesta === null || medidas === null ? [] : evaluarMedidas(respuesta, medidas);
}

/** The marks with the three current answers added. */
function marcasCon({ marcasMedidas, comparaciones }: ContextoSimulador, errores: readonly ErrorMedida[]): MarcasMedidas {
  const marcas: Partial<Record<Medida, Partial<Record<Comparacion, boolean>>>> = { ...marcasMedidas };
  for (const m of MEDIDAS) {
    const elegida = comparaciones[m];
    if (elegida !== undefined) marcas[m] = { ...marcas[m], [elegida]: !errores.some((e) => e.medida === m) };
  }
  return marcas;
}

/** The answer of step 3 as the engine reads it. */
export function respuestaSuelo(c: Pick<ContextoSimulador, 'textosSuelo' | 'posicionSuelo'>): RespuestaSuelo {
  const t = c.textosSuelo;
  return {
    factores: {
      frente: t.frente,
      fondo: t.fondo,
      irregularidad: t.irregularidad,
      area: t.area,
      topografia: t.topografia,
      restriccion: t.restriccion,
    },
    posicion: c.posicionSuelo,
    factorAplicable: t.factorAplicable ?? '',
    valorUnitario: t.valorUnitario ?? '',
    valorTerreno: t.valorTerreno ?? '',
  };
}

function evaluacionDe(c: ContextoSimulador): EvaluacionSuelo | null {
  return c.suelo === null ? null : evaluarSuelo(respuestaSuelo(c), c.suelo);
}

/** The last check without what it said about one field. */
function sinCampo(e: EvaluacionSuelo | null, campo: CampoSuelo): EvaluacionSuelo | null {
  if (e === null) return null;
  return {
    avisos: e.avisos.filter((a) => a.campo !== campo),
    errores: e.errores.filter((x) => x.campo !== campo),
    conTusValores: e.conTusValores.filter((x) => x !== campo),
  };
}

const campoDelEvento = (event: EventoSimulador): CampoSuelo | null =>
  event.type === 'ESCRIBIR' ? event.campo : event.type === 'ELEGIR_POSICION' ? 'posicion' : null;

const comprobarSuelo = [
  { guard: 'sueloCorrecto', target: '#simulador.construccion', actions: 'guardarEvaluacionSuelo' },
  { guard: 'sueloConErrores', target: '#simulador.suelo.error', actions: ['guardarEvaluacionSuelo', 'contarIntentoSuelo'] },
  { target: '#simulador.suelo.enCurso', actions: 'guardarEvaluacionSuelo' },
] as const;

const editarSuelo = [
  { guard: 'quedanOtrosErroresSuelo', target: '#simulador.suelo.error', actions: 'editarSuelo' },
  { target: '#simulador.suelo.enCurso', actions: 'editarSuelo' },
] as const;

const CAMPOS_DEL_PASO_3: readonly CampoSuelo[] = CAMPOS_SUELO;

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
    // The answer is offered only after a wrong check: first the student tries, then may ask.
    puedeRevelarUbicar: ({ context }) => context.descartadas.length > 0,
    sueloCorrecto: ({ context }) => {
      const e = evaluacionDe(context);
      return e !== null && e.errores.length === 0 && e.avisos.length === 0;
    },
    sueloConErrores: ({ context }) => (evaluacionDe(context)?.errores.length ?? 0) > 0,
    quedanOtrosErroresSuelo: ({ context, event }) => {
      const campo = campoDelEvento(event);
      return campo !== null && (sinCampo(context.evaluacionSuelo, campo)?.errores.length ?? 0) > 0;
    },
    puedeRevelarSuelo: ({ context }) => context.intentosSuelo > 0,
    puedeRevelarMedida: ({ context, event }) =>
      event.type === 'REVELAR_MEDIDA' && conMarcaIncorrecta(context.marcasMedidas, event.medida) && !context.medidasReveladas.includes(event.medida),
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
    // A new text or position clears what the last check said about that field only.
    editarSuelo: assign(({ context, event }) => {
      const campo = campoDelEvento(event);
      if (campo === null) return {};
      const cambios = {
        evaluacionSuelo: sinCampo(context.evaluacionSuelo, campo),
        comprobadosSuelo: context.comprobadosSuelo.filter((c) => c !== campo),
      };
      if (event.type === 'ESCRIBIR') return { ...cambios, textosSuelo: { ...context.textosSuelo, [event.campo]: event.texto } };
      if (event.type === 'ELEGIR_POSICION') return { ...cambios, posicionSuelo: event.posicion };
      return {};
    }),
    guardarEvaluacionSuelo: assign(({ context }) => {
      const evaluacionSuelo = evaluacionDe(context);
      if (evaluacionSuelo === null) return {};
      const leidos = (campo: CampoSuelo) => !evaluacionSuelo.avisos.some((a) => a.campo === campo);
      const posicion = context.posicionSuelo;
      const marcasPosicion =
        posicion === null ? context.marcasPosicion : { ...context.marcasPosicion, [posicion]: !evaluacionSuelo.errores.some((e) => e.campo === 'posicion') };
      return { evaluacionSuelo, comprobadosSuelo: CAMPOS_DEL_PASO_3.filter(leidos), marcasPosicion };
    }),
    contarIntentoSuelo: assign(({ context }) => ({ intentosSuelo: context.intentosSuelo + 1 })),
    revelarSuelo: assign({ sueloRevelado: true }),
    borrarSuelo: assign({
      textosSuelo: {},
      posicionSuelo: null,
      evaluacionSuelo: null,
      comprobadosSuelo: [],
      marcasPosicion: {},
      intentosSuelo: 0,
      sueloRevelado: false,
    }),
    limpiarError: assign({ error: null }),
    guardarError: assign(({ context }) => {
      if (context.seleccion === null) return {};
      const evaluacion = evaluarUbicacion(context.seleccion, context.esperada);
      if (evaluacion.correcta) return { error: null };
      return { error: evaluacion.error, descartadas: [...context.descartadas, context.seleccion] };
    }),
    guardarErroresMedidas: assign(({ context }) => {
      const erroresMedidas = erroresDe(context);
      return { erroresMedidas, marcasMedidas: marcasCon(context, erroresMedidas) };
    }),
    revelarUbicar: assign({ ubicarRevelada: true }),
    revelarMedida: assign(({ context, event }) =>
      event.type === 'REVELAR_MEDIDA' ? { medidasReveladas: [...context.medidasReveladas, event.medida] } : {},
    ),
    // Step 2 closes: its answers, marks and reveals wait, its explanations do not.
    // Restarting a step closes the ones after it: their answers wait, the explanations of their last check do not.
    borrarUbicar: assign({
      seleccion: null,
      error: null,
      descartadas: [],
      erroresMedidas: [],
      faltaSeleccion: false,
      ubicarRevelada: false,
      evaluacionSuelo: null,
      comprobadosSuelo: [],
    }),
    borrarMedir: assign({
      comparaciones: {},
      erroresMedidas: [],
      marcasMedidas: {},
      faltaSeleccion: false,
      medidasReveladas: [],
      evaluacionSuelo: null,
      comprobadosSuelo: [],
    }),
  },
}).createMachine({
  id: 'simulador',
  context: ({ input }) => ({
    ...input,
    seleccion: null,
    error: null,
    descartadas: [],
    comparaciones: {},
    erroresMedidas: [],
    marcasMedidas: {},
    faltaSeleccion: false,
    ubicarRevelada: false,
    medidasReveladas: [],
    textosSuelo: {},
    posicionSuelo: null,
    evaluacionSuelo: null,
    comprobadosSuelo: [],
    marcasPosicion: {},
    intentosSuelo: 0,
    sueloRevelado: false,
  }),
  initial: 'ubicar',
  on: { REINICIAR_UBICAR: { target: '.ubicar', actions: 'borrarUbicar' } },
  states: {
    ubicar: {
      initial: 'enCurso',
      // Revealing changes neither the choice nor the state: the student still answers and checks.
      on: { REVELAR_UBICAR: { guard: 'puedeRevelarUbicar', actions: 'revelarUbicar' } },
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
      on: {
        REINICIAR_MEDIR: { target: '.enCurso', actions: 'borrarMedir' },
        REVELAR_MEDIDA: { guard: 'puedeRevelarMedida', actions: 'revelarMedida' },
      },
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
    suelo: {
      initial: 'enCurso',
      on: {
        REINICIAR_MEDIR: { target: 'medir', actions: 'borrarMedir' },
        REINICIAR_SUELO: { target: '.enCurso', actions: 'borrarSuelo' },
        REVELAR_SUELO: { guard: 'puedeRevelarSuelo', actions: 'revelarSuelo' },
        ESCRIBIR: editarSuelo,
        ELEGIR_POSICION: editarSuelo,
        COMPROBAR: comprobarSuelo,
      },
      states: { enCurso: {}, error: {} },
    },
    // Step 4 onward is not built yet: reaching it means step 3 is valid. Not final: a step can be restarted.
    construccion: {
      on: {
        REINICIAR_MEDIR: { target: 'medir', actions: 'borrarMedir' },
        REINICIAR_SUELO: { target: 'suelo', actions: 'borrarSuelo' },
      },
    },
    // Step 1 is valid and its answer is that there is no VUS.
    detenido: {},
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
export const PASOS_DISPONIBLES = 3;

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
    if (situacion === 'detenido') return { numero, titulo, estado: 'bloqueado', nota: 'Este caso termina en el paso 1: sin un VUS de la tabla no hay valor que calcular.' };
    if (numero > paso) return { numero, titulo, estado: 'bloqueado', nota: `Se abre al terminar el paso ${i}.` };
    if (numero > PASOS_DISPONIBLES) {
      return { numero, titulo, estado: 'pendiente', nota: 'Este paso llega en la siguiente versión del simulador.' };
    }
    return { numero, titulo, estado: situacion };
  });
}
