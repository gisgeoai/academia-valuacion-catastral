/**
 * The progress of the simulator (DESIGN.md section 8, `avance-pasos`): the one place that says where
 * the student is among the five steps. A 6 px bar per step with its number and name, its state in
 * words for a screen reader, and a sign for valid, error and blocked (never color alone, section 9).
 * The step itself keeps its own epigraph («PASO 1 · EN CURSO»).
 */

import { TITULOS_PASOS, type Avance, type EstadoPaso, type Paso } from './maquina.ts';
import { IconoSvg } from './piezas.tsx';

const ESTADO_EN_PALABRAS: Readonly<Record<EstadoPaso, string>> = {
  pendiente: 'aún sin práctica',
  'en-curso': 'en curso',
  valido: 'listo',
  error: 'revisar',
  bloqueado: 'bloqueado',
};

function Signo({ estado }: { estado: EstadoPaso }) {
  if (estado === 'valido') return <span className="avance-signo" aria-hidden="true">✓</span>;
  if (estado === 'error') return <span className="avance-signo" aria-hidden="true">!</span>;
  if (estado === 'bloqueado') return <IconoSvg nombre="candado" />;
  return null;
}

export function AvancePasos({ avance, pasos }: { avance: Avance; pasos: readonly Paso[] }) {
  const actual = pasos[avance.paso - 1];
  // A case that ends at step 1, or a step not in the simulator yet, says so under the bar.
  const nota = avance.situacion === 'detenido' ? pasos.find((p) => p.estado === 'bloqueado')?.nota : actual?.estado === 'pendiente' ? actual.nota : undefined;
  return (
    <nav aria-label="Pasos del simulador" className="avance-nav">
      <p className="avance">
        Paso {avance.paso} de {TITULOS_PASOS.length} · {actual?.titulo}
        {actual === undefined ? null : `, ${ESTADO_EN_PALABRAS[actual.estado]}`}
      </p>
      <ol className="avance-pasos">
        {pasos.map((p) => (
          <li key={p.numero} className={`avance-paso estado-${p.estado}`} aria-current={p.numero === avance.paso ? 'step' : undefined}>
            <span className="avance-numero">{p.numero}</span>{' '}
            <span className="avance-titulo">{p.titulo}</span>
            <Signo estado={p.estado} />
            <span className="solo-lector">: {ESTADO_EN_PALABRAS[p.estado]}</span>
          </li>
        ))}
      </ol>
      {nota === undefined ? null : <p className="avance-nota">{nota}</p>}
    </nav>
  );
}
