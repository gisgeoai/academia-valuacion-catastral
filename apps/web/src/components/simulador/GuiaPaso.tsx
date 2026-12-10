/**
 * The guide of a step (DESIGN.md section 8, `guia-paso`): its ideas and its formulas in native
 * <details>, closed until the student opens them. Teaching text from content/simulador/guias.ts; it
 * shows no figure of the case and computes nothing.
 */

import { GUIA, GUIAS, MAPA_DEL_CALCULO, SIMBOLOS, simbolosDe, type Formula, type Nodo, type NumeroDePaso } from '../../content/simulador/guias.ts';
import { TITULOS_PASOS } from './maquina.ts';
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

function RamaDelMapa({ nodo, paso, marca }: { nodo: Nodo; paso: NumeroDePaso; marca: string }) {
  const actual = nodo.paso === paso;
  return (
    <li>
      <span className={actual ? 'guia-nodo guia-nodo-actual' : 'guia-nodo'}>
        <span className="etiqueta">{`PASO ${nodo.paso}${actual ? ` · ${marca}` : ''}`}</span> {nodo.texto}
      </span>
      {nodo.partes === undefined ? null : (
        <ul>
          {nodo.partes.map((p) => (
            <RamaDelMapa key={p.paso} nodo={p} paso={paso} marca={marca} />
          ))}
        </ul>
      )}
    </li>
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

function Formulas({ paso, marca }: { paso: NumeroDePaso; marca: string }) {
  let n = 0;
  return (
    <>
      <p className="guia-etapa">{GUIA.mapa}</p>
      <ul className="guia-mapa">
        <RamaDelMapa nodo={MAPA_DEL_CALCULO} paso={paso} marca={marca} />
      </ul>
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
    </>
  );
}

/** Inside an open step: the ideas and the formulas, each on its own. */
export function GuiaPaso({ paso }: { paso: NumeroDePaso }) {
  return (
    <div className="guia-paso" data-guia={paso}>
      <details>
        <summary>{GUIA.ideas}</summary>
        <Ideas paso={paso} />
      </details>
      <details>
        <summary>{GUIA.formulas}</summary>
        <Formulas paso={paso} marca={GUIA.aqui.toUpperCase()} />
      </details>
    </div>
  );
}

/** The steps that are not open yet, to read ahead. */
export function PasosSiguientes({ pasos, detenido }: { pasos: readonly NumeroDePaso[]; detenido: boolean }) {
  return (
    <section className="guia-siguientes" aria-labelledby="pasos-siguientes">
      <h2 id="pasos-siguientes">{GUIA.siguientes}</h2>
      <p className="instruccion">{detenido ? GUIA.siguientesDetenido : GUIA.siguientesIntro}</p>
      <div className="guia-paso">
        {pasos.map((p) => (
          <details key={p} data-guia={p}>
            <summary>{`Paso ${p}: ${TITULOS_PASOS[p - 1]}`}</summary>
            <h3>{GUIA.ideas}</h3>
            <Ideas paso={p} />
            <h3>{GUIA.formulas}</h3>
            <Formulas paso={p} marca={GUIA.esteEs.toUpperCase()} />
          </details>
        ))}
      </div>
    </section>
  );
}
