/**
 * The steps panel of the parcel simulator (screen 3 of PLAN §5): step 1 «ubicar» and, once it is
 * valid, step 2 «medir» (PasoMedir.tsx) below it.
 *
 * It renders what the machine and the engine say and computes nothing: every figure is a published
 * record copied by the engine into simulator_cases.json, shown with its source chip (DESIGN.md §5),
 * and whether an answer is right comes from `evaluarUbicacion`. Mounted from an external module
 * script (montar.tsx), not as an Astro island, so the page keeps script-src 'self' (ADR-10).
 */

import { useMachine } from '@xstate/react';
import { useEffect, useId, useRef } from 'react';

import type { RespuestaUbicacion } from '../../../../../packages/motor-valuacion/src/ejercicio-ubicar.ts';
import { CROQUIS } from '../../content/simulador/croquis.ts';
import { INTENTOS } from '../../content/simulador/intentos.ts';
import { ERRORES_UBICAR, PASO_UBICAR } from '../../content/simulador/ubicar.ts';
import type { CasoSimulador, Fuente } from '../../lib/casos.ts';
import { valorUnitario } from '../../lib/formato.ts';
import { ICONOS_PASOS } from '../../lib/iconos.ts';
import { EVENTO_UBICADO } from './evento-ubicado.ts';
import { GuiaPaso, PasosSiguientes } from './GuiaPaso.tsx';
import { BotonReiniciar, claseOpcion, Marca, useReinicio } from './intentos.tsx';
import { maquinaSimulador, pasosDelSimulador, type Avance } from './maquina.ts';
import PasoMedir from './PasoMedir.tsx';
import { ChipFuente, EPIGRAFE, ErrorExplicado, IconoSvg } from './piezas.tsx';

interface Props {
  readonly caso: CasoSimulador;
  readonly ejercicio: number;
}

/** A stable value for each option of the radio group. */
function valorDe(r: RespuestaUbicacion): string {
  return r.tipo === 'area' || r.tipo === 'banda' ? `${r.tipo}:${r.codigo}` : r.tipo;
}

function respuestaDe(valor: string): RespuestaUbicacion {
  const [tipo, codigo = ''] = valor.split(':');
  if (tipo === 'area' || tipo === 'banda') return { tipo, codigo };
  if (tipo === 'banda-ambigua' || tipo === 'manzana-fuera-de-tabla') return { tipo };
  throw new Error(`unknown option ${valor}`);
}

export default function SimuladorPredio({ caso, ejercicio }: Props) {
  const [estado, enviar] = useMachine(maquinaSimulador, {
    input: { esperada: caso.locate.expected, medidas: caso.measure?.expected ?? null },
  });
  const { seleccion, error, descartadas, faltaSeleccion, comparaciones, erroresMedidas, marcasMedidas } = estado.context;
  const avance: Avance = estado.matches('detenido')
    ? { paso: 1, situacion: 'detenido' }
    : {
        paso: estado.matches('ubicar') ? 1 : estado.matches('medir') ? 2 : 3,
        situacion: estado.matches({ ubicar: 'error' }) || estado.matches({ medir: 'error' }) ? 'error' : 'en-curso',
      };
  const pasos = pasosDelSimulador(avance);
  const grupo = useId();
  const elegida = useRef<HTMLInputElement | null>(null);
  const resultado = useRef<HTMLDivElement | null>(null);
  const seccion = useRef<HTMLElement | null>(null);
  const incorrectas = new Set(descartadas.map(valorDe));

  // After a wrong answer the focus goes to the option that caused it (DESIGN.md section 9).
  useEffect(() => {
    if (error !== null) elegida.current?.focus();
  }, [error]);

  const { area, bands } = caso.locate;
  const opciones: { respuesta: RespuestaUbicacion; etiqueta: string; valor?: string; fuente?: Fuente }[] = [
    ...(area === null
      ? []
      : [{ respuesta: { tipo: 'area', codigo: area.code } as const, etiqueta: `Área homogénea ${area.code} · ${area.kind}`, valor: area.unit_value, fuente: area.source }]),
    ...bands.map((b) => ({
      respuesta: { tipo: 'banda', codigo: b.code } as const,
      etiqueta: `Banda ${b.code} · ${b.street}`,
      valor: b.unit_value,
      fuente: b.source,
    })),
    { respuesta: { tipo: 'banda-ambigua' }, etiqueta: PASO_UBICAR.opcionAmbigua },
    { respuesta: { tipo: 'manzana-fuera-de-tabla' }, etiqueta: PASO_UBICAR.opcionFueraDeTabla },
  ];
  const seleccionada = seleccion === null ? null : valorDe(seleccion);
  const elegidaOpcion = opciones.find((o) => valorDe(o.respuesta) === seleccionada);
  const terminado = !estado.matches('ubicar');
  /** Step 2, once it is open. */
  const medir = terminado ? caso.measure : null;

  // The form goes away when step 1 is valid: the focus moves to its result instead of being lost. The
  // sketch is completed first, so that on a phone, where it sits above, it cannot push the focus away.
  useEffect(() => {
    document.dispatchEvent(new CustomEvent(EVENTO_UBICADO, { detail: terminado }));
    if (terminado) resultado.current?.focus();
  }, [terminado]);
  // After the effect above: the sketch changes its height before the focus moves.
  const reiniciar = useReinicio(seccion, () => enviar({ type: 'REINICIAR_UBICAR' }));

  return (
    <div className="simulador">
      <nav aria-label="Pasos del simulador">
        <p className="avance">Paso {avance.paso} de 5</p>
        <ol className="rail-pasos">
          {pasos.map((p) => (
            <li key={p.numero} className={`rail-paso estado-${p.estado}`} aria-current={p.estado === 'en-curso' || p.estado === 'error' ? 'step' : undefined}>
              <span className="etiqueta">{`PASO ${p.numero}${EPIGRAFE[p.estado]}`}</span>
              <span className="rail-titulo con-icono">
                <IconoSvg nombre={ICONOS_PASOS[p.numero - 1]!} />
                <span>{p.titulo}</span>
              </span>
              {p.nota === undefined ? null : <span className="rail-nota">{p.nota}</span>}
            </li>
          ))}
        </ol>
      </nav>

      <section ref={seccion} className={`paso estado-${pasos[0]?.estado}`} aria-labelledby={`${grupo}-titulo`}>
        <p className="etiqueta">{`PASO 1${EPIGRAFE[pasos[0]?.estado ?? 'en-curso']}`}</p>
        <h2 id={`${grupo}-titulo`} className="con-icono">
          <IconoSvg nombre="ubicar" />
          {PASO_UBICAR.titulo}
        </h2>
        <GuiaPaso paso={1} />

        {terminado && elegidaOpcion !== undefined ? (
          <>
            <div className="resultado" role="status" tabIndex={-1} ref={resultado}>
              <p>
                <span aria-hidden="true">✓ </span>
                {PASO_UBICAR.correcto} {elegidaOpcion.etiqueta}
                {elegidaOpcion.valor === undefined ? null : (
                  <>
                    {': '}
                    <span className="cifra">{valorUnitario(elegidaOpcion.valor)}</span>{' '}
                    <ChipFuente fuente={elegidaOpcion.fuente} ejercicio={ejercicio} />
                  </>
                )}
              </p>
              <p>
                <a className="enlace-croquis" href="#croquis">
                  {CROQUIS.verCompleto}
                </a>
              </p>
            </div>
            <p className="acciones-paso">
              <BotonReiniciar paso={1} alReiniciar={reiniciar} />
            </p>
          </>
        ) : (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              enviar({ type: 'COMPROBAR' });
            }}
          >
            <p className="instruccion">{PASO_UBICAR.instruccion}</p>
            <fieldset aria-describedby={error === null ? undefined : `${grupo}-error`} aria-invalid={error === null ? undefined : true}>
              <legend>{PASO_UBICAR.leyendaOpciones}</legend>
              {opciones.map((o) => {
                const valor = valorDe(o.respuesta);
                const marcada = valor === seleccionada;
                const correcta = incorrectas.has(valor) ? false : undefined;
                return (
                  <label key={valor} className={claseOpcion(correcta)}>
                    <input
                      type="radio"
                      name={grupo}
                      value={valor}
                      checked={marcada}
                      ref={marcada ? elegida : undefined}
                      onChange={(e) => enviar({ type: 'ELEGIR', respuesta: respuestaDe(e.currentTarget.value) })}
                    />
                    <span className="opcion-texto">
                      <span className="opcion-etiqueta">{o.etiqueta}</span>
                      {o.valor === undefined ? null : (
                        <span className="opcion-dato">
                          <span className="cifra">{valorUnitario(o.valor)}</span>{' '}
                          <ChipFuente fuente={o.fuente} ejercicio={ejercicio} enlace={false} />
                        </span>
                      )}
                      <Marca correcta={correcta} />
                    </span>
                  </label>
                );
              })}
            </fieldset>

            <div aria-live="polite">
              {faltaSeleccion ? <p className="aviso-campo">Elige una opción antes de comprobar.</p> : null}
              {error === null ? null : (
                <ErrorExplicado id={`${grupo}-error`} texto={ERRORES_UBICAR[error.codigo]} citas={error.citas}>
                  {error.candidatos === undefined ? null : (
                    <div>
                      <p>Bandas candidatas en la calle del acceso principal:</p>
                      <ul>
                        {error.candidatos.map((codigo) => {
                          const banda = bands.find((b) => b.code === codigo);
                          return (
                            <li key={codigo}>
                              Banda {codigo}
                              {banda === undefined ? null : (
                                <>
                                  {': '}
                                  <span className="cifra">{valorUnitario(banda.unit_value)}</span>{' '}
                                  <ChipFuente fuente={banda.source} ejercicio={ejercicio} />
                                </>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </ErrorExplicado>
              )}
            </div>

            {descartadas.length === 0 ? null : <p className="nota">{INTENTOS.sinLimite}</p>}
            <p className="acciones-paso">
              <button type="submit" className="boton-primario">
                Comprobar
              </button>
              {seleccion === null ? null : <BotonReiniciar paso={1} alReiniciar={reiniciar} />}
            </p>
          </form>
        )}
      </section>

      {medir === null ? null : (
        <PasoMedir
          medir={medir}
          ejercicio={ejercicio}
          estado={pasos[1]?.estado ?? 'en-curso'}
          comparaciones={comparaciones}
          errores={erroresMedidas}
          marcas={marcasMedidas}
          falta={faltaSeleccion}
          alComparar={(medida, comparacion) => enviar({ type: 'COMPARAR', medida, comparacion })}
          alComprobar={() => enviar({ type: 'COMPROBAR' })}
          alReiniciar={() => enviar({ type: 'REINICIAR_MEDIR' })}
        />
      )}

      <PasosSiguientes pasos={medir === null ? [2, 3, 4, 5] : [3, 4, 5]} detenido={avance.situacion === 'detenido'} />
    </div>
  );
}
