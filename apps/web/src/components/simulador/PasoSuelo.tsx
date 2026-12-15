/**
 * Step 3 «suelo»: from the measures of the parcel to the value of its land, in the order of Manual
 * IV.4.1, paso CUARTO. The student types the factors the rule does not fix, chooses the position for
 * FP and types the three results.
 *
 * It computes nothing. Every figure (the given factors, the data of each formula, the preview of each
 * position, the answer) is written by the engine in simulator_cases.json (`land.expected`), and what
 * the student typed is read and checked by `evaluarSuelo` through the machine. Before the step is
 * solved or its answer revealed, the preview of FP shows only the factor and the percent change of
 * each position, never its figures (design of step 3, section 2.1).
 */

import { useEffect, useId, useRef, type ReactNode } from 'react';

import {
  CAMPOS_SUELO,
  type CampoSuelo,
  type EvaluacionSuelo,
  type FactorEsperado,
  type SueloEsperado,
  type VistaPreviaPosicion,
} from '../../../../../packages/motor-valuacion/src/ejercicio-suelo.ts';
import type { PosicionEnManzana } from '../../../../../packages/motor-valuacion/src/terreno.ts';
import { NOMBRE_POSICION } from '../../content/simulador/croquis.ts';
import { INTENTOS } from '../../content/simulador/intentos.ts';
import { LOGRO } from '../../content/simulador/logro.ts';
import {
  avisoDeEntrada,
  CITAS_SUELO,
  CON_TUS_VALORES,
  CONTRA_TUS_VALORES,
  DATOS_ANTERIORES,
  ERRORES_SUELO,
  NOMBRE_FACTOR,
  PASO_SUELO,
  POSICION,
  RAZON_DADO,
  RESPUESTA_SUELO,
  RESULTADOS,
} from '../../content/simulador/suelo.ts';
import type { Fuente } from '../../lib/casos.ts';
import { dinero, medida, valorUnitario } from '../../lib/formato.ts';
import { GuiaPaso } from './GuiaPaso.tsx';
import { BotonReiniciar, BotonRevelar, claseOpcion, Marca } from './intentos.tsx';
import { Logro as LogroPaso } from './Logro.tsx';
import type { CampoEscrito, EstadoPaso, Logro } from './maquina.ts';
import { ChipFuente, CitaNormativa, EPIGRAFE, ErrorExplicado, IconoSvg } from './piezas.tsx';
import { datosDeLaFormula, formulaDelFactor, marcaDeCampo, notasVistaPrevia, textoCambio, type MarcaDeCampo } from './vista-suelo.ts';

interface Props {
  readonly suelo: SueloEsperado;
  readonly ejercicio: number;
  readonly estado: EstadoPaso;
  /** The published record of the VUS the student found in step 1, for its chip. */
  readonly fuenteVus: Fuente | undefined;
  /** The published record of the lot base, for the chip of FoB and AB. */
  readonly fuenteLoteBase: Fuente | undefined;
  readonly textos: Readonly<Partial<Record<CampoEscrito, string>>>;
  readonly posicion: PosicionEnManzana | null;
  readonly evaluacion: EvaluacionSuelo | null;
  readonly comprobados: readonly CampoSuelo[];
  readonly marcasPosicion: Readonly<Partial<Record<PosicionEnManzana, boolean>>>;
  readonly intentos: number;
  readonly revelado: boolean;
  readonly clave: string;
  readonly logro: Logro;
  readonly alEscribir: (campo: CampoEscrito, texto: string) => void;
  readonly alElegir: (posicion: PosicionEnManzana) => void;
  readonly alComprobar: () => void;
  readonly alRevelar: () => void;
  readonly alReiniciar: () => void;
}

/** The id of the step, for the link «Sigue con el paso 3» in the result of step 2. */
export const ID_PASO_SUELO = 'paso-suelo';

/** Decimals and length of each typed field: factors to five decimals, pesos to two (Manual IV.4.1). */
const FACTOR = { decimales: 5, moneda: false, maximo: 12 } as const;
const PESOS = { decimales: 2, moneda: true, maximo: 20 } as const;
const FORMATO_DE: Readonly<Record<CampoEscrito, typeof FACTOR | typeof PESOS>> = {
  frente: FACTOR,
  fondo: FACTOR,
  irregularidad: FACTOR,
  area: FACTOR,
  topografia: FACTOR,
  restriccion: FACTOR,
  factorAplicable: FACTOR,
  valorUnitario: PESOS,
  valorTerreno: PESOS,
};

/** The sign and word of a checked field, never color alone (WCAG 1.4.1). */
function MarcaCampo({ id, marca }: { id: string; marca: MarcaDeCampo | undefined }) {
  if (marca !== 'correcta' && marca !== 'incorrecta') return null;
  const correcta = marca === 'correcta';
  return (
    <span id={id} className={`marca marca-${marca}`}>
      <span aria-hidden="true">{correcta ? '✓ ' : '✗ '}</span>
      {correcta ? INTENTOS.correcta : INTENTOS.incorrecta}
    </span>
  );
}

/** The figures of each position, once the step is solved or its answer revealed; closed until asked (DESIGN.md 6.3). */
function CifrasPorPosicion({ filas, posicion }: { filas: readonly VistaPreviaPosicion[]; posicion: PosicionEnManzana }) {
  return (
    <details className="cifras-posicion">
      <summary>{POSICION.cifrasTitulo}</summary>
      <p className="nota">
        {POSICION.cifrasNota} <CitaNormativa cita={CITAS_SUELO.producto} />
      </p>
      <ul>
        {filas.map((f) => {
          const cambio = textoCambio(f.cambioPorcentual);
          return (
            <li key={f.posicion} data-posicion={f.posicion} aria-current={f.posicion === posicion ? 'true' : undefined}>
              <p className="cifras-posicion-nombre">
                {NOMBRE_POSICION[f.posicion]} · <span className="cifra">{f.factorPosicion}</span>
                {cambio === null ? null : (
                  <>
                    {' · '}
                    <span className="cifra">{cambio}</span>
                  </>
                )}
              </p>
              {f.cifras === null ? (
                <p className="nota">{POSICION.sinCifrasInterior}</p>
              ) : (
                <dl className="cifras-posicion-datos">
                  <div>
                    <dt>{POSICION.producto}</dt>
                    <dd className="cifra">
                      {f.cifras.factorAplicable}
                      {f.cifras.pisoAplicado ? <span className="nota"> {POSICION.conPiso}</span> : null}
                    </dd>
                  </div>
                  <div>
                    <dt>{POSICION.unitario}</dt>
                    <dd className="cifra">{valorUnitario(f.cifras.valorUnitarioAplicable)}</dd>
                  </div>
                  <div>
                    <dt>{POSICION.terreno}</dt>
                    <dd className="cifra">{dinero(f.cifras.valorTerreno)}</dd>
                  </div>
                </dl>
              )}
            </li>
          );
        })}
      </ul>
    </details>
  );
}

/** The engine's answer to the whole step, in the order of the calculation. */
function Resultados({ suelo }: { suelo: SueloEsperado }) {
  return (
    <ul className="resultados-suelo">
      {suelo.pisoAplicado ? (
        <li>
          {RESPUESTA_SUELO.producto}: <span className="cifra">{suelo.producto}</span>, {RESPUESTA_SUELO.piso}.{' '}
          <CitaNormativa cita={CITAS_SUELO.piso} />
        </li>
      ) : null}
      <li>
        {RESULTADOS.factorAplicable.etiqueta}: <span className="cifra">{suelo.factorAplicable}</span> <CitaNormativa cita={CITAS_SUELO.producto} />
      </li>
      <li>
        {RESULTADOS.valorUnitario.etiqueta}: <span className="cifra">{valorUnitario(suelo.valorUnitarioAplicable)}</span>{' '}
        <CitaNormativa cita={CITAS_SUELO.unitario} />
      </li>
      <li>
        {RESULTADOS.valorTerreno.etiqueta}: <span className="cifra">{dinero(suelo.valorTerreno)}</span> <CitaNormativa cita={CITAS_SUELO.terreno} />
      </li>
    </ul>
  );
}

export default function PasoSuelo(props: Props) {
  const { suelo, ejercicio, estado, fuenteVus, fuenteLoteBase, textos, posicion, evaluacion, comprobados, marcasPosicion, intentos, revelado, clave, logro } =
    props;
  const grupo = useId();
  const seccion = useRef<HTMLElement | null>(null);
  const formulario = useRef<HTMLFormElement | null>(null);
  const resultado = useRef<HTMLDivElement | null>(null);
  const caja = useRef<HTMLDivElement | null>(null);
  const terminado = estado === 'valido';
  const notas = notasVistaPrevia(suelo.vistaPrevia);
  const conRespuestas = posicion !== null || Object.values(textos).some((t) => t !== undefined && t !== '');
  const marca = (campo: CampoSuelo) => marcaDeCampo(evaluacion, comprobados, campo);
  const errorDe = (campo: CampoSuelo) => evaluacion?.errores.find((e) => e.campo === campo);
  const avisoDe = (campo: CampoSuelo) => evaluacion?.avisos.find((a) => a.campo === campo);

  useEffect(() => {
    if (terminado) resultado.current?.focus();
  }, [terminado]);

  // After checking, the focus goes to the first field to fix, and the field comes into view with its
  // explanation, which sits above it (DESIGN.md sections 6 and 9). Only then: typing must not move it.
  const comprobado = useRef(false);
  useEffect(() => {
    if (!comprobado.current) return;
    comprobado.current = false;
    if (evaluacion === null) return;
    const campos = new Set<CampoSuelo>([...evaluacion.avisos.map((a) => a.campo), ...evaluacion.errores.map((e) => e.campo)]);
    const primero = CAMPOS_SUELO.find((c) => campos.has(c));
    const fila = primero === undefined ? null : formulario.current?.querySelector<HTMLElement>(`[data-campo="${primero}"]`);
    if (fila == null) return;
    const control = fila.querySelector<HTMLInputElement>('input:checked') ?? fila.querySelector<HTMLInputElement>('input');
    control?.focus({ preventScroll: true });
    fila.scrollIntoView({ block: 'nearest' });
  });

  // The revealed answer is announced by its live region and takes the focus, its button gone.
  const pedidoRevelar = useRef(false);
  useEffect(() => {
    if (!pedidoRevelar.current || !revelado) return;
    pedidoRevelar.current = false;
    caja.current?.focus({ preventScroll: true });
    caja.current?.scrollIntoView({ block: 'nearest' });
  });

  // A restart takes the focus to the first field of the step.
  const pedidoReinicio = useRef(false);
  useEffect(() => {
    if (!pedidoReinicio.current) return;
    pedidoReinicio.current = false;
    seccion.current?.querySelector<HTMLInputElement>('form input')?.focus();
  });
  const reiniciar = () => {
    pedidoReinicio.current = true;
    props.alReiniciar();
  };

  // Render helpers, called as functions and not as components: a component declared here would be a
  // new type on every render, and React would remount the input under the student's cursor.
  /** A typed field: its label, its formula, what the last check said, the input and its mark. */
  function campoEscrito({ campo, etiqueta, formula, prefijo, sufijo, children }: {
    campo: CampoEscrito;
    etiqueta: ReactNode;
    formula: ReactNode;
    prefijo?: string;
    sufijo?: string;
    children?: ReactNode;
  }) {
    const id = `${grupo}-${campo}`;
    const formato = FORMATO_DE[campo];
    const error = errorDe(campo);
    const aviso = avisoDe(campo);
    const m = marca(campo);
    const descritoPor = [`${id}-formula`, error || aviso ? `${id}-explica` : null, m === 'correcta' || m === 'incorrecta' ? `${id}-marca` : null, m === 'con-tus-valores' ? `${id}-tus` : null]
      .filter((x) => x !== null)
      .join(' ');
    return (
      <li key={campo} className="campo-suelo" data-campo={campo}>
        <label htmlFor={id} className="etiqueta-campo">
          {etiqueta}
        </label>
        <p id={`${id}-formula`} className="formula-campo">
          {formula}
        </p>
        {children}
        <div aria-live="polite">
          {aviso === undefined ? null : (
            <p id={`${id}-explica`} className="aviso-campo">
              {avisoDeEntrada(aviso.codigo, formato.decimales, formato.moneda)}
            </p>
          )}
          {error === undefined ? null : (
            <ErrorExplicado id={`${id}-explica`} texto={ERRORES_SUELO[error.codigo]} citas={error.citas}>
              {error.contra === 'tus-valores' ? <p className="nota">{CONTRA_TUS_VALORES}</p> : null}
            </ErrorExplicado>
          )}
          {m === 'con-tus-valores' ? (
            <p id={`${id}-tus`} className="nota-tus-valores">
              {CON_TUS_VALORES}
            </p>
          ) : null}
        </div>
        <div className={`campo-cifra${m === 'correcta' ? ' campo-correcto' : m === 'incorrecta' || aviso ? ' campo-con-error' : ''}`}>
          {prefijo === undefined ? null : (
            <span className="campo-afijo" aria-hidden="true">
              {prefijo}
            </span>
          )}
          <input
            id={id}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            maxLength={formato.maximo}
            value={textos[campo] ?? ''}
            aria-describedby={descritoPor}
            aria-invalid={error || aviso ? true : undefined}
            onChange={(e) => props.alEscribir(campo, e.currentTarget.value)}
          />
          {sufijo === undefined ? null : (
            <span className="campo-afijo" aria-hidden="true">
              {sufijo}
            </span>
          )}
        </div>
        <MarcaCampo id={`${id}-marca`} marca={m} />
      </li>
    );
  }

  function filaFactor(f: FactorEsperado) {
    const nombre = (
      <>
        <span className="clave">{f.simbolo}</span> {NOMBRE_FACTOR[f.factor]}
      </>
    );
    if (f.dado !== null) {
      return (
        <li key={f.factor} className="factor-dado" data-factor={f.factor}>
          <p className="factor-dado-cabeza">
            <span className="etiqueta-campo">{nombre}</span> <span className="cifra">{f.valor}</span>
          </p>
          <p className="nota">
            {RAZON_DADO[f.dado.razon]} <CitaNormativa cita={f.dado.cita} />
          </p>
        </li>
      );
    }
    if (f.factor === 'posicion') return elegirPosicion(f);
    const campo = f.factor;
    const formula = formulaDelFactor(f.factor);
    const datos = f.entradas === null ? [] : datosDeLaFormula(f.entradas);
    return campoEscrito({
      campo,
      etiqueta: nombre,
      formula: (
        <>
          <span className="formula">{formula.expresion}</span> <CitaNormativa cita={f.cita} />
        </>
      ),
      children:
        datos.length === 0 ? null : (
          <details className="datos-formula">
            <summary>{PASO_SUELO.verDatos}</summary>
            <ul>
              {datos.map((d) => (
                <li key={d.letra}>
                  <span className="clave">{d.letra}</span> = <span className="cifra">{d.texto}</span>
                  {d.letra === 'FoB' || d.letra === 'AB' ? (
                    <>
                      {' '}
                      <ChipFuente fuente={fuenteLoteBase} ejercicio={ejercicio} />
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
            <p className="nota">{PASO_SUELO.sinResultado}</p>
          </details>
        ),
    });
  }

  function elegirPosicion(f: FactorEsperado) {
    const error = errorDe('posicion');
    const aviso = avisoDe('posicion');
    const id = `${grupo}-posicion`;
    return (
      <li key="posicion" className="campo-suelo" data-campo="posicion">
        <fieldset
          className="posiciones"
          aria-describedby={[`${id}-nota`, error || aviso ? `${id}-explica` : null].filter((x) => x !== null).join(' ')}
          aria-invalid={error || aviso ? true : undefined}
        >
          <legend>
            <span className="clave">{f.simbolo}</span> {NOMBRE_FACTOR[f.factor]}. {POSICION.pregunta}
          </legend>
          <div id={`${id}-nota`} className="notas-posicion">
            <p className="nota">
              {POSICION.aislamiento} <CitaNormativa cita={CITAS_SUELO.posiciones} />
            </p>
            {notas.sinCifras ? <p className="nota">{POSICION.sinCifrasInterior}</p> : <p className="nota">{POSICION.vistaPrevia}</p>}
            {notas.interiorDistinto ? <p className="nota">{POSICION.interiorDistinto}</p> : null}
            {notas.igualPorPiso ? <p className="nota">{POSICION.igualPorPiso}</p> : null}
          </div>
          <div aria-live="polite">
            {aviso === undefined ? null : (
              <p id={`${id}-explica`} className="aviso-campo">
                {avisoDeEntrada(aviso.codigo, 0, false)}
              </p>
            )}
            {error === undefined ? null : <ErrorExplicado id={`${id}-explica`} texto={ERRORES_SUELO[error.codigo]} citas={error.citas} />}
          </div>
          {suelo.vistaPrevia.map((fila) => {
            // The right position is the engine's, written in simulator_cases.json.
            const esLaEsperada = revelado && fila.posicion === suelo.posicion;
            const cambio = textoCambio(fila.cambioPorcentual);
            return (
              <label key={fila.posicion} className={claseOpcion(marcasPosicion[fila.posicion], esLaEsperada)}>
                <input type="radio" name={id} value={fila.posicion} checked={posicion === fila.posicion} onChange={() => props.alElegir(fila.posicion)} />
                <span className="opcion-texto">
                  <span className="opcion-posicion">
                    <span>{NOMBRE_POSICION[fila.posicion]}</span> <span className="cifra">{fila.factorPosicion}</span>
                    {cambio === null ? null : <span className="cifra cambio-posicion">{cambio}</span>}
                  </span>
                  <Marca correcta={marcasPosicion[fila.posicion]} revelada={esLaEsperada} />
                </span>
              </label>
            );
          })}
        </fieldset>
      </li>
    );
  }

  return (
    <section ref={seccion} id={ID_PASO_SUELO} className={`paso estado-${estado}`} aria-labelledby={`${grupo}-titulo`}>
      <p className="etiqueta">{`PASO 3${EPIGRAFE[estado]}`}</p>
      <h2 id={`${grupo}-titulo`} className="con-icono">
        <IconoSvg nombre="suelo" />
        {PASO_SUELO.titulo}
      </h2>
      <GuiaPaso paso={3} />

      {terminado ? (
        <>
          <LogroPaso ref={resultado} clave={clave} paso={3} logro={logro} avance={LOGRO.avance.suelo} siguiente={{ tipo: 'caso' }}>
            <Resultados suelo={suelo} />
          </LogroPaso>
          <CifrasPorPosicion filas={suelo.vistaPrevia} posicion={suelo.posicion} />
          <p className="acciones-paso">
            <BotonReiniciar paso={3} alReiniciar={reiniciar} />
          </p>
        </>
      ) : (
        <form
          noValidate
          ref={formulario}
          onSubmit={(e) => {
            e.preventDefault();
            comprobado.current = true;
            props.alComprobar();
          }}
        >
          <p className="instruccion">{PASO_SUELO.instruccion}</p>
          <p className="nota">{PASO_SUELO.ficticio}</p>
          <fieldset className="grupo-suelo">
            <legend>{PASO_SUELO.leyendaFactores}</legend>
            <p className="nota">{PASO_SUELO.formato}</p>
            <ol className="lista-suelo">
              {suelo.factores.map((f) => filaFactor(f))}
            </ol>
          </fieldset>
          <fieldset className="grupo-suelo">
            <legend>{PASO_SUELO.leyendaResultados}</legend>
            <dl className="comparacion-datos">
              <div>
                <dt>{DATOS_ANTERIORES.vus}</dt>
                <dd>
                  <span className="cifra">{valorUnitario(suelo.valorUnitarioSuelo)}</span> <ChipFuente fuente={fuenteVus} ejercicio={ejercicio} />
                </dd>
              </div>
              <div>
                <dt>{DATOS_ANTERIORES.superficie}</dt>
                <dd>
                  <span className="cifra">{medida(suelo.superficieM2, 'm²')}</span> <CitaNormativa cita={CITAS_SUELO.superficie} />
                </dd>
              </div>
            </dl>
            <ol className="lista-suelo">
              {campoEscrito({
                campo: 'factorAplicable',
                etiqueta: RESULTADOS.factorAplicable.etiqueta,
                formula: (
                  <>
                    <span className="formula">{RESULTADOS.factorAplicable.formula}</span> <CitaNormativa cita={CITAS_SUELO.producto} />
                  </>
                ),
              })}
              {campoEscrito({
                campo: 'valorUnitario',
                etiqueta: RESULTADOS.valorUnitario.etiqueta,
                prefijo: '$',
                sufijo: '/m²',
                formula: (
                  <>
                    <span className="formula">{RESULTADOS.valorUnitario.formula}</span> <CitaNormativa cita={CITAS_SUELO.unitario} />
                  </>
                ),
              })}
              {campoEscrito({
                campo: 'valorTerreno',
                etiqueta: RESULTADOS.valorTerreno.etiqueta,
                prefijo: '$',
                formula: (
                  <>
                    <span className="formula">{RESULTADOS.valorTerreno.formula}</span> <CitaNormativa cita={CITAS_SUELO.terreno} />
                  </>
                ),
              })}
            </ol>
          </fieldset>

          <div aria-live="polite">
            {evaluacion?.avisos.some((a) => a.codigo === 'vacio') ? <p className="aviso-campo">{PASO_SUELO.falta}</p> : null}
            {revelado ? (
              <div className="respuesta-revelada" ref={caja} tabIndex={-1}>
                <p className="etiqueta">
                  <span aria-hidden="true">✓ </span>
                  {INTENTOS.epigrafeRespuesta}
                </p>
                <p>{RESPUESTA_SUELO.porque}</p>
                <ul className="resultados-suelo">
                  {suelo.factores
                    .filter((f) => f.dado === null)
                    .map((f) => (
                      <li key={f.factor}>
                        <span className="clave">{f.simbolo}</span> {NOMBRE_FACTOR[f.factor]}
                        {f.factor === 'posicion' ? ` (${NOMBRE_POSICION[suelo.posicion]})` : ''}: <span className="cifra">{f.valor}</span>{' '}
                        <CitaNormativa cita={f.cita} />
                      </li>
                    ))}
                </ul>
                <Resultados suelo={suelo} />
                <CifrasPorPosicion filas={suelo.vistaPrevia} posicion={suelo.posicion} />
                <p>{RESPUESTA_SUELO.escribeYComprueba}</p>
              </div>
            ) : null}
          </div>

          {intentos === 0 ? null : <p className="nota">{INTENTOS.sinLimite}</p>}
          {intentos === 0 || revelado ? null : (
            <p className="ayuda-respuesta">
              <BotonRevelar
                alRevelar={() => {
                  pedidoRevelar.current = true;
                  props.alRevelar();
                }}
              />
            </p>
          )}
          <p className="acciones-paso">
            <button type="submit" className="boton-primario">
              Comprobar
            </button>
            {conRespuestas ? <BotonReiniciar paso={3} alReiniciar={reiniciar} /> : null}
          </p>
        </form>
      )}
    </section>
  );
}
