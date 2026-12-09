/**
 * The steps panel of the parcel simulator (screen 3 of PLAN §5), step 1 «ubicar».
 *
 * It renders what the machine and the engine say and computes nothing: every figure is a published
 * record copied by the engine into simulator_cases.json, shown with its source chip (DESIGN.md §5),
 * and whether an answer is right comes from `evaluarUbicacion`. Mounted from an external module
 * script (montar.tsx), not as an Astro island, so the page keeps script-src 'self' (ADR-10).
 */

import { useMachine } from '@xstate/react';
import { useEffect, useId, useRef } from 'react';

import type { Cita, RespuestaUbicacion } from '../../../../../packages/motor-valuacion/src/ejercicio-ubicar.ts';
import { ERRORES_UBICAR, PASO_UBICAR } from '../../content/simulador/ubicar.ts';
import { textoFuente, type CasoSimulador, type Fuente } from '../../lib/casos.ts';
import { enlaceAlDecreto, enlaceDeCita } from '../../lib/normas.ts';
import { quienConfirma } from '../../content/criterio.ts';
import { valorUnitario } from '../../lib/formato.ts';
import { maquinaSimulador, pasosDelSimulador, type EstadoPaso } from './maquina.ts';

interface Props {
  readonly caso: CasoSimulador;
  readonly ejercicio: number;
}

const EPIGRAFE: Readonly<Record<EstadoPaso, string>> = {
  pendiente: '',
  'en-curso': ' · EN CURSO',
  valido: ' · LISTO',
  error: ' · REVISAR',
  bloqueado: ' · BLOQUEADO',
};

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

function textoCita(c: Cita): string {
  return c.fuente === 'criterio' ? `criterio: ${quienConfirma(c.referencia)}` : `${c.fuente} ${c.referencia}`;
}

/**
 * The source chip. A link to the decree at the record's page, except inside a radio option's label:
 * a link there would add a tab stop between the choice and «Comprobar» and sit inside a label.
 */
function ChipFuente({ fuente, ejercicio, enlace = true }: { fuente: Fuente | undefined; ejercicio: number; enlace?: boolean }) {
  if (!enlace) return <span className="chip-fuente">{textoFuente(fuente, ejercicio)}</span>;
  return (
    <a className="chip-fuente" href={enlaceAlDecreto(fuente?.page)} target="_blank" rel="noopener noreferrer">
      {textoFuente(fuente, ejercicio)}
      <span className="solo-lector"> (PDF oficial, abre en otra pestaña)</span>
    </a>
  );
}

export default function SimuladorPredio({ caso, ejercicio }: Props) {
  const [estado, enviar] = useMachine(maquinaSimulador, { input: { esperada: caso.locate.expected } });
  const { seleccion, error, faltaSeleccion } = estado.context;
  const enUbicar = estado.matches('medir') ? 'listo' : estado.matches({ ubicar: 'error' }) ? 'error' : 'enCurso';
  const pasos = pasosDelSimulador(enUbicar);
  const grupo = useId();
  const elegida = useRef<HTMLInputElement | null>(null);
  const resultado = useRef<HTMLDivElement | null>(null);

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
  const terminado = enUbicar === 'listo';

  // The form goes away when step 1 is valid: the focus moves to its result instead of being lost.
  useEffect(() => {
    if (terminado) resultado.current?.focus();
  }, [terminado]);

  return (
    <div className="simulador">
      <nav aria-label="Pasos del simulador">
        <p className="avance">Paso {terminado ? 2 : 1} de 5</p>
        <ol className="rail-pasos">
          {pasos.map((p) => (
            <li key={p.numero} className={`rail-paso estado-${p.estado}`} aria-current={p.estado === 'en-curso' || p.estado === 'error' ? 'step' : undefined}>
              <span className="etiqueta">{`PASO ${p.numero}${EPIGRAFE[p.estado]}`}</span>
              <span className="rail-titulo">{p.titulo}</span>
              {p.nota === undefined ? null : <span className="rail-nota">{p.nota}</span>}
            </li>
          ))}
        </ol>
      </nav>

      <section className={`paso estado-${pasos[0]?.estado}`} aria-labelledby={`${grupo}-titulo`}>
        <p className="etiqueta">{`PASO 1${EPIGRAFE[pasos[0]?.estado ?? 'en-curso']}`}</p>
        <h2 id={`${grupo}-titulo`}>{PASO_UBICAR.titulo}</h2>

        {terminado && elegidaOpcion !== undefined ? (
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
          </div>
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
                return (
                  <label key={valor} className="opcion">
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
                    </span>
                  </label>
                );
              })}
            </fieldset>

            <div aria-live="polite">
              {faltaSeleccion ? <p className="aviso-campo">Elige una opción antes de comprobar.</p> : null}
              {error === null ? null : (
                <div className="error-explicado" id={`${grupo}-error`}>
                  <p className="etiqueta">
                    <span aria-hidden="true">! </span>REVISAR
                  </p>
                  <p>{ERRORES_UBICAR[error.codigo].quePaso}</p>
                  <p className="citas">
                    Regla:{' '}
                    {error.citas.map((c, i) => (
                      <span key={textoCita(c)} className={c.fuente === 'criterio' ? 'etiqueta-criterio' : 'cita-normativa'}>
                        {i > 0 ? '; ' : ''}
                        {c.fuente === 'criterio' ? (
                          textoCita(c)
                        ) : (
                          <a href={enlaceDeCita(c) ?? undefined} target="_blank" rel="noopener noreferrer">
                            {textoCita(c)}
                            <span className="solo-lector"> (PDF oficial, abre en otra pestaña)</span>
                          </a>
                        )}
                      </span>
                    ))}
                  </p>
                  <p>{ERRORES_UBICAR[error.codigo].queHacer}</p>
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
                </div>
              )}
            </div>

            <button type="submit" className="boton-primario">
              Comprobar
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
