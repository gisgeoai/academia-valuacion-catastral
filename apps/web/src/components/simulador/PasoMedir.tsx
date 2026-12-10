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
import { ERRORES_MEDIR, MEDIDAS_TEXTO, PASO_MEDIR } from '../../content/simulador/medir.ts';
import type { MedirCaso } from '../../lib/casos.ts';
import { medida as conUnidad } from '../../lib/formato.ts';
import { GuiaPaso } from './GuiaPaso.tsx';
import type { EstadoPaso } from './maquina.ts';
import { ChipFuente, CitaNormativa, EPIGRAFE, ErrorExplicado, IconoSvg } from './piezas.tsx';

interface Props {
  readonly medir: MedirCaso;
  readonly ejercicio: number;
  readonly estado: EstadoPaso;
  readonly comparaciones: Partial<RespuestaMedidas>;
  readonly errores: readonly ErrorMedida[];
  readonly falta: boolean;
  readonly alComparar: (medida: Medida, comparacion: Comparacion) => void;
  readonly alComprobar: () => void;
}

const COMPARACIONES: readonly Comparacion[] = ['sin-demerito', 'con-demerito', 'no-se-compara'];

export default function PasoMedir({ medir, ejercicio, estado, comparaciones, errores, falta, alComparar, alComprobar }: Props) {
  const grupo = useId();
  const formulario = useRef<HTMLFormElement | null>(null);
  const resultado = useRef<HTMLDivElement | null>(null);
  const terminado = estado === 'valido';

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
    <section className={`paso estado-${estado}`} aria-labelledby={`${grupo}-titulo`}>
      <p className="etiqueta">{`PASO 2${EPIGRAFE[estado]}`}</p>
      <h2 id={`${grupo}-titulo`} className="con-icono">
        <IconoSvg nombre="medir" />
        {PASO_MEDIR.titulo}
      </h2>
      <GuiaPaso paso={2} />

      {terminado ? (
        <div className="resultado" role="status" tabIndex={-1} ref={resultado}>
          <p>
            <span aria-hidden="true">✓ </span>
            {PASO_MEDIR.correcto}
          </p>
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
        </div>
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
                </div>
                {COMPARACIONES.map((c) => (
                  <label key={c} className="opcion">
                    <input type="radio" name={`${grupo}-${m}`} value={c} checked={comparaciones[m] === c} onChange={() => alComparar(m, c)} />
                    <span className="opcion-texto">{texto.opciones[c]}</span>
                  </label>
                ))}
              </fieldset>
            );
          })}
          <div aria-live="polite">{falta ? <p className="aviso-campo">{PASO_MEDIR.falta}</p> : null}</div>
          <button type="submit" className="boton-primario">
            Comprobar
          </button>
        </form>
      )}
    </section>
  );
}
