/**
 * The estimate sheet of the pilot, filled in from what the reader chose and drew: where the lot is,
 * its land and each construction with every factor, and the total. An educational format, not an
 * official manifestación catastral: it asks for no name, address, cadastral key or lot number, and it
 * says so. Every figure comes from the engine already computed (vus-piloto.ts, dibujo.ts,
 * construcciones-piloto.ts); this component only lays them out and prints.
 */

import type { ValorConstruccionPiloto } from './construcciones-piloto.ts';
import { ESTIMA } from '../../content/estima/textos.ts';
import { dinero, medida, valorUnitario } from '../../lib/formato.ts';

type Lista = Extract<ValorConstruccionPiloto, { ok: true }>;

export interface RenglonConstruccion {
  readonly numero: number;
  readonly nombre: string;
  readonly desplante: string;
  readonly niveles: number;
  readonly antiguedad: string;
  readonly conservacion: string;
  readonly valor: Lista;
}

export interface CedulaProps {
  readonly fecha: string;
  readonly municipio: string;
  readonly ubicacion: string;
  readonly origen: string;
  readonly paginaSuelo: number | null;
  readonly superficieTerreno: string;
  readonly vus: string;
  readonly estimacionTerreno: string;
  readonly construcciones: readonly RenglonConstruccion[];
  readonly totalConstrucciones: string;
  readonly total: string;
  readonly practica: boolean;
}

export default function CedulaEstimacion(p: CedulaProps) {
  const C = ESTIMA.cedula;
  return (
    <section className="cedula-estimacion" aria-labelledby="cedula-titulo">
      <header className="cedula-encabezado">
        <h3 id="cedula-titulo">{C.titulo}</h3>
        <p className="cedula-formato">{C.formato}</p>
        <p>{C.fecha(p.fecha)}{p.practica ? ` · ${C.practica}` : ''}</p>
      </header>

      <h4>{C.ubicacionTitulo}</h4>
      <dl className="cedula-datos">
        <div><dt>{C.municipio}</dt><dd>{p.municipio}</dd></div>
        <div><dt>{C.zonaManzana}</dt><dd>{p.ubicacion}</dd></div>
        <div><dt>{C.clave}</dt><dd>{C.claveNoSePide}</dd></div>
      </dl>

      <h4>{C.terrenoTitulo}</h4>
      <dl className="cedula-datos">
        <div><dt>{C.superficieTerreno}</dt><dd className="cifra">{medida(p.superficieTerreno, 'm²')}</dd></div>
        <div><dt>{C.origen}</dt><dd>{p.origen}</dd></div>
        <div><dt>{C.vus}</dt><dd className="cifra">{valorUnitario(p.vus)}</dd></div>
        <div><dt>{C.factoresTerreno}</dt><dd>{C.sinFactores}</dd></div>
        <div><dt>{C.estimacionTerreno}</dt><dd className="cifra">{dinero(p.estimacionTerreno)}</dd></div>
      </dl>

      <h4>{C.construccionesTitulo}</h4>
      {p.construcciones.length === 0 ? (
        <p>{C.sinConstrucciones}</p>
      ) : (
        <div className="cedula-tabla" role="region" aria-label={C.construccionesTitulo} tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th scope="col">{C.col.numero}</th>
                <th scope="col">{C.col.tipologia}</th>
                <th scope="col">{C.col.desplante}</th>
                <th scope="col">{C.col.niveles}</th>
                <th scope="col">{C.col.construida}</th>
                <th scope="col">{C.col.antiguedad}</th>
                <th scope="col">{C.col.conservacion}</th>
                <th scope="col">{C.col.vuc}</th>
                <th scope="col">{C.col.fec}</th>
                <th scope="col">{C.col.fgc}</th>
                <th scope="col">{C.col.fn}</th>
                <th scope="col">{C.col.factor}</th>
                <th scope="col">{C.col.unitario}</th>
                <th scope="col">{C.col.valor}</th>
              </tr>
            </thead>
            <tbody>
              {p.construcciones.map((c) => (
                <tr key={c.numero}>
                  <th scope="row">{c.numero}</th>
                  <td>{c.valor.tipologia} · {c.nombre}</td>
                  <td className="cifra">{medida(c.desplante, 'm²')}</td>
                  <td className="cifra">{c.niveles}</td>
                  <td className="cifra">{medida(c.valor.superficieConstruida, 'm²')}</td>
                  <td>{c.antiguedad}</td>
                  <td>{c.conservacion}</td>
                  <td className="cifra">{valorUnitario(c.valor.vuc)}</td>
                  <td className="cifra">{c.valor.fec}</td>
                  <td className="cifra">{c.valor.fgc}</td>
                  <td className="cifra">{c.valor.fn}</td>
                  <td className="cifra">{c.valor.factor}</td>
                  <td className="cifra">{valorUnitario(c.valor.valorUnitarioAplicable)}</td>
                  <td className="cifra">{dinero(c.valor.valor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h4>{C.resumenTitulo}</h4>
      <dl className="cedula-datos">
        <div><dt>{C.estimacionTerreno}</dt><dd className="cifra">{dinero(p.estimacionTerreno)}</dd></div>
        <div><dt>{C.totalConstrucciones}</dt><dd className="cifra">{dinero(p.totalConstrucciones)}</dd></div>
        <div className="resultado-total"><dt>{C.total}</dt><dd className="cifra">{dinero(p.total)}</dd></div>
      </dl>

      <h4>{C.fuentesTitulo}</h4>
      <ul className="cedula-notas">
        <li>{p.paginaSuelo === null ? C.fuenteSuelo : C.fuenteSueloPagina(p.paginaSuelo)}</li>
        {p.construcciones.length > 0 ? <li>{C.fuenteConstruccion}</li> : null}
        {p.construcciones.length > 0 ? <li>{C.criterioSuperficie}</li> : null}
        {p.construcciones.some((c) => c.valor.vidaUtilSoloManual) ? <li>{C.vidaSoloManual}</li> : null}
        <li>{C.noOficial}</li>
      </ul>

      <button type="button" className="boton-secundario cedula-imprimir" onClick={() => window.print()}>
        {C.imprimir}
      </button>
    </section>
  );
}
