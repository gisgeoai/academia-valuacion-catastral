/** Pieces shared by the steps of the simulator: the source chip, the citations and the epigraphs. */

import type { Cita } from '../../../../../packages/motor-valuacion/src/ejercicio-ubicar.ts';
import { quienConfirma } from '../../content/criterio.ts';
import type { TextoDeError } from '../../content/simulador/ubicar.ts';
import { textoFuente, type Fuente } from '../../lib/casos.ts';
import { enlaceAlDecreto, enlaceDeCita } from '../../lib/normas.ts';
import type { EstadoPaso } from './maquina.ts';

export const EPIGRAFE: Readonly<Record<EstadoPaso, string>> = {
  pendiente: '',
  'en-curso': ' · EN CURSO',
  valido: ' · LISTO',
  error: ' · REVISAR',
  bloqueado: ' · BLOQUEADO',
};

function textoCita(c: Cita): string {
  return c.fuente === 'criterio' ? `criterio: ${quienConfirma(c.referencia)}` : `${c.fuente} ${c.referencia}`;
}

/** A citation with the link to its official text; a criterio says who confirms it instead. */
export function CitaNormativa({ cita }: { cita: Cita }) {
  if (cita.fuente === 'criterio') return <span className="etiqueta-criterio">{textoCita(cita)}</span>;
  return (
    <span className="cita-normativa">
      <a href={enlaceDeCita(cita) ?? undefined} target="_blank" rel="noopener noreferrer">
        {textoCita(cita)}
        <span className="solo-lector"> (PDF oficial, abre en otra pestaña)</span>
      </a>
    </span>
  );
}

/**
 * The source chip. A link to the decree at the record's page, except inside a radio option's label:
 * a link there would add a tab stop between the choice and «Comprobar» and sit inside a label.
 */
export function ChipFuente({ fuente, ejercicio, enlace = true }: { fuente: Fuente | undefined; ejercicio: number; enlace?: boolean }) {
  if (!enlace) return <span className="chip-fuente">{textoFuente(fuente, ejercicio)}</span>;
  return (
    <a className="chip-fuente" href={enlaceAlDecreto(fuente?.page)} target="_blank" rel="noopener noreferrer">
      {textoFuente(fuente, ejercicio)}
      <span className="solo-lector"> (PDF oficial, abre en otra pestaña)</span>
    </a>
  );
}

/** error-explicado (DESIGN.md section 9): what happened, the rule, what to do and, if any, the candidates. */
export function ErrorExplicado({ id, texto, citas, children }: { id: string; texto: TextoDeError; citas: readonly Cita[]; children?: React.ReactNode }) {
  return (
    <div className="error-explicado" id={id}>
      <p className="etiqueta">
        <span aria-hidden="true">! </span>REVISAR
      </p>
      <p>{texto.quePaso}</p>
      <p className="citas">
        Regla:{' '}
        {citas.map((c, i) => (
          <span key={textoCita(c)}>
            {i > 0 ? '; ' : ''}
            <CitaNormativa cita={c} />
          </span>
        ))}
      </p>
      <p>{texto.queHacer}</p>
      {children}
    </div>
  );
}
