/**
 * The guide of a step (DESIGN.md section 8, `guia-paso`): its ideas and its formulas in native
 * <details>, closed until the student opens them. Teaching text from content/simulador/guias.ts; it
 * shows no figure of the case and computes nothing.
 *
 * Where the student is lives only in the progress bar (AvancePasos.tsx); how the calculation goes on
 * lives only in the route at the end of the panel (RutaDelCalculo), from step 1 to step 5.
 */

import { GUIA, GUIAS, RUTA_DEL_CALCULO, SIMBOLOS, simbolosDe, type Formula, type NumeroDePaso } from '../../content/simulador/guias.ts';
import { PASOS_DISPONIBLES, TITULOS_PASOS } from './maquina.ts';
import { CitaNormativa } from './piezas.tsx';

function Ideas({ paso }: { paso: NumeroDePaso }) {
  return (
    <ul className="guia-ideas">
      {GUIAS[paso].ideas.map((i) => (
        <li key={i.titulo}>
          <strong>{i.titulo}.</strong> {i.texto}
        </li>
      ))}
    </ul>
  );
}

function FormulaExplicada({ numero, formula }: { numero: string; formula: Formula }) {
  const simbolos = simbolosDe(formula.expresion);
  return (
    <li>
      <p className="guia-formula-nombre">
        <span className="clave">{numero}</span> {formula.nombre}
      </p>
      <p className="guia-expresion">{formula.expresion}</p>
      <p>
        {formula.enPalabras} <CitaNormativa cita={formula.cita} />
      </p>
      {simbolos.length === 0 ? null : (
        <>
          <p className="guia-donde">{GUIA.donde}</p>
          <dl className="guia-simbolos">
            {simbolos.map((s) => (
              <div key={s}>
                <dt className="clave">{s}</dt>
                <dd>{SIMBOLOS[s]}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </li>
  );
}

function Formulas({ paso }: { paso: NumeroDePaso }) {
  let n = 0;
  return (
    <ol className="guia-etapas">
      {GUIAS[paso].etapas.map((e) => (
        <li key={e.titulo}>
          <p className="guia-etapa">{e.titulo}</p>
          <ol className="guia-formulas">
            {e.formulas.map((f) => (
              <FormulaExplicada key={f.nombre} numero={`${paso}.${++n}`} formula={f} />
            ))}
          </ol>
        </li>
      ))}
    </ol>
  );
}

/** The anchor of the guide of an open step, for the route to point at it. */
export const anclaDeGuia = (paso: NumeroDePaso): string => `guia-${paso}`;

/** Inside an open step: the ideas and the formulas, each on its own. */
export function GuiaPaso({ paso }: { paso: NumeroDePaso }) {
  return (
    <div className="guia-paso" id={anclaDeGuia(paso)} tabIndex={-1} data-guia={paso}>
      <details>
        <summary>{GUIA.ideas}</summary>
        <Ideas paso={paso} />
      </details>
      <details>
        <summary>{GUIA.formulas}</summary>
        <Formulas paso={paso} />
      </details>
    </div>
  );
}

/**
 * The route of the calculation, steps 1 to 5 in order: the one place to read ahead. An open step
 * points to its guide instead of repeating it; the others open here with their ideas and formulas.
 * `pasos` are the steps not open yet.
 */
export function PasosSiguientes({ pasos, detenido }: { pasos: readonly NumeroDePaso[]; detenido: boolean }) {
  const cerrados = new Set(pasos);
  return (
    <section className="guia-siguientes" aria-labelledby="pasos-siguientes">
      <h2 id="pasos-siguientes">{GUIA.ruta}</h2>
      <p className="instruccion">{detenido ? GUIA.rutaDetenido : GUIA.rutaIntro}</p>
      <ol className="guia-paso guia-ruta">
        {RUTA_DEL_CALCULO.map(({ paso, texto }) => {
          const titulo = `Paso ${paso}: ${TITULOS_PASOS[paso - 1]}`;
          if (!cerrados.has(paso)) {
            return (
              <li key={paso} className="guia-ruta-abierto">
                <a href={`#${anclaDeGuia(paso)}`}>{titulo}</a>
                <p>
                  {texto} {GUIA.verGuia}.
                </p>
              </li>
            );
          }
          return (
            <li key={paso}>
              <details data-guia={paso}>
                <summary>
                  {titulo}
                  {paso > PASOS_DISPONIBLES ? <span className="guia-sin-practica"> · {GUIA.sinPractica}</span> : null}
                </summary>
                <p className="guia-tramo">{texto}</p>
                <h3>{GUIA.ideas}</h3>
                <Ideas paso={paso} />
                <h3>{GUIA.formulas}</h3>
                <Formulas paso={paso} />
              </details>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
