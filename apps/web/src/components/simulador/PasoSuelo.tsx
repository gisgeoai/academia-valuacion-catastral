/**
 * Step 3 «suelo»: from the measures of the parcel to the value of its land, in the order of Manual
 * IV.4.1, paso CUARTO. The student types the factors the rule does not fix, chooses the position for
 * FP and chooses each of the three results among the figures the engine offers (session 14): the one
 * of the rule and those of the named mistakes that apply, each with what choosing it does.
 *
 * It computes and cites nothing. Every figure (the given factors, the data of each formula, the
 * preview of each position, the answer) and every citation of a result is written by the engine in
 * simulator_cases.json (`land.expected`), and what the student typed is read and checked by
 * `evaluarSuelo` through the machine. Before the step is solved or its answer revealed, the preview of
 * FP shows only the factor and the percent change of each position, never its figures (design of
 * step 3, section 2.1).
 */

import { useEffect, useId, useRef, type ReactNode } from 'react';

import type { Cita } from '../../../../../packages/motor-valuacion/src/ejercicio-ubicar.ts';
import {
  CAMPOS_SUELO,
  type CampoSuelo,
  type EvaluacionSuelo,
  type FactorEsperado,
  type OpcionResultado,
  type SueloEsperado,
  type VistaPreviaPosicion,
} from '../../../../../packages/motor-valuacion/src/ejercicio-suelo.ts';
import type { PosicionEnManzana } from '../../../../../packages/motor-valuacion/src/terreno.ts';
import { NOMBRE_POSICION } from '../../content/simulador/croquis.ts';
import { INTENTOS } from '../../content/simulador/intentos.ts';
import { LOGRO } from '../../content/simulador/logro.ts';
import {
  avisoDeEntrada,
  CON_TUS_VALORES,
  CONTRA_TUS_VALORES,
  DATOS_ANTERIORES,
  ERRORES_SUELO,
  explicacionDeOpcion,
  NOMBRE_FACTOR,
  OPCIONES_RESULTADO,
  PASO_SUELO,
  POSICION,
  RAZON_DADO,
  RESPUESTA_SUELO,
  RESULTADOS,
  resumenDeDados,
  resumenDeRevision,
} from '../../content/simulador/suelo.ts';
import type { Fuente } from '../../lib/casos.ts';
import { dinero, medida, valorUnitario } from '../../lib/formato.ts';
import { GuiaPaso } from './GuiaPaso.tsx';
import { BotonReiniciar, BotonRevelar, claseOpcion, Marca } from './intentos.tsx';
import { Logro as LogroPaso } from './Logro.tsx';
import type { CampoEscrito, EstadoPaso, Logro } from './maquina.ts';
import { ChipFuente, CitaNormativa, EPIGRAFE, ErrorExplicado, IconoSvg } from './piezas.tsx';
import {
  conteoDeRevision,
  datosDeLaFormula,
  formulaDelFactor,
  marcaDeCampo,
  notasVistaPrevia,
  textoCambio,
  type MarcaDeCampo,
} from './vista-suelo.ts';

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

/** Decimals and length of a typed factor: five decimals (Manual IV.4.1, paso CUARTO, núm. 1). */
const FACTOR = { decimales: 5, moneda: false, maximo: 12 } as const;
/** The factors the student types; the three results are chosen (session 14). */
type FactorEscrito = Exclude<CampoEscrito, 'factorAplicable' | 'valorUnitario' | 'valorTerreno'>;

/** The letters of a formula that come from the lot base of the table, with a published source. */
const DEL_LOTE_BASE = new Set(['FoB', 'AB']);

/** The citations of a result, as the engine gives them; a criterio says who confirms it. */
function Citas({ citas }: { citas: readonly Cita[] }) {
  return (
    <>
      {citas.map((c, i) => (
        <span key={`${c.fuente}-${c.referencia}`}>
          {i > 0 ? ' · ' : ''}
          <CitaNormativa cita={c} />
        </span>
      ))}
    </>
  );
}

/** The one criterio label of the preview of FP and of the figures by position. */
function CriterioVistaPrevia() {
  return (
    <span className="etiqueta-criterio">
      {POSICION.criterio} · {POSICION.criterioReferencia}
    </span>
  );
}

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

/**
 * The figures of each position, once the step is solved or its answer revealed; closed until asked
 * (DESIGN.md 6.3). A table of five columns where it fits, label–value pairs where it does not.
 */
function CifrasPorPosicion({ filas, posicion }: { filas: readonly VistaPreviaPosicion[]; posicion: PosicionEnManzana }) {
  return (
    <details className="cifras-posicion">
      <summary>{POSICION.cifrasTitulo}</summary>
      <p className="nota">
        {POSICION.aislamiento} <CriterioVistaPrevia />
      </p>
      <div className="cifras-contenedor">
        <table className="cifras-tabla">
          <caption className="solo-lector">{POSICION.cifrasTitulo}</caption>
          <thead>
            <tr>
              <th scope="col">{POSICION.columnaPosicion}</th>
              <th scope="col">{POSICION.producto}</th>
              <th scope="col">{POSICION.unitario}</th>
              <th scope="col">{POSICION.terreno}</th>
              <th scope="col">{POSICION.cambio}</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => {
              const cambio = textoCambio(f.cambioPorcentual);
              const propia = f.posicion === posicion;
              return (
                <tr key={f.posicion} data-posicion={f.posicion} className={propia ? 'fila-propia' : undefined}>
                  <th scope="row">
                    {NOMBRE_POSICION[f.posicion]}
                    {propia ? ` ${POSICION.estePredio}` : ''} · <span className="cifra">{f.factorPosicion}</span>
                  </th>
                  {f.cifras === null ? (
                    // An interior parcel has no figures for a position with frontage: a dash, never a zero.
                    [POSICION.producto, POSICION.unitario, POSICION.terreno, POSICION.cambio].map((etiqueta) => (
                      <td key={etiqueta} data-etiqueta={etiqueta}>
                        —
                      </td>
                    ))
                  ) : (
                    <>
                      <td data-etiqueta={POSICION.producto}>
                        <span className="cifra">{f.cifras.factorAplicable}</span>
                        {f.cifras.pisoAplicado ? <span className="nota"> {POSICION.conPiso}</span> : null}
                      </td>
                      <td data-etiqueta={POSICION.unitario}>
                        <span className="cifra">{valorUnitario(f.cifras.valorUnitarioAplicable)}</span>
                      </td>
                      <td data-etiqueta={POSICION.terreno}>
                        <span className="cifra">{dinero(f.cifras.valorTerreno)}</span>
                      </td>
                      <td data-etiqueta={POSICION.cambio}>
                        <span className="cifra">{cambio ?? '—'}</span>
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** The engine's answer to the whole step, in the order of the calculation, each with its rule. */
function Resultados({ suelo }: { suelo: SueloEsperado }) {
  return (
    <ul className="resultados-suelo">
      {suelo.pisoAplicado ? (
        <li>
          {RESPUESTA_SUELO.producto}: <span className="cifra">{suelo.producto}</span>, {RESPUESTA_SUELO.piso}. <Citas citas={suelo.citas.piso} />
        </li>
      ) : null}
      <li>
        {RESULTADOS.factorAplicable.etiqueta}: <span className="cifra">{suelo.factorAplicable}</span> <Citas citas={suelo.citas.producto} />
      </li>
      <li>
        {RESULTADOS.valorUnitario.etiqueta}: <span className="cifra">{valorUnitario(suelo.valorUnitarioAplicable)}</span>{' '}
        <Citas citas={suelo.citas.unitario} />
      </li>
      <li>
        {RESULTADOS.valorTerreno.etiqueta}: <span className="cifra">{dinero(suelo.valorTerreno)}</span> <Citas citas={suelo.citas.terreno} />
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
  const dados = suelo.factores.filter((f) => f.dado !== null);
  const conRespuestas = posicion !== null || Object.values(textos).some((t) => t !== undefined && t !== '');
  const marca = (campo: CampoSuelo) => marcaDeCampo(evaluacion, comprobados, campo);
  const errorDe = (campo: CampoSuelo) => evaluacion?.errores.find((e) => e.campo === campo);
  const avisoDe = (campo: CampoSuelo) => evaluacion?.avisos.find((a) => a.campo === campo);
  const { porRevisar, porLlenar } = conteoDeRevision(evaluacion);

  // The celebration takes the focus and comes into view with its three figures (DESIGN.md 6.2).
  useEffect(() => {
    if (!terminado) return;
    resultado.current?.focus({ preventScroll: true });
    resultado.current?.scrollIntoView({ block: 'nearest' });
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

  // The revealed answer takes the focus, its button gone, and is read from there.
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
  /** A typed factor: its label, its formula, what the last check said, the input and its mark. */
  function campoEscrito({ campo, etiqueta, formula, prefijo, sufijo, children }: {
    campo: FactorEscrito;
    etiqueta: ReactNode;
    formula: ReactNode;
    prefijo?: string;
    sufijo?: string;
    children?: ReactNode;
  }) {
    const id = `${grupo}-${campo}`;
    const formato = FACTOR;
    const error = errorDe(campo);
    const aviso = avisoDe(campo);
    const m = marca(campo);
    const descritoPor = [
      `${id}-formula`,
      error || aviso ? `${id}-explica` : null,
      m === 'correcta' || m === 'incorrecta' ? `${id}-marca` : null,
      m === 'con-tus-valores' ? `${id}-tus` : null,
    ]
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
        {/* The data of the formula, on request, below the field: the field stays close to its label. */}
        {children}
      </li>
    );
  }

  /**
   * A result chosen among the engine's figures. The choice is stored as the figure's text, so the
   * machine and `evaluarSuelo` read it as they read a typed one. What a choice does is said once it is
   * chosen, in one line under the choices that describes it, which keeps the step within its scroll
   * budget (DESIGN.md section 6). The mark of a checked choice is inside it, sign and word.
   */
  function eleccionResultado({ campo, etiqueta, formula, opciones, formatear }: {
    campo: 'factorAplicable' | 'valorUnitario' | 'valorTerreno';
    etiqueta: ReactNode;
    formula: ReactNode;
    opciones: readonly OpcionResultado[];
    formatear: (valor: string) => string;
  }) {
    const id = `${grupo}-${campo}`;
    const error = errorDe(campo);
    const aviso = avisoDe(campo);
    const m = marca(campo);
    const contexto = { conPiso: suelo.pisoAplicado, sinAjuste: suelo.factorAplicable === '1.00000' };
    const descritoPor = [`${id}-formula`, error || aviso ? `${id}-explica` : null, m === 'con-tus-valores' ? `${id}-tus` : null]
      .filter((x) => x !== null)
      .join(' ');
    // What the chosen figure does, or the right one once revealed: one full-width line under the choices.
    const conEfecto = opciones.find((o) => textos[campo] === o.valor) ?? (revelado ? opciones.find((o) => o.como === 'regla') : undefined);
    return (
      <li key={campo} className="campo-suelo" data-campo={campo}>
        <fieldset className="opciones-resultado" aria-describedby={descritoPor} aria-invalid={error || aviso ? true : undefined}>
          <legend className="etiqueta-campo">{etiqueta}</legend>
          <p id={`${id}-formula`} className="formula-campo">
            {formula}
          </p>
          {opciones.length === 1 ? <p className="nota">{OPCIONES_RESULTADO.unaSola}</p> : null}
          {aviso === undefined ? null : (
            <p id={`${id}-explica`} className="aviso-campo">
              {aviso.codigo === 'vacio' ? OPCIONES_RESULTADO.vacio : avisoDeEntrada(aviso.codigo, 0, false)}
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
          <div className="opciones-resultado-lista">
          {opciones.map((o) => {
            const elegida = textos[campo] === o.valor;
            // The right choice is the engine's; it is marked only once revealed.
            const esLaEsperada = revelado && o.como === 'regla';
            const comprobada = elegida && (m === 'correcta' || m === 'incorrecta') ? m === 'correcta' : undefined;
            return (
              <label key={o.valor} className={claseOpcion(comprobada, esLaEsperada)}>
                <input
                  type="radio"
                  name={id}
                  value={o.valor}
                  checked={elegida}
                  aria-describedby={conEfecto === o ? `${id}-efecto` : undefined}
                  onChange={() => props.alEscribir(campo, o.valor)}
                />
                <span className="opcion-texto">
                  <span className="cifra opcion-cifra">{formatear(o.valor)}</span>
                  <Marca correcta={comprobada} revelada={esLaEsperada && comprobada === undefined} />
                </span>
              </label>
            );
          })}
          </div>
          {conEfecto === undefined ? null : (
            <p id={`${id}-efecto`} className="nota efecto-opcion">
              {explicacionDeOpcion(campo, conEfecto.como, contexto)}
            </p>
          )}
        </fieldset>
      </li>
    );
  }

  /** The factors that are 1.00000 by rule, in one closed group whose summary keeps the figure in view. */
  function factoresDados() {
    if (dados.length === 0) return null;
    return (
      <li key="dados" className="factores-dados">
        <details>
          <summary>{resumenDeDados(dados.map((f) => f.simbolo))}</summary>
          <ul>
            {dados.map((f) =>
              f.dado === null ? null : (
                <li key={f.factor} data-factor={f.factor}>
                  <span className="clave">{f.simbolo}</span> {NOMBRE_FACTOR[f.factor]} <span className="cifra">{f.valor}</span>.{' '}
                  {RAZON_DADO[f.dado.razon]} <CitaNormativa cita={f.dado.cita} />
                </li>
              ),
            )}
          </ul>
        </details>
      </li>
    );
  }

  function factorEscrito(f: FactorEsperado) {
    if (f.dado !== null) return null;
    if (f.factor === 'posicion') return elegirPosicion(f);
    const formula = formulaDelFactor(f.factor);
    const datos = f.entradas === null ? [] : datosDeLaFormula(f.entradas);
    const delLote = datos.filter((d) => DEL_LOTE_BASE.has(d.letra));
    const delPredio = datos.filter((d) => !DEL_LOTE_BASE.has(d.letra));
    return campoEscrito({
      campo: f.factor,
      etiqueta: (
        <>
          <span className="clave">{f.simbolo}</span> {NOMBRE_FACTOR[f.factor]}
        </>
      ),
      formula: (
        <>
          <span className="formula">{formula.expresion}</span> <CitaNormativa cita={f.cita} />
        </>
      ),
      children:
        datos.length === 0 ? null : (
          <details className="datos-formula">
            <summary>{PASO_SUELO.verDatos(f.simbolo)}</summary>
            <ul>
              {delPredio.length === 0 ? null : (
                <li>
                  {delPredio.map((d, i) => (
                    <span key={d.letra}>
                      {i > 0 ? ' · ' : ''}
                      <span className="clave">{d.letra}</span> = <span className="cifra">{d.texto}</span>
                    </span>
                  ))}{' '}
                  <span className="nota">{PASO_SUELO.datosDeLaFicha}</span>
                </li>
              )}
              {delLote.map((d) => (
                <li key={d.letra}>
                  <span className="clave">{d.letra}</span> = <span className="cifra">{d.texto}</span> <ChipFuente fuente={fuenteLoteBase} ejercicio={ejercicio} />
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
    const nota = notas.sinCifras ? POSICION.sinCifrasInterior : notas.igualPorPiso ? POSICION.igualPorPiso : notas.interiorDistinto ? POSICION.interiorDistinto : null;
    return (
      <li key="posicion" className="campo-suelo" data-campo="posicion">
        <fieldset
          className="posiciones"
          role="radiogroup"
          aria-describedby={[`${id}-nota`, error || aviso ? `${id}-explica` : null].filter((x) => x !== null).join(' ')}
          aria-invalid={error || aviso ? true : undefined}
        >
          <legend>
            <span className="clave">{f.simbolo}</span> {NOMBRE_FACTOR[f.factor]}. {POSICION.pregunta}{' '}
            {notas.sinCifras ? POSICION.soloFactor : POSICION.vistaPrevia}
          </legend>
          <p id={`${id}-nota`} className="nota">
            {nota === null ? null : <>{nota} </>}
            <Citas citas={suelo.citas.posiciones} /> · <CriterioVistaPrevia />
          </p>
          {aviso === undefined ? null : (
            <p id={`${id}-explica`} className="aviso-campo">
              {avisoDeEntrada(aviso.codigo, 0, false)}
            </p>
          )}
          {error === undefined ? null : <ErrorExplicado id={`${id}-explica`} texto={ERRORES_SUELO[error.codigo]} citas={error.citas} />}
          <div className="opciones-posicion">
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
          </div>
        </fieldset>
      </li>
    );
  }

  const resumen = resumenDeRevision(porRevisar, porLlenar);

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
          <p className="nota">{PASO_SUELO.nota}</p>
          <fieldset className="grupo-suelo">
            <legend>{PASO_SUELO.leyendaFactores}</legend>
            <ol className="lista-suelo">
              {factoresDados()}
              {suelo.factores.map((f) => factorEscrito(f))}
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
                  <span className="cifra">{medida(suelo.superficieM2, 'm²')}</span> <span className="nota">{DATOS_ANTERIORES.deLaFicha}</span>
                </dd>
              </div>
            </dl>
            <p className="nota">{OPCIONES_RESULTADO.instruccion}</p>
            <ol className="lista-suelo">
              {eleccionResultado({
                campo: 'factorAplicable',
                etiqueta: RESULTADOS.factorAplicable.etiqueta,
                opciones: suelo.opciones.factorAplicable,
                formatear: (v) => v,
                formula: (
                  <>
                    <span className="formula">{RESULTADOS.factorAplicable.formula}</span> <Citas citas={suelo.citas.producto} />
                  </>
                ),
              })}
              {eleccionResultado({
                campo: 'valorUnitario',
                etiqueta: RESULTADOS.valorUnitario.etiqueta,
                opciones: suelo.opciones.valorUnitario,
                formatear: (v) => valorUnitario(v),
                formula: (
                  <>
                    <span className="formula">{RESULTADOS.valorUnitario.formula}</span> <Citas citas={suelo.citas.unitario} />
                  </>
                ),
              })}
              {eleccionResultado({
                campo: 'valorTerreno',
                etiqueta: RESULTADOS.valorTerreno.etiqueta,
                opciones: suelo.opciones.valorTerreno,
                formatear: dinero,
                formula: (
                  <>
                    <span className="formula">{RESULTADOS.valorTerreno.formula}</span> <Citas citas={suelo.citas.terreno} />
                  </>
                ),
              })}
            </ol>
          </fieldset>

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

          {/* The one live region of the step: what the last check left to do (DESIGN.md section 9). */}
          <div aria-live="polite" className="resumen-revision">
            {resumen === '' ? null : <p className="aviso-campo">{resumen}</p>}
            {porLlenar === 0 ? null : <p className="nota">{PASO_SUELO.falta}</p>}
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
