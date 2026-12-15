/**
 * The steps panel of the parcel simulator (screen 3 of PLAN §5): step 1 «ubicar» and, once each step
 * is valid, step 2 «medir» (PasoMedir.tsx) and step 3 «suelo» (PasoSuelo.tsx) below it.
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
import { LOGRO } from '../../content/simulador/logro.ts';
import { ERRORES_UBICAR, PASO_UBICAR, RESPUESTA_UBICAR } from '../../content/simulador/ubicar.ts';
import type { CasoSimulador, Fuente } from '../../lib/casos.ts';
import { valorUnitario } from '../../lib/formato.ts';
import { AvancePasos } from './AvancePasos.tsx';
import { EVENTO_UBICADO } from './evento-ubicado.ts';
import { GuiaPaso, PasosSiguientes } from './GuiaPaso.tsx';
import { BotonReiniciar, BotonRevelar, claseOpcion, Marca, RespuestaRevelada, useReinicio, useRevelar } from './intentos.tsx';
import { Logro } from './Logro.tsx';
import { esRespuestaEsperada, logroDelPaso, maquinaSimulador, pasosDelSimulador, type Avance } from './maquina.ts';
import PasoMedir, { ID_PASO_MEDIR } from './PasoMedir.tsx';
import PasoSuelo, { ID_PASO_SUELO } from './PasoSuelo.tsx';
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
    input: { esperada: caso.locate.expected, medidas: caso.measure?.expected ?? null, suelo: caso.land?.expected ?? null },
  });
  const { seleccion, error, descartadas, faltaSeleccion, comparaciones, erroresMedidas, marcasMedidas, ubicarRevelada, medidasReveladas } = estado.context;
  const { textosSuelo, posicionSuelo, evaluacionSuelo, comprobadosSuelo, marcasPosicion, intentosSuelo, sueloRevelado } = estado.context;
  const avance: Avance = estado.matches('detenido')
    ? { paso: 1, situacion: 'detenido' }
    : {
        paso: estado.matches('ubicar') ? 1 : estado.matches('medir') ? 2 : estado.matches('suelo') ? 3 : 4,
        situacion: estado.matches({ ubicar: 'error' }) || estado.matches({ medir: 'error' }) || estado.matches({ suelo: 'error' }) ? 'error' : 'en-curso',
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
  /** Step 3, once step 2 is valid. */
  const suelo = estado.matches('suelo') || estado.matches('construccion') ? caso.land : null;

  // The form goes away when step 1 is valid: the focus moves to its result instead of being lost. The
  // sketch is completed first, so that on a phone, where it sits above, it cannot push the focus away.
  useEffect(() => {
    document.dispatchEvent(new CustomEvent(EVENTO_UBICADO, { detail: terminado }));
    if (terminado) resultado.current?.focus();
  }, [terminado]);
  // After the effect above: the sketch changes its height before the focus moves.
  const reiniciar = useReinicio(seccion, () => enviar({ type: 'REINICIAR_UBICAR' }));
  const revelar = useRevelar(seccion);
  const detenido = avance.situacion === 'detenido';

  return (
    <div className="simulador">
      <AvancePasos avance={avance} pasos={pasos} />

      <section ref={seccion} className={`paso estado-${pasos[0]?.estado}`} aria-labelledby={`${grupo}-titulo`}>
        <p className="etiqueta">{`PASO 1${EPIGRAFE[pasos[0]?.estado ?? 'en-curso']}`}</p>
        <h2 id={`${grupo}-titulo`} className="con-icono">
          <IconoSvg nombre="ubicar" />
          {PASO_UBICAR.titulo}
        </h2>
        <GuiaPaso paso={1} />

        {terminado && elegidaOpcion !== undefined ? (
          <>
            <Logro
              ref={resultado}
              clave={caso.synthetic_key}
              paso={1}
              logro={logroDelPaso(estado.context, 1)}
              avance={detenido ? LOGRO.avance.detenido : LOGRO.avance.ubicar}
              siguiente={detenido ? { tipo: 'caso' } : { tipo: 'paso', href: `#${ID_PASO_MEDIR}`, texto: LOGRO.siguientePaso }}
            >
              <p>
                {PASO_UBICAR.tuRespuesta} {elegidaOpcion.etiqueta}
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
            </Logro>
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
                // Which option is right comes from the engine's expected answer, never from the view.
                const revelada = ubicarRevelada && esRespuestaEsperada(o.respuesta, caso.locate.expected);
                return (
                  <label key={valor} className={claseOpcion(correcta, revelada)}>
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
                      <Marca correcta={correcta} revelada={revelada} />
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
              {ubicarRevelada ? <RespuestaRevelada respuesta={RESPUESTA_UBICAR[caso.locate.expected.tipo]} /> : null}
            </div>

            {descartadas.length === 0 ? null : <p className="nota">{INTENTOS.sinLimite}</p>}
            {descartadas.length === 0 || ubicarRevelada ? null : (
              <p className="ayuda-respuesta">
                <BotonRevelar alRevelar={() => revelar(() => enviar({ type: 'REVELAR_UBICAR' }))} />
              </p>
            )}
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
          reveladas={medidasReveladas}
          clave={caso.synthetic_key}
          logro={logroDelPaso(estado.context, 2)}
          siguiente={caso.land === null ? { tipo: 'caso' } : { tipo: 'paso', href: `#${ID_PASO_SUELO}`, texto: LOGRO.siguientePasoSuelo }}
          falta={faltaSeleccion}
          alComparar={(medida, comparacion) => enviar({ type: 'COMPARAR', medida, comparacion })}
          alComprobar={() => enviar({ type: 'COMPROBAR' })}
          alRevelar={(medida) => enviar({ type: 'REVELAR_MEDIDA', medida })}
          alReiniciar={() => enviar({ type: 'REINICIAR_MEDIR' })}
        />
      )}

      {suelo === null || medir === null ? null : (
        <PasoSuelo
          suelo={suelo.expected}
          ejercicio={ejercicio}
          estado={pasos[2]?.estado ?? 'en-curso'}
          fuenteVus={elegidaOpcion?.fuente}
          fuenteLoteBase={medir.lot_base.source}
          textos={textosSuelo}
          posicion={posicionSuelo}
          evaluacion={evaluacionSuelo}
          comprobados={comprobadosSuelo}
          marcasPosicion={marcasPosicion}
          intentos={intentosSuelo}
          revelado={sueloRevelado}
          clave={caso.synthetic_key}
          logro={logroDelPaso(estado.context, 3)}
          alEscribir={(campo, texto) => enviar({ type: 'ESCRIBIR', campo, texto })}
          alElegir={(posicion) => enviar({ type: 'ELEGIR_POSICION', posicion })}
          alComprobar={() => enviar({ type: 'COMPROBAR' })}
          alRevelar={() => enviar({ type: 'REVELAR_SUELO' })}
          alReiniciar={() => enviar({ type: 'REINICIAR_SUELO' })}
        />
      )}

      <PasosSiguientes pasos={medir === null ? [2, 3, 4, 5] : suelo === null ? [3, 4, 5] : [4, 5]} detenido={detenido} />
    </div>
  );
}
