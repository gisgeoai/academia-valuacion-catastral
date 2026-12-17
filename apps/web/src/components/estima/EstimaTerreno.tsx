/**
 * The pilot «Estima tu terreno»: choose where the lot is, draw it over the base map, choose its
 * homogeneous area and read an approximate land estimate. The drawing proposes its block and the
 * street of its main access (ubicar-dibujo.ts); the reader confirms them. Figures come only from the
 * engine: the VUS by area or band (vus-piloto.ts → ubicarVus, sections 3.1–3.2) and the surface and
 * estimate (dibujo.ts, section 3.6), all in packages/motor-valuacion; this component shows
 * them with the es-MX formats and never stores what the reader types or draws.
 */

import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';

import type { PuntoGeografico } from '../../../../../packages/motor-valuacion/src/superficie-dibujada.ts';
import { ESTIMA, MOTIVO } from '../../content/estima/textos.ts';
import { dinero, medida, valorUnitario } from '../../lib/formato.ts';
import { enlaceAlDecreto } from '../../lib/normas.ts';
import { manzanasDeZona, zonasDe, type AreaHomogenea, type DatosMunicipio } from '../../lib/areas-homogeneas.ts';
import { VERTICES_MAXIMOS, agregarVertice, estadoConteo, estimar, type Forma, type Resultado } from './dibujo.ts';
import type { MapaDibujoControl } from './MapaDibujo.tsx';
import { callesJuntoAlDibujo, decodificarGeo, manzanaDelDibujo, type GeoMunicipio, type GeoMunicipioCodificado } from './ubicar-dibujo.ts';
import { callesConBanda, edicionEnPractica, manzanaDeArea, tablasDelMunicipio, vusDelPredio } from './vus-piloto.ts';

// MapLibre (about 1 MB) loads only when the map opens, so step 1 stays light.
const MapaDibujo = lazy(() => import('./MapaDibujo.tsx'));

export interface MunicipioOpcion {
  readonly codigo: string;
  readonly nombre: string;
}

const claveDeArea = (a: AreaHomogenea) => `${a.zona}|${a.cod}`;
const OTRA = '__otra__';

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
  const [aceptaPropuesta, setAceptaPropuesta] = useState(false);
  // The street of the main access, chosen for one block: '' not chosen, OTRA a street without a band,
  // else its name; and the band code where the decree publishes two values for that street.
  const [eleccion, setEleccion] = useState({ llave: '', calle: '', banda: '' });
  const [geo, setGeo] = useState<GeoMunicipio | null>(null);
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
    setGeo(null);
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

  // The blocks and band streets of the municipality, for the proposal; without them the reader
  // chooses as before. Requested when the map opens.
  useEffect(() => {
    if (codigo === '' || centro === null || geo !== null) return undefined;
    const cancelar = new AbortController();
    fetch(`/estima-tu-terreno/manzanas/${codigo}.json`, { signal: cancelar.signal })
      .then((r) => (r.ok ? (r.json() as Promise<GeoMunicipioCodificado>) : null))
      .then((g) => { if (g !== null) setGeo(decodificarGeo(g)); })
      .catch(() => undefined);
    return () => cancelar.abort();
  }, [codigo, centro, geo]);

  const borrarDibujo = () => {
    setVertices([]);
    setPendiente(null);
    setCerrado(false);
    setResultado(null);
    setAceptaPropuesta(false);
    setEleccion({ llave: '', calle: '', banda: '' });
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
  const tablas = useMemo(
    () => (datos === null ? null : tablasDelMunicipio(datos.codigo, datos.csvAreas, datos.csvBandas, edicionEnPractica(new Date()))),
    [datos],
  );
  const propuesta = useMemo(
    () => (geo !== null && cerrado ? manzanaDelDibujo(geo, vertices) : null),
    [geo, cerrado, vertices],
  );
  const codigoDeLista = datos?.areas.find((a) => claveDeArea(a) === area)?.cod;
  // The block the VUS is located with: chosen, proposed by the drawing and accepted, or, from the
  // list, any block of the chosen area (an area code has the same figures in every zone, V4 (b)).
  const desdeLista = ubicacion === 'no-conozco' && propuesta === null;
  const clave =
    tablas === null ? undefined
    : ubicacion === 'conozco' ? (zona !== '' && manzana !== '' ? { zona, manzana } : undefined)
    : ubicacion === 'no-conozco' && propuesta !== null ? (aceptaPropuesta ? { zona: propuesta.zona, manzana: propuesta.manzana } : undefined)
    : ubicacion === 'no-conozco' && aceptaSinManzana && codigoDeLista !== undefined ? manzanaDeArea(tablas, codigoDeLista)
    : undefined;
  const calles = useMemo(
    () => (tablas === null || clave === undefined || desdeLista ? [] : callesConBanda(tablas, clave.zona, clave.manzana)),
    [tablas, clave?.zona, clave?.manzana, desdeLista],
  );
  const sugeridas = useMemo(
    () => (geo === null || !cerrado || calles.length === 0 ? [] : callesJuntoAlDibujo(geo, vertices, calles.map((c) => c.calle))),
    [geo, cerrado, vertices, calles],
  );
  // A choice holds for the block it was made in; until then the nearest street with a band is proposed.
  const llave = clave === undefined ? '' : `${clave.zona}|${clave.manzana}`;
  const propia = eleccion.llave === llave;
  const calle = propia ? eleccion.calle : (sugeridas[0]?.calle ?? '');
  const banda = propia ? eleccion.banda : '';
  const setCalle = (c: string) => setEleccion({ llave, calle: c, banda: '' });
  const setBanda = (b: string) => setEleccion({ llave, calle, banda: b });
  const calleElegida = calle !== '' && calle !== OTRA && calles.some((c) => c.calle === calle) ? calle : undefined;
  const vusArea = tablas !== null && clave !== undefined ? vusDelPredio(tablas, clave) : null;
  const vus =
    tablas !== null && clave !== undefined
      ? vusDelPredio(tablas, { ...clave, ...(calleElegida === undefined ? {} : { calle: calleElegida }), ...(banda === '' ? {} : { codigoBanda: banda }) })
      : null;

  const reiniciar = () => setResultado(null);

  const calcular = () => {
    if (!cerrado) return setFalta(ESTIMA.faltaDibujo);
    if (!unaManzana) return setFalta(ESTIMA.faltaManzana);
    if (ubicacion === '') return setFalta(ESTIMA.faltaUbicacion);
    if (ubicacion === 'conozco' && clave === undefined) return setFalta(ESTIMA.faltaManzanaElegida);
    if (ubicacion === 'no-conozco' && propuesta !== null && !aceptaPropuesta) return setFalta(ESTIMA.faltaAceptarPropuesta);
    if (desdeLista && !aceptaSinManzana) return setFalta(ESTIMA.faltaAceptar);
    if (clave === undefined || vus === null) return setFalta(ESTIMA.faltaArea);
    if (calles.length > 0 && calle === '') return setFalta(ESTIMA.faltaCalle);
    if (!vus.ok) return setFalta(vus.motivo === 'banda-ambigua' ? ESTIMA.faltaBanda : vus.motivo === 'fuera-de-tabla' ? ESTIMA.fueraDeTabla : ESTIMA.faltaArea);
    setFalta(null);
    setResultado(estimar(vertices, vus.vus));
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
                  <select value={zona} onChange={(e) => { setZona(e.target.value); setManzana(''); reiniciar(); }}>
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
              {vusArea?.ok === true ? (
                <p className="area-asignada" role="status">{ESTIMA.areaAsignada(vusArea.codigoArea, vusArea.tipoArea, valorUnitario(vusArea.vus))}</p>
              ) : null}
            </div>
          ) : null}

          {ubicacion === 'no-conozco' && propuesta !== null ? (
            <div className="manzana-propuesta" role="region" aria-labelledby="estima-propuesta">
              <h3 id="estima-propuesta">{ESTIMA.propuestaTitulo}</h3>
              <p className="propuesta-clave">{ESTIMA.propuesta(propuesta.zona, propuesta.manzana)}</p>
              <p className="campo-ayuda">{ESTIMA.propuestaFuente}</p>
              {propuesta.tocaVarias ? <p className="aviso-varias">{ESTIMA.propuestaVarias}</p> : null}
              <label className="casilla">
                <input type="checkbox" checked={aceptaPropuesta} onChange={(e) => { setAceptaPropuesta(e.target.checked); reiniciar(); }} />
                <span>{ESTIMA.aceptoPropuesta}</span>
              </label>
              {aceptaPropuesta && vusArea?.ok === true ? (
                <p className="area-asignada" role="status">{ESTIMA.areaAsignada(vusArea.codigoArea, vusArea.tipoArea, valorUnitario(vusArea.vus))}</p>
              ) : null}
            </div>
          ) : null}

          {desdeLista && ubicacion === 'no-conozco' ? (
            <div className="aviso-sin-manzana" role="region" aria-labelledby="estima-aviso-sin-manzana">
              <h3 id="estima-aviso-sin-manzana">{ESTIMA.avisoSinManzanaTitulo}</h3>
              <p>{ESTIMA.avisoSinManzana}</p>
              <label className="casilla">
                <input type="checkbox" checked={aceptaSinManzana} onChange={(e) => { setAceptaSinManzana(e.target.checked); reiniciar(); }} />
                <span>{ESTIMA.aceptoSinManzana}</span>
              </label>
              {aceptaSinManzana ? (
                <label className="campo">
                  <span className="campo-etiqueta">{ESTIMA.area}</span>
                  <select value={area} onChange={(e) => { setArea(e.target.value); reiniciar(); }}>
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

          {calles.length > 0 ? (
            <fieldset className="calle-acceso" aria-describedby="estima-ayuda-calle">
              <legend>{ESTIMA.calleTitulo}</legend>
              <p id="estima-ayuda-calle" className="campo-ayuda">{ESTIMA.calleAyuda}</p>
              {calles.map((c) => (
                <label className="casilla" key={c.calle}>
                  <input type="radio" name="calle" checked={calle === c.calle} onChange={() => { setCalle(c.calle); reiniciar(); }} />
                  <span>
                    {c.calle}
                    {sugeridas.some((s) => s.calle === c.calle) ? <span className="calle-sugerida">{ESTIMA.calleSugerida}</span> : null}
                  </span>
                </label>
              ))}
              <label className="casilla">
                <input type="radio" name="calle" checked={calle === OTRA} onChange={() => { setCalle(OTRA); reiniciar(); }} />
                <span>{ESTIMA.calleOtra}</span>
              </label>
            </fieldset>
          ) : null}

          {vus?.ok === false && vus.motivo === 'banda-ambigua' ? (
            <fieldset className="banda-ambigua">
              <legend>{ESTIMA.bandaAmbiguaTitulo}</legend>
              <p className="campo-ayuda">{ESTIMA.bandaAmbigua}</p>
              {vus.candidatos.map((b) => (
                <label className="casilla" key={b.codigo}>
                  <input type="radio" name="banda" checked={banda === b.codigo} onChange={() => { setBanda(b.codigo); reiniciar(); }} />
                  <span>{ESTIMA.opcionBanda(b.codigo, valorUnitario(b.vus))}</span>
                </label>
              ))}
            </fieldset>
          ) : null}

          <button type="button" className="boton-primario" onClick={calcular}>
            {ESTIMA.calcular}
          </button>
          <p className="estima-falta" role="alert">{falta ?? ''}</p>

          {resultado !== null && vus?.ok === true && clave !== undefined ? (
            <div className="resultado-estimacion" role="status">
              {resultado.ok ? (
                <>
                  <h3>{ESTIMA.resultado}</h3>
                  <dl>
                    <div><dt>{ESTIMA.ubicacionResultado}</dt><dd>{desdeLista ? ESTIMA.areaSinCodigos : ESTIMA.ubicacion(clave.zona, clave.manzana)}</dd></div>
                    <div><dt>{ESTIMA.origenResultado}</dt><dd>{vus.origen === 'banda' && vus.calle !== null ? ESTIMA.origenBanda(vus.codigosBanda.join(', '), vus.calle) : ESTIMA.origenArea(vus.codigoArea, vus.tipoArea)}</dd></div>
                    <div><dt>{ESTIMA.superficie}</dt><dd className="cifra">{medida(resultado.superficieM2, 'm²')}</dd></div>
                    <div><dt>{ESTIMA.valorUnitario}</dt><dd className="cifra">{valorUnitario(resultado.valorUnitario)}</dd></div>
                    <div className="resultado-total"><dt>{ESTIMA.estimacion}</dt><dd className="cifra">{dinero(resultado.estimacion)}</dd></div>
                  </dl>
                  <p className="resultado-fuente">
                    {vus.pagina === null ? null : (
                      <a href={enlaceAlDecreto(vus.pagina)} target="_blank" rel="noopener noreferrer">
                        {ESTIMA.fuente(vus.pagina)}<span className="solo-lector">{ESTIMA.pdfOficial}</span>
                      </a>
                    )}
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
