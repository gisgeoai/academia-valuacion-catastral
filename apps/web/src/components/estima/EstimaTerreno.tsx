/**
 * The pilot «Estima tu terreno»: choose where the lot is, draw it over the base map, choose its
 * homogeneous area and read an approximate land estimate. Figures come only from the engine
 * (dibujo.ts → packages/motor-valuacion, docs/reglas-valuacion.md section 3.6); this component shows
 * them with the es-MX formats and never stores what the reader types or draws.
 */

import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';

import type { PuntoGeografico } from '../../../../../packages/motor-valuacion/src/superficie-dibujada.ts';
import { ESTIMA, MOTIVO } from '../../content/estima/textos.ts';
import { dinero, medida, valorUnitario } from '../../lib/formato.ts';
import { enlaceAlDecreto } from '../../lib/normas.ts';
import { areaDeManzana, manzanasDeZona, zonasDe, type AreaHomogenea, type DatosMunicipio } from '../../lib/areas-homogeneas.ts';
import { VERTICES_MAXIMOS, agregarVertice, estadoConteo, estimar, type Forma, type Resultado } from './dibujo.ts';
import type { MapaDibujoControl } from './MapaDibujo.tsx';

// MapLibre (about 1 MB) loads only when the map opens, so step 1 stays light.
const MapaDibujo = lazy(() => import('./MapaDibujo.tsx'));

export interface MunicipioOpcion {
  readonly codigo: string;
  readonly nombre: string;
}

const claveDeArea = (a: AreaHomogenea) => `${a.zona}|${a.cod}`;

export default function EstimaTerreno({ municipios }: { municipios: readonly MunicipioOpcion[] }) {
  // Step 1: where.
  const [codigo, setCodigo] = useState('');
  const [datos, setDatos] = useState<DatosMunicipio | null>(null);
  const [carga, setCarga] = useState<'nada' | 'cargando' | 'error'>('nada');
  const [lugar, setLugar] = useState('');
  const [centro, setCentro] = useState<PuntoGeografico | null>(null);
  const cache = useRef(new Map<string, DatosMunicipio>());

  // Step 2: the drawing.
  const [forma, setForma] = useState<Forma>('rectangulo');
  const [vertices, setVertices] = useState<readonly PuntoGeografico[]>([]);
  const [pendiente, setPendiente] = useState<PuntoGeografico | null>(null);
  const [cerrado, setCerrado] = useState(false);
  const mapa = useRef<MapaDibujoControl>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const [instruccionesVistas, setInstruccionesVistas] = useState(false);

  // Step 3: the area and the result.
  const [unaManzana, setUnaManzana] = useState(false);
  // «conozco»: the reader chooses zone and block and the area follows; «no-conozco»: after accepting
  // the notice, the reader chooses the area from the whole list.
  const [ubicacion, setUbicacion] = useState<'' | 'conozco' | 'no-conozco'>('');
  const [zona, setZona] = useState('');
  const [manzana, setManzana] = useState('');
  const [aceptaSinManzana, setAceptaSinManzana] = useState(false);
  const [area, setArea] = useState('');
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [falta, setFalta] = useState<string | null>(null);

  // One request per municipality, kept for the visit; a newer choice cancels an older request.
  useEffect(() => {
    setDatos(null);
    setLugar('');
    setCentro(null);
    setArea('');
    setZona('');
    setManzana('');
    if (codigo === '') return undefined;
    const guardado = cache.current.get(codigo);
    if (guardado !== undefined) {
      setDatos(guardado);
      setCarga('nada');
      return undefined;
    }
    const cancelar = new AbortController();
    setCarga('cargando');
    fetch(`/estima-tu-terreno/datos/${codigo}.json`, { signal: cancelar.signal })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<DatosMunicipio>;
      })
      .then((d) => {
        cache.current.set(codigo, d);
        setDatos(d);
        setCarga('nada');
      })
      .catch((e: unknown) => {
        if (!(e instanceof DOMException && e.name === 'AbortError')) setCarga('error');
      });
    return () => cancelar.abort();
  }, [codigo]);

  const borrarDibujo = () => {
    setVertices([]);
    setPendiente(null);
    setCerrado(false);
    setResultado(null);
  };

  const verMapa = () => {
    const l = datos?.lugares.find((x) => `${x.lon},${x.lat}` === lugar);
    if (l === undefined) return;
    borrarDibujo();
    setCentro({ lon: l.lon, lat: l.lat });
  };

  // The instructions open the first time the map appears, and again on request.
  useEffect(() => {
    if (centro !== null && !instruccionesVistas) {
      dialogo.current?.showModal();
      setInstruccionesVistas(true);
    }
  }, [centro, instruccionesVistas]);

  const alPunto = (punto: PuntoGeografico) => {
    if (cerrado) return;
    const r = agregarVertice(forma, vertices, pendiente, punto);
    setVertices(r.vertices);
    setPendiente(r.esquinaPendiente);
    setResultado(null);
    if (forma === 'rectangulo' && r.vertices.length === 4) setCerrado(true);
  };

  const deshacer = () => {
    setResultado(null);
    if (pendiente !== null) return setPendiente(null);
    if (forma === 'rectangulo') return borrarDibujo();
    setCerrado(false);
    setVertices(vertices.slice(0, -1));
  };

  const cambiarForma = (f: Forma) => {
    setForma(f);
    borrarDibujo();
  };

  const zonas = useMemo(() => (datos === null ? [] : zonasDe(datos.areas)), [datos]);
  const manzanas = useMemo(() => (datos === null || zona === '' ? [] : manzanasDeZona(datos.areas, zona)), [datos, zona]);
  const areaPorManzana = datos !== null && zona !== '' && manzana !== '' ? areaDeManzana(datos.areas, zona, manzana) : undefined;
  const areaDeLista = datos?.areas.find((a) => claveDeArea(a) === area);
  const areaElegida = ubicacion === 'conozco' ? areaPorManzana : ubicacion === 'no-conozco' && aceptaSinManzana ? areaDeLista : undefined;

  const calcular = () => {
    if (!cerrado) return setFalta(ESTIMA.faltaDibujo);
    if (!unaManzana) return setFalta(ESTIMA.faltaManzana);
    if (ubicacion === '') return setFalta(ESTIMA.faltaUbicacion);
    if (ubicacion === 'conozco' && areaElegida === undefined) return setFalta(ESTIMA.faltaManzanaElegida);
    if (ubicacion === 'no-conozco' && !aceptaSinManzana) return setFalta(ESTIMA.faltaAceptar);
    if (areaElegida === undefined) return setFalta(ESTIMA.faltaArea);
    setFalta(null);
    setResultado(estimar(vertices, areaElegida.vus));
  };

  const conteo = estadoConteo(vertices.length);
  const lugarElegido = datos?.lugares.find((x) => `${x.lon},${x.lat}` === lugar);

  return (
    <>
      <section className="estima-paso" aria-labelledby="estima-paso-1">
        <h2 id="estima-paso-1">1. {ESTIMA.paso1}</h2>
        <div className="estima-campos">
          <label className="campo">
            <span className="campo-etiqueta">{ESTIMA.municipio}</span>
            <select value={codigo} onChange={(e) => setCodigo(e.target.value)}>
              <option value="">{ESTIMA.elegirMunicipio}</option>
              {municipios.map((m) => (
                <option key={m.codigo} value={m.codigo}>{m.nombre}</option>
              ))}
            </select>
          </label>
          <label className="campo">
            <span className="campo-etiqueta">{ESTIMA.lugar}</span>
            <select value={lugar} onChange={(e) => setLugar(e.target.value)} disabled={datos === null} aria-describedby="estima-ayuda-lugar">
              <option value="">{ESTIMA.elegirLugar}</option>
              {datos?.lugares.map((l) => (
                <option key={`${l.lon},${l.lat}`} value={`${l.lon},${l.lat}`}>{l.name}</option>
              ))}
            </select>
            <span id="estima-ayuda-lugar" className="campo-ayuda">{ESTIMA.ayudaLugar}</span>
          </label>
        </div>
        <p className="estima-estado" role="status">
          {carga === 'cargando' ? ESTIMA.cargando : carga === 'error' ? ESTIMA.errorCarga : ''}
        </p>
        <button type="button" className="boton-primario" onClick={verMapa} disabled={lugarElegido === undefined}>
          {ESTIMA.verMapa}
        </button>
      </section>

      {datos !== null && centro !== null ? (
        <section className="estima-paso" aria-labelledby="estima-paso-2">
          <div className="estima-encabezado">
            <h2 id="estima-paso-2">2. {ESTIMA.paso2}</h2>
            <button type="button" className="boton-secundario" onClick={() => dialogo.current?.showModal()}>
              {ESTIMA.comoDibujar}
            </button>
          </div>
          <fieldset className="selector-forma">
            <legend>{ESTIMA.forma}</legend>
            <label>
              <input type="radio" name="forma" checked={forma === 'rectangulo'} onChange={() => cambiarForma('rectangulo')} />
              <span>{ESTIMA.rectangulo}</span> <span className="selector-forma-ayuda">{ESTIMA.rectanguloAyuda}</span>
            </label>
            <label>
              <input type="radio" name="forma" checked={forma === 'poligono'} onChange={() => cambiarForma('poligono')} />
              <span>{ESTIMA.poligono}</span> <span className="selector-forma-ayuda">{ESTIMA.poligonoAyuda}</span>
            </label>
          </fieldset>

          <Suspense fallback={<div className="lienzo-mapa" aria-busy="true" />}>
          <MapaDibujo
            ref={mapa}
            bbox={datos.bbox}
            centro={centro}
            vertices={vertices}
            cerrado={cerrado}
            esquinaPendiente={pendiente}
            etiqueta={ESTIMA.mapaEtiqueta}
            textoSinMapa={ESTIMA.sinMapa}
            onPunto={alPunto}
          />
          </Suspense>

          <div className="barra-dibujo">
            <button type="button" className="boton-secundario" onClick={() => { const c = mapa.current?.centro(); if (c) alPunto(c); }} disabled={cerrado || vertices.length >= VERTICES_MAXIMOS}>
              {ESTIMA.agregarCentro}
            </button>
            <button type="button" className="boton-secundario" onClick={deshacer} disabled={vertices.length === 0 && pendiente === null}>
              {ESTIMA.deshacer}
            </button>
            {forma === 'poligono' ? (
              <button type="button" className="boton-secundario" onClick={() => { setCerrado(true); setResultado(null); }} disabled={cerrado || vertices.length < 3}>
                {ESTIMA.cerrar}
              </button>
            ) : null}
            <button type="button" className="boton-secundario" onClick={borrarDibujo} disabled={vertices.length === 0 && pendiente === null}>
              {ESTIMA.borrar}
            </button>
          </div>

          <div className="estado-dibujo" role="status">
            <p className={`contador-vertices contador-${conteo}`}>{ESTIMA.conteo(vertices.length, VERTICES_MAXIMOS)}</p>
            {pendiente !== null ? <p>{ESTIMA.esquinaPendiente}</p> : null}
            {cerrado ? <p>{ESTIMA.cerrado}</p> : null}
            {!cerrado && conteo !== 'normal' ? (
              <p className={`aviso-cerrar-poligono aviso-${conteo}`}>{conteo === 'limite' ? ESTIMA.avisoLimite : ESTIMA.avisoCerca}</p>
            ) : null}
          </div>

          {vertices.length > 0 ? (
            <details className="lista-vertices">
              <summary>{ESTIMA.verticesTitulo(vertices.length)}</summary>
              <ol>
                {vertices.map((v, i) => (
                  <li key={i} data-lon={v.lon} data-lat={v.lat}>
                    {v.lat.toFixed(6)}, {v.lon.toFixed(6)}
                  </li>
                ))}
              </ol>
            </details>
          ) : null}
        </section>
      ) : null}

      {datos !== null && centro !== null ? (
        <section className="estima-paso" aria-labelledby="estima-paso-3">
          <h2 id="estima-paso-3">3. {ESTIMA.paso3}</h2>
          <label className="casilla">
            <input type="checkbox" checked={unaManzana} onChange={(e) => { setUnaManzana(e.target.checked); setResultado(null); }} aria-describedby="estima-ayuda-manzana" />
            <span>{ESTIMA.unaManzana}</span>
          </label>
          <p id="estima-ayuda-manzana" className="campo-ayuda">{ESTIMA.unaManzanaAyuda}</p>

          <fieldset className="ubicar-manzana">
            <legend>{ESTIMA.ubicacionTitulo}</legend>
            <label className="casilla">
              <input type="radio" name="ubicacion" checked={ubicacion === 'conozco'} onChange={() => { setUbicacion('conozco'); setResultado(null); }} aria-describedby="estima-ayuda-conozco" />
              <span>{ESTIMA.conozco}</span>
            </label>
            <p id="estima-ayuda-conozco" className="campo-ayuda">{ESTIMA.conozcoAyuda}</p>
            <label className="casilla">
              <input type="radio" name="ubicacion" checked={ubicacion === 'no-conozco'} onChange={() => { setUbicacion('no-conozco'); setResultado(null); }} />
              <span>{ESTIMA.noConozco}</span>
            </label>
          </fieldset>

          {ubicacion === 'conozco' ? (
            <div className="buscar-area">
              <div className="estima-campos">
                <label className="campo campo-medio">
                  <span className="campo-etiqueta">{ESTIMA.zona}</span>
                  <select value={zona} onChange={(e) => { setZona(e.target.value); setManzana(''); setResultado(null); }}>
                    <option value="">{ESTIMA.elegirZona}</option>
                    {zonas.map((z) => <option key={z} value={z}>{z}</option>)}
                  </select>
                </label>
                <label className="campo campo-medio">
                  <span className="campo-etiqueta">{ESTIMA.manzana}</span>
                  <select value={manzana} onChange={(e) => { setManzana(e.target.value); setResultado(null); }} disabled={zona === ''}>
                    <option value="">{ESTIMA.elegirManzana}</option>
                    {manzanas.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </label>
              </div>
              {areaPorManzana !== undefined ? (
                <p className="area-asignada" role="status">{ESTIMA.areaAsignada(areaPorManzana.cod, areaPorManzana.tipo, valorUnitario(areaPorManzana.vus))}</p>
              ) : null}
            </div>
          ) : null}

          {ubicacion === 'no-conozco' ? (
            <div className="aviso-sin-manzana" role="region" aria-labelledby="estima-aviso-sin-manzana">
              <h3 id="estima-aviso-sin-manzana">{ESTIMA.avisoSinManzanaTitulo}</h3>
              <p>{ESTIMA.avisoSinManzana}</p>
              <label className="casilla">
                <input type="checkbox" checked={aceptaSinManzana} onChange={(e) => { setAceptaSinManzana(e.target.checked); setResultado(null); }} />
                <span>{ESTIMA.aceptoSinManzana}</span>
              </label>
              {aceptaSinManzana ? (
                <label className="campo">
                  <span className="campo-etiqueta">{ESTIMA.area}</span>
                  <select value={area} onChange={(e) => { setArea(e.target.value); setResultado(null); }}>
                    <option value="">{ESTIMA.elegirArea}</option>
                    {datos.areas.map((a) => (
                      <option key={claveDeArea(a)} value={claveDeArea(a)}>
                        {ESTIMA.opcionArea(a.cod, a.zona, a.tipo, valorUnitario(a.vus))}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </div>
          ) : null}

          <button type="button" className="boton-primario" onClick={calcular}>
            {ESTIMA.calcular}
          </button>
          <p className="estima-falta" role="alert">{falta ?? ''}</p>

          {resultado !== null && areaElegida !== undefined ? (
            <div className="resultado-estimacion" role="status">
              {resultado.ok ? (
                <>
                  <h3>{ESTIMA.resultado}</h3>
                  <dl>
                    <div><dt>{ESTIMA.areaResultado}</dt><dd>{ubicacion === 'conozco' ? `${areaElegida.cod} · zona ${zona}, manzana ${manzana}` : `${areaElegida.cod} · zona ${areaElegida.zona}`}{ubicacion === 'no-conozco' ? <span className="area-sin-codigos"> {ESTIMA.areaSinCodigos}</span> : null}</dd></div>
                    <div><dt>{ESTIMA.superficie}</dt><dd className="cifra">{medida(resultado.superficieM2, 'm²')}</dd></div>
                    <div><dt>{ESTIMA.valorUnitario}</dt><dd className="cifra">{valorUnitario(resultado.valorUnitario)}</dd></div>
                    <div className="resultado-total"><dt>{ESTIMA.estimacion}</dt><dd className="cifra">{dinero(resultado.estimacion)}</dd></div>
                  </dl>
                  <p className="resultado-fuente">
                    <a href={enlaceAlDecreto(areaElegida.pagina)} target="_blank" rel="noopener noreferrer">
                      {ESTIMA.fuente(areaElegida.pagina)}<span className="solo-lector">{ESTIMA.pdfOficial}</span>
                    </a>
                  </p>
                  <p className="aviso-estimacion">{ESTIMA.avisoResultado}</p>
                  <p className="resultado-criterio">{ESTIMA.criterioResultado}</p>
                  <aside className="gancho-comercial" aria-labelledby="estima-gancho">
                    <h4 id="estima-gancho">{ESTIMA.ganchoTitulo} <span className="pestana-nota">{ESTIMA.ganchoNota}</span></h4>
                    <p>{ESTIMA.gancho}</p>
                    <a href="/valor-comercial/">{ESTIMA.ganchoEnlace}</a>
                  </aside>
                </>
              ) : (
                <p className="aviso-rechazo">{MOTIVO[resultado.motivo]}</p>
              )}
            </div>
          ) : null}
        </section>
      ) : null}

      <dialog ref={dialogo} className="dialogo-instrucciones" aria-labelledby="estima-instrucciones">
        <h2 id="estima-instrucciones">{ESTIMA.instruccionesTitulo}</h2>
        <ol>
          {ESTIMA.instrucciones.map(([titulo, texto]) => (
            <li key={titulo}>
              <strong>{titulo}.</strong> {texto}
            </li>
          ))}
        </ol>
        <form method="dialog">
          <button type="submit" className="boton-primario">{ESTIMA.entendido}</button>
        </form>
      </dialog>
    </>
  );
}
