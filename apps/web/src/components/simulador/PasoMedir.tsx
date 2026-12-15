/**
 * Step 2 «medir»: three comparisons between the parcel and its reference. It computes nothing: the
 * measures, the references and the compared depth come written by the engine in simulator_cases.json,
 * and whether an answer is right comes from `evaluarMedidas` through the machine.
 */

import { useEffect, useId, useRef } from 'react';

import {
  MEDIDAS,
  type Comparacion,
  type ErrorMedida,
  type Medida,
  type RespuestaMedidas,
} from '../../../../../packages/motor-valuacion/src/ejercicio-medir.ts';
import { INTENTOS } from '../../content/simulador/intentos.ts';
import { LOGRO } from '../../content/simulador/logro.ts';
import { DE_LA_MEDIDA, ERRORES_MEDIR, MEDIDAS_TEXTO, PASO_MEDIR, RESPUESTA_FONDO_AL_50, RESPUESTA_MEDIR } from '../../content/simulador/medir.ts';
import type { RespuestaExplicada } from '../../content/simulador/ubicar.ts';
import type { MedirCaso } from '../../lib/casos.ts';
import { medida as conUnidad } from '../../lib/formato.ts';
import { GuiaPaso } from './GuiaPaso.tsx';
import { BotonReiniciar, BotonRevelar, claseOpcion, Marca, RespuestaRevelada, useReinicio, useRevelar } from './intentos.tsx';
import { Logro as LogroPaso, type Siguiente } from './Logro.tsx';
import type { EstadoPaso, Logro, MarcasMedidas } from './maquina.ts';
import { ChipFuente, CitaNormativa, EPIGRAFE, ErrorExplicado, IconoSvg } from './piezas.tsx';

interface Props {
  readonly medir: MedirCaso;
  readonly ejercicio: number;
  readonly estado: EstadoPaso;
  readonly comparaciones: Partial<RespuestaMedidas>;
  readonly errores: readonly ErrorMedida[];
  readonly marcas: MarcasMedidas;
  /** The measures whose right answer the student asked to see. */
  readonly reveladas: readonly Medida[];
  /** The case, and how the step was solved, for its celebration. */
  readonly clave: string;
  readonly logro: Logro;
  /** Where the celebration leads: step 3 when the case has one, else the next case. */
  readonly siguiente: Siguiente;
  readonly falta: boolean;
  readonly alComparar: (medida: Medida, comparacion: Comparacion) => void;
  readonly alComprobar: () => void;
  readonly alReiniciar: () => void;
  readonly alRevelar: (medida: Medida) => void;
}

/** The id of the step, for the link «Sigue con el paso 2» in the result of step 1. */
export const ID_PASO_MEDIR = 'paso-medir';

const COMPARACIONES: readonly Comparacion[] = ['sin-demerito', 'con-demerito', 'no-se-compara'];

/** Why the engine's answer for one measure is right; the depth of some positions compares half. */
function explicacion(medir: MedirCaso, m: Medida): RespuestaExplicada {
  const esperada = medir.expected[m];
  if (m === 'fondo' && medir.expected.fondoAl50 && esperada !== 'no-se-compara') return RESPUESTA_FONDO_AL_50[esperada];
  return RESPUESTA_MEDIR[m][esperada];
}

export default function PasoMedir(props: Props) {
  const { medir, ejercicio, estado, comparaciones, errores, marcas, reveladas, clave, logro, siguiente, falta, alComparar, alComprobar, alReiniciar, alRevelar } = props;
  const grupo = useId();
  const formulario = useRef<HTMLFormElement | null>(null);
  const resultado = useRef<HTMLDivElement | null>(null);
  const seccion = useRef<HTMLElement | null>(null);
  const reiniciar = useReinicio(seccion, alReiniciar);
  const revelar = useRevelar(seccion);
  const terminado = estado === 'valido';
  const conRespuestas = MEDIDAS.some((m) => comparaciones[m] !== undefined);
  const conIncorrectas = MEDIDAS.some((m) => Object.values(marcas[m] ?? {}).includes(false));

  useEffect(() => {
    if (terminado) resultado.current?.focus();
  }, [terminado]);

  // After checking, the focus goes to the first wrong answer (DESIGN.md section 9). Only then: changing
  // one answer also changes the list of errors, and must not move the focus.
  const comprobado = useRef(false);
  useEffect(() => {
    if (!comprobado.current) return;
    comprobado.current = false;
    const primera = errores[0]?.medida;
    if (primera !== undefined) formulario.current?.querySelector<HTMLInputElement>(`[data-medida="${primera}"] input:checked`)?.focus();
  });

  const { parcel, lot_base: base } = medir;
  const delPredio: Readonly<Record<Medida, string>> = {
    frente: parcel.frontage_m === null ? PASO_MEDIR.sinFrente : conUnidad(parcel.frontage_m, 'm'),
    fondo: conUnidad(parcel.depth_m, 'm'),
    superficie: conUnidad(parcel.area_m2, 'm²'),
  };
  const chip = <ChipFuente fuente={base.source} ejercicio={ejercicio} />;
  const referencia: Readonly<Record<Medida, { cifra: string; sello: React.ReactNode }>> = {
    frente: {
      cifra: conUnidad(medir.minimum_frontage_m, 'm'),
      sello: <CitaNormativa cita={{ fuente: 'Manual', referencia: 'IV.4.1.1 núm. 1' }} />,
    },
    fondo: { cifra: conUnidad(base.depth_m, 'm'), sello: chip },
    superficie: { cifra: conUnidad(base.area_m2, 'm²'), sello: chip },
  };

  return (
    <section ref={seccion} id={ID_PASO_MEDIR} className={`paso estado-${estado}`} aria-labelledby={`${grupo}-titulo`}>
      <p className="etiqueta">{`PASO 2${EPIGRAFE[estado]}`}</p>
      <h2 id={`${grupo}-titulo`} className="con-icono">
        <IconoSvg nombre="medir" />
        {PASO_MEDIR.titulo}
      </h2>
      <GuiaPaso paso={2} />

      {terminado ? (
        <>
          <LogroPaso ref={resultado} clave={clave} paso={2} logro={logro} avance={LOGRO.avance.medir} siguiente={siguiente}>
            <ul>
              {MEDIDAS.map((m) => (
                <li key={m}>
                  {MEDIDAS_TEXTO[m].resultado[medir.expected[m]]}
                  {m === 'fondo' && medir.expected.fondoAl50 ? (
                    <>
                      {' '}
                      Se comparó la mitad: <span className="cifra">{conUnidad(medir.compared_depth_m, 'm')}</span>{' '}
                      <CitaNormativa cita={{ fuente: 'Manual', referencia: 'IV.4.1.1 núm. 2' }} />
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
          </LogroPaso>
          <p className="acciones-paso">
            <BotonReiniciar paso={2} alReiniciar={reiniciar} />
          </p>
        </>
      ) : (
        <form
          noValidate
          ref={formulario}
          onSubmit={(e) => {
            e.preventDefault();
            comprobado.current = true;
            alComprobar();
          }}
        >
          <p className="instruccion">{PASO_MEDIR.instruccion}</p>
          <p className="nota">{PASO_MEDIR.medidasFicticias}</p>
          {base.from_band ? (
            <p className="nota">
              {PASO_MEDIR.loteBaseDeBanda} <CitaNormativa cita={{ fuente: 'criterio', referencia: 'docs/reglas-valuacion.md §10 núm. 2' }} />
            </p>
          ) : null}
          {MEDIDAS.map((m) => {
            const texto = MEDIDAS_TEXTO[m];
            const error = errores.find((e) => e.medida === m);
            const idError = `${grupo}-${m}-error`;
            const idDatos = `${grupo}-${m}-datos`;
            const revelada = reveladas.includes(m);
            const marcasDe = Object.values(marcas[m] ?? {});
            // Offered after a wrong check of this measure, until it is revealed or answered right.
            const ofrecer = !revelada && marcasDe.includes(false) && !marcasDe.includes(true);
            return (
              <fieldset
                key={m}
                className="comparacion"
                data-medida={m}
                aria-describedby={error === undefined ? idDatos : `${idDatos} ${idError}`}
                aria-invalid={error === undefined ? undefined : true}
              >
                <legend>{texto.pregunta}</legend>
                <dl id={idDatos} className="comparacion-datos">
                  <div>
                    <dt>{texto.delPredio}</dt>
                    <dd>
                      <span className="cifra">{delPredio[m]}</span> <CitaNormativa cita={{ fuente: 'Manual', referencia: texto.citaDelPredio }} />
                    </dd>
                  </div>
                  <div>
                    <dt>{texto.referencia}</dt>
                    <dd>
                      <span className="cifra">{referencia[m].cifra}</span> {referencia[m].sello}
                    </dd>
                  </div>
                </dl>
                <div aria-live="polite">
                  {error === undefined ? null : <ErrorExplicado id={idError} texto={ERRORES_MEDIR[error.codigo]} citas={error.citas} />}
                  {revelada ? <RespuestaRevelada respuesta={explicacion(medir, m)} /> : null}
                </div>
                {COMPARACIONES.map((c) => {
                  // The right comparison is the engine's, written in simulator_cases.json.
                  const esLaEsperada = revelada && medir.expected[m] === c;
                  return (
                    <label key={c} className={claseOpcion(marcas[m]?.[c], esLaEsperada)}>
                      <input type="radio" name={`${grupo}-${m}`} value={c} checked={comparaciones[m] === c} onChange={() => alComparar(m, c)} />
                      <span className="opcion-texto">
                        <span>{texto.opciones[c]}</span>
                        <Marca correcta={marcas[m]?.[c]} revelada={esLaEsperada} />
                      </span>
                    </label>
                  );
                })}
                {ofrecer ? (
                  <p className="ayuda-respuesta">
                    <BotonRevelar deQue={DE_LA_MEDIDA[m]} alRevelar={() => revelar(() => alRevelar(m), `[data-medida="${m}"]`)} />
                  </p>
                ) : null}
              </fieldset>
            );
          })}
          <div aria-live="polite">{falta ? <p className="aviso-campo">{PASO_MEDIR.falta}</p> : null}</div>
          {conIncorrectas ? <p className="nota">{INTENTOS.sinLimite}</p> : null}
          <p className="acciones-paso">
            <button type="submit" className="boton-primario">
              Comprobar
            </button>
            {conRespuestas ? <BotonReiniciar paso={2} alReiniciar={reiniciar} /> : null}
          </p>
        </form>
      )}
    </section>
  );
}
