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
import { VERTICES_MAXIMOS, agregarVertice, estadoConteo, estimar, medir, type Forma, type MotivoRechazo, type Resultado } from './dibujo.ts';
import type { DibujoFijo, MapaDibujoControl } from './MapaDibujo.tsx';
import CedulaEstimacion, { type RenglonConstruccion } from './CedulaEstimacion.tsx';
import { nombresCsv, valoresCsv } from './catalogo-construccion.ts';
import { IconoSvg } from '../simulador/piezas.tsx';
import { enlaceAlGlosario, primeraOracion, tipologiasDelCsv } from '../../lib/tipologias.ts';
import {
  ANIOS,
  ANIOS_MAS_DE_80,
  CONSERVACION,
  NIVELES,
  catalogoConstruccion,
  categorias,
  clases,
  sumaEstimacion,
  usos,
  valuarConstruccion,
  type ValorConstruccionPiloto,
} from './construcciones-piloto.ts';
import type { GradoConservacion } from '../../../../../packages/motor-valuacion/src/construccion.ts';
import { callesJuntoAlDibujo, dentro, decodificarGeo, manzanaDelDibujo, type GeoMunicipio, type GeoMunicipioCodificado } from './ubicar-dibujo.ts';
import { callesConBanda, edicionEnPractica, manzanaDeArea, tablasDelMunicipio, vusDelPredio } from './vus-piloto.ts';

// MapLibre (about 1 MB) loads only when the map opens, so step 1 stays light.
const MapaDibujo = lazy(() => import('./MapaDibujo.tsx'));

export interface MunicipioOpcion {
  readonly codigo: string;
  readonly nombre: string;
}

const claveDeArea = (a: AreaHomogenea) => `${a.zona}|${a.cod}`;

interface Dibujo {
  readonly forma: Forma;
  readonly vertices: readonly PuntoGeografico[];
  readonly pendiente: PuntoGeografico | null;
  readonly cerrado: boolean;
}
const DIBUJO_VACIO: Dibujo = { forma: 'rectangulo', vertices: [], pendiente: null, cerrado: false };

/** What the reader chooses for one construction: every field a list, nothing typed. */
interface Ficha {
  readonly uso: string;
  readonly clase: string;
  readonly tipologia: string;
  readonly niveles: number;
  readonly anios: string;
  readonly conservacion: '' | GradoConservacion;
}
const FICHA_VACIA: Ficha = { uso: '', clase: '', tipologia: '', niveles: 1, anios: '', conservacion: '' };
const MAX_CONSTRUCCIONES = 10;
/** From this many constructions on, the page reminds the reader the result is an exercise (maintainer, session 18). */
const AVISO_CONSTRUCCIONES_DESDE = 7;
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
  // Drawing 0 is the lot; drawings 1 to 3, the constructions on it. The tools edit the active one.
  const [dibujos, setDibujos] = useState<readonly Dibujo[]>([DIBUJO_VACIO]);
  const [activo, setActivo] = useState(0);
  const actual = dibujos[activo] ?? DIBUJO_VACIO;
  const { forma, pendiente } = actual;
  const verticesActivos = actual.vertices;
  const cerradoActivo = actual.cerrado;
  const actualizar = (cambio: Partial<Dibujo>) => setDibujos((ds) => ds.map((d, i) => (i === activo ? { ...d, ...cambio } : d)));
  // The lot, which steps 3 and 4 read.
  const vertices = dibujos[0]!.vertices;
  const cerrado = dibujos[0]!.cerrado;
  const mapa = useRef<MapaDibujoControl>(null);

  // Editing a closed drawing before computing (maintainer, session 18): choose a vertex, then move it
  // by a tap, a drag or the cross. Each move can be undone; a rectangle with a moved corner becomes a
  // polygon. The engine checks the new shape when the estimate is computed, as with any drawing.
  const [editando, setEditando] = useState(false);
  const [elegido, setElegido] = useState(-1);
  const [previos, setPrevios] = useState<readonly (readonly PuntoGeografico[])[]>([]);
  const guardarAntesDeMover = useRef(true);
  const terminarEdicion = () => {
    setEditando(false);
    setElegido(-1);
    setPrevios([]);
  };
  useEffect(terminarEdicion, [activo]);
  const elegirVertice = (i: number) => {
    setElegido(i);
    guardarAntesDeMover.current = true;
  };
  const moverVertice = (i: number, punto: PuntoGeografico) => {
    setDibujos((ds) =>
      ds.map((d, k) => {
        if (k !== activo || !d.cerrado || i < 0 || i >= d.vertices.length) return d;
        if (guardarAntesDeMover.current) {
          guardarAntesDeMover.current = false;
          setPrevios((h) => [...h, d.vertices]);
        }
        return { ...d, forma: 'poligono', vertices: d.vertices.map((v, j) => (j === i ? punto : v)) };
      }),
    );
    setResultado(null);
  };
  const deshacerMovimiento = () => {
    const anterior = previos[previos.length - 1];
    if (anterior === undefined) return;
    actualizar({ vertices: anterior });
    setPrevios(previos.slice(0, -1));
    guardarAntesDeMover.current = true;
    setResultado(null);
  };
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
  // Step 3: the constructions, one card per drawing 1 to 3.
  const [conConstruccion, setConConstruccion] = useState<'' | 'si' | 'no'>('');
  const [fichas, setFichas] = useState<readonly Ficha[]>([]);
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
    terminarEdicion();
    actualizar({ vertices: [], pendiente: null, cerrado: false });
    setResultado(null);
    if (activo === 0) {
      setAceptaPropuesta(false);
      setEleccion({ llave: '', calle: '', banda: '' });
    }
  };

  const verMapa = () => {
    const l = datos?.lugares.find((x) => `${x.lon},${x.lat}` === lugar);
    if (l === undefined) return;
    setDibujos([DIBUJO_VACIO]);
    setFichas([]);
    setActivo(0);
    setResultado(null);
    setAceptaPropuesta(false);
    setEleccion({ llave: '', calle: '', banda: '' });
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
    if (cerradoActivo) return;
    const r = agregarVertice(forma, verticesActivos, pendiente, punto);
    actualizar({ vertices: r.vertices, pendiente: r.esquinaPendiente, cerrado: forma === 'rectangulo' && r.vertices.length === 4 });
    setResultado(null);
  };

  const deshacer = () => {
    setResultado(null);
    if (pendiente !== null) return actualizar({ pendiente: null });
    if (forma === 'rectangulo') return borrarDibujo();
    actualizar({ cerrado: false, vertices: verticesActivos.slice(0, -1) });
  };

  const cambiarForma = (f: Forma) => {
    terminarEdicion();
    actualizar({ forma: f, vertices: [], pendiente: null, cerrado: false });
    setResultado(null);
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
  // An accepted block stays accepted only while the drawing proposes that same block: editing the lot
  // into another block asks for the reader's check again.
  const llavePropuesta = propuesta === null ? '' : `${propuesta.zona}|${propuesta.manzana}`;
  useEffect(() => setAceptaPropuesta(false), [llavePropuesta]);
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

  const catalogo = useMemo(() => catalogoConstruccion(valoresCsv, nombresCsv, edicionEnPractica(new Date())), []);
  const glosarioTipologias = useMemo(() => new Map(tipologiasDelCsv(nombresCsv).map((x) => [x.codigo, x])), []);
  // The other layers, closed, under the drawing in progress.
  const fijos = useMemo<DibujoFijo[]>(
    () => dibujos.flatMap((d, i) => (i === activo || !d.cerrado ? [] : [{ vertices: d.vertices, capa: i === 0 ? 'terreno' : 'construccion' }])),
    [dibujos, activo],
  );
  const agregarConstruccion = () => {
    if (fichas.length >= MAX_CONSTRUCCIONES) return;
    setDibujos((ds) => [...ds, DIBUJO_VACIO]);
    setFichas((fs) => [...fs, FICHA_VACIA]);
    setActivo(dibujos.length);
    reiniciar();
    document.getElementById('estima-paso-2')?.scrollIntoView({ block: 'start' });
  };
  const quitarConstruccion = (i: number) => {
    setDibujos((ds) => ds.filter((_, k) => k !== i + 1));
    setFichas((fs) => fs.filter((_, k) => k !== i));
    setActivo(0);
    reiniciar();
  };
  const cambiarFicha = (i: number, cambio: Partial<Ficha>) => {
    setFichas((fs) => fs.map((f, k) => (k === i ? { ...f, ...cambio } : f)));
    reiniciar();
  };
  const dibujarConstruccion = (i: number) => {
    setActivo(i + 1);
    document.getElementById('estima-paso-2')?.scrollIntoView({ block: 'start' });
  };

  type EstadoConstruccion =
    | { readonly estado: 'sin-dibujo' }
    | { readonly estado: 'dibujo-invalido'; readonly motivo: MotivoRechazo }
    | { readonly estado: 'incompleta'; readonly desplante: string; readonly fuera: boolean }
    | { readonly estado: 'lista'; readonly desplante: string; readonly fuera: boolean; readonly valor: ValorConstruccionPiloto };
  const anilloTerreno = useMemo(() => [vertices.map((v) => [v.lon, v.lat] as const)], [vertices]);
  const construcciones = fichas.map((f, i): EstadoConstruccion => {
    const d = dibujos[i + 1];
    if (d === undefined || !d.cerrado) return { estado: 'sin-dibujo' };
    const m = medir(d.vertices);
    if (!m.ok) return { estado: 'dibujo-invalido', motivo: m.motivo };
    const fuera = cerrado && d.vertices.some((p) => !dentro(p, anilloTerreno));
    if (f.tipologia === '' || f.anios === '' || f.conservacion === '') return { estado: 'incompleta', desplante: m.superficieM2, fuera };
    const valor = valuarConstruccion(catalogo, { tipologia: f.tipologia, desplanteM2: m.superficieM2, niveles: f.niveles, anios: Number(f.anios), conservacion: f.conservacion });
    return { estado: 'lista', desplante: m.superficieM2, fuera, valor };
  });
  const renglones: RenglonConstruccion[] =
    conConstruccion !== 'si'
      ? []
      : construcciones.flatMap((c, i) => {
          const f = fichas[i]!;
          if (c.estado !== 'lista' || !c.valor.ok || f.conservacion === '') return [];
          const t = catalogo.tipologias.find((x) => x.codigo === f.tipologia);
          return [{
            numero: i + 1,
            nombre: t === undefined ? '' : `${t.uso} ${t.clase.toLowerCase()} ${t.categoria.toLowerCase()}`,
            desplante: c.desplante,
            niveles: f.niveles,
            antiguedad: ESTIMA.opcionAnios(Number(f.anios), Number(f.anios) === ANIOS_MAS_DE_80),
            conservacion: ESTIMA.opcionConservacion[f.conservacion],
            valor: c.valor,
          }];
        });

  const suma = resultado?.ok === true ? sumaEstimacion(resultado.estimacion, renglones.map((r) => r.valor.valor)) : null;

  const calcular = () => {
    if (!cerrado) return setFalta(ESTIMA.faltaDibujo);
    if (conConstruccion === '') return setFalta(ESTIMA.faltaConConstruccion);
    if (conConstruccion === 'si') {
      if (fichas.length === 0) return setFalta(ESTIMA.faltaAgregarConstruccion);
      const n = construcciones.findIndex((c) => c.estado !== 'lista' || !c.valor.ok);
      if (n >= 0) {
        const c = construcciones[n]!;
        return setFalta(
          c.estado === 'sin-dibujo' ? ESTIMA.faltaDibujoConstruccion(n + 1)
          : c.estado === 'dibujo-invalido' ? `${ESTIMA.construccionN(n + 1)}: ${MOTIVO[c.motivo]}`
          : ESTIMA.faltaFichaConstruccion(n + 1),
        );
      }
    }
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

  const conteo = estadoConteo(verticesActivos.length);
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
          {dibujos.length > 1 ? (
            <fieldset className="selector-forma selector-capa">
              <legend>{ESTIMA.capaTitulo}</legend>
              {dibujos.map((d, i) => (
                <label key={i}>
                  <input type="radio" name="capa" checked={activo === i} onChange={() => setActivo(i)} />
                  <span>{i === 0 ? ESTIMA.capaTerreno : ESTIMA.capaConstruccion(i)}</span>
                  <span className="selector-forma-ayuda">{d.cerrado ? ESTIMA.capaCerrada : ESTIMA.capaPendiente}</span>
                </label>
              ))}
            </fieldset>
          ) : null}
          {activo > 0 ? <p className="nota-capa">{ESTIMA.notaCapaConstruccion(activo)}</p> : null}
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
            vertices={verticesActivos}
            cerrado={cerradoActivo}
            esquinaPendiente={pendiente}
            capa={activo === 0 ? 'terreno' : 'construccion'}
            fijos={fijos}
            etiqueta={ESTIMA.mapaEtiqueta}
            textoSinMapa={ESTIMA.sinMapa}
            onPunto={alPunto}
            editando={editando}
            verticeElegido={elegido}
            onElegirVertice={elegirVertice}
            onMoverVertice={moverVertice}
          />
          </Suspense>

          {editando ? (
          <div className="barra-dibujo barra-edicion">
            <p className="nota-capa" role="status">{elegido < 0 ? ESTIMA.edicionElige : ESTIMA.edicionMueve(elegido + 1)}</p>
            <label className="campo">
              <span>{ESTIMA.verticeQueMueves}</span>
              <select value={elegido < 0 ? '' : String(elegido)} onChange={(e) => elegirVertice(e.target.value === '' ? -1 : Number(e.target.value))}>
                <option value="">{ESTIMA.elegirVertice}</option>
                {verticesActivos.map((_, i) => <option key={i} value={i}>{ESTIMA.verticeN(i + 1)}</option>)}
              </select>
            </label>
            <button type="button" className="boton-secundario" onClick={() => { const c = mapa.current?.centro(); if (c) moverVertice(elegido, c); }} disabled={elegido < 0}>
              {ESTIMA.moverACruz}
            </button>
            <button type="button" className="boton-secundario" onClick={deshacerMovimiento} disabled={previos.length === 0}>
              {ESTIMA.deshacerMovimiento}
            </button>
            <button type="button" className="boton-primario" onClick={terminarEdicion}>
              {ESTIMA.terminarEdicion}
            </button>
          </div>
          ) : (
          <div className="barra-dibujo">
            <button type="button" className="boton-secundario" onClick={() => { const c = mapa.current?.centro(); if (c) alPunto(c); }} disabled={cerradoActivo || verticesActivos.length >= VERTICES_MAXIMOS}>
              {ESTIMA.agregarCentro}
            </button>
            <button type="button" className="boton-secundario" onClick={deshacer} disabled={verticesActivos.length === 0 && pendiente === null}>
              {ESTIMA.deshacer}
            </button>
            {forma === 'poligono' ? (
              <button type="button" className="boton-secundario" onClick={() => { actualizar({ cerrado: true }); setResultado(null); }} disabled={cerradoActivo || verticesActivos.length < 3}>
                {ESTIMA.cerrar}
              </button>
            ) : null}
            {cerradoActivo ? (
              <button type="button" className="boton-secundario" onClick={() => { setEditando(true); setElegido(-1); }}>
                {ESTIMA.editarForma}
              </button>
            ) : null}
            <button type="button" className="boton-secundario" onClick={borrarDibujo} disabled={verticesActivos.length === 0 && pendiente === null}>
              {ESTIMA.borrar}
            </button>
          </div>
          )}

          <div className="estado-dibujo" role="status">
            <p className={`contador-vertices contador-${conteo}`}>{ESTIMA.conteo(verticesActivos.length, VERTICES_MAXIMOS)}</p>
            {pendiente !== null ? <p>{ESTIMA.esquinaPendiente}</p> : null}
            {cerradoActivo ? <p>{ESTIMA.cerrado}</p> : null}
            {!cerradoActivo && conteo !== 'normal' ? (
              <p className={`aviso-cerrar-poligono aviso-${conteo}`}>{conteo === 'limite' ? ESTIMA.avisoLimite : ESTIMA.avisoCerca}</p>
            ) : null}
          </div>

          {verticesActivos.length > 0 ? (
            <details className="lista-vertices">
              <summary>{ESTIMA.verticesTitulo(verticesActivos.length)}</summary>
              <ol>
                {verticesActivos.map((v, i) => (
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
        <section className="estima-paso" aria-labelledby="estima-paso-construccion">
          <h2 id="estima-paso-construccion">3. {ESTIMA.pasoConstruccion}</h2>
          <fieldset className="ubicar-manzana">
            <legend>{ESTIMA.conConstruccionTitulo}</legend>
            <label className="casilla">
              <input type="radio" name="con-construccion" checked={conConstruccion === 'si'} onChange={() => { setConConstruccion('si'); reiniciar(); }} />
              <span>{ESTIMA.conConstruccionSi}</span>
            </label>
            <label className="casilla">
              <input type="radio" name="con-construccion" checked={conConstruccion === 'no'} onChange={() => { setConConstruccion('no'); reiniciar(); }} />
              <span>{ESTIMA.conConstruccionNo}</span>
            </label>
          </fieldset>

          {conConstruccion === 'si' ? (
            <>
              <p className="campo-ayuda">{ESTIMA.construccionAyuda}</p>
              {fichas.map((f, i) => {
                const c = construcciones[i]!;
                const tipos = f.uso === '' || f.clase === '' ? [] : categorias(catalogo, f.uso, f.clase);
                return (
                  <fieldset className="ficha-construccion" key={i}>
                    <legend>{ESTIMA.construccionN(i + 1)}</legend>
                    <div className="ficha-dibujo">
                      <p role="status">
                        {c.estado === 'sin-dibujo' ? ESTIMA.construccionSinDibujo
                          : c.estado === 'dibujo-invalido' ? MOTIVO[c.motivo]
                          : ESTIMA.construccionDesplante(medida(c.desplante, 'm²'))}
                      </p>
                      {c.estado !== 'sin-dibujo' && c.estado !== 'dibujo-invalido' && c.fuera ? <p className="aviso-varias">{ESTIMA.construccionFuera}</p> : null}
                      <button type="button" className="boton-secundario" onClick={() => dibujarConstruccion(i)}>
                        {c.estado === 'sin-dibujo' ? ESTIMA.dibujarConstruccion : ESTIMA.redibujarConstruccion}
                      </button>
                    </div>
                    <div className="estima-campos">
                      <label className="campo campo-medio">
                        <span className="campo-etiqueta">{ESTIMA.uso}</span>
                        <select value={f.uso} onChange={(e) => cambiarFicha(i, { uso: e.target.value, clase: '', tipologia: '' })}>
                          <option value="">{ESTIMA.elegirUso}</option>
                          {usos(catalogo).map((u) => <option key={u} value={u}>{u}</option>)}
                        </select>
                      </label>
                      <label className="campo campo-medio">
                        <span className="campo-etiqueta">{ESTIMA.clase}</span>
                        <select value={f.clase} disabled={f.uso === ''} onChange={(e) => cambiarFicha(i, { clase: e.target.value, tipologia: '' })}>
                          <option value="">{ESTIMA.elegirClase}</option>
                          {f.uso === '' ? null : clases(catalogo, f.uso).map((k) => <option key={k} value={k}>{k}</option>)}
                        </select>
                      </label>
                      <label className="campo campo-medio">
                        <span className="campo-etiqueta">{ESTIMA.categoria}</span>
                        <select value={f.tipologia} disabled={f.clase === ''} onChange={(e) => cambiarFicha(i, { tipologia: e.target.value })}>
                          <option value="">{ESTIMA.elegirCategoria}</option>
                          {tipos.map((ti) => <option key={ti.codigo} value={ti.codigo}>{ESTIMA.opcionCategoria(ti.categoria, ti.codigo)}</option>)}
                        </select>
                      </label>
                      <label className="campo campo-medio">
                        <span className="campo-etiqueta">{ESTIMA.niveles}</span>
                        <select value={f.niveles} onChange={(e) => cambiarFicha(i, { niveles: Number(e.target.value) })}>
                          {NIVELES.map((n) => <option key={n} value={n}>{ESTIMA.opcionNiveles(n)}</option>)}
                        </select>
                      </label>
                      <label className="campo campo-medio">
                        <span className="campo-etiqueta">{ESTIMA.antiguedad}</span>
                        <select value={f.anios} onChange={(e) => cambiarFicha(i, { anios: e.target.value })}>
                          <option value="">{ESTIMA.elegirAntiguedad}</option>
                          {ANIOS.map((a) => <option key={a} value={a}>{ESTIMA.opcionAnios(a, a === ANIOS_MAS_DE_80)}</option>)}
                        </select>
                      </label>
                      <label className="campo campo-medio">
                        <span className="campo-etiqueta">{ESTIMA.conservacion}</span>
                        <select value={f.conservacion} onChange={(e) => cambiarFicha(i, { conservacion: e.target.value as GradoConservacion })}>
                          <option value="">{ESTIMA.elegirConservacion}</option>
                          {CONSERVACION.map((g) => <option key={g} value={g}>{ESTIMA.opcionConservacion[g]}</option>)}
                        </select>
                      </label>
                    </div>
                    {(() => {
                      const g = glosarioTipologias.get(f.tipologia);
                      if (g === undefined) return null;
                      return (
                        <div className="tipologia-breve">
                          <IconoSvg nombre={g.icono} />
                          <p>
                            <strong>{g.termino}.</strong> {primeraOracion(g.estructura)}{' '}
                            <a href={enlaceAlGlosario(g.codigo)} target="_blank" rel="noopener noreferrer">
                              {ESTIMA.verEnGlosario}<span className="solo-lector">{ESTIMA.abreOtraPestana}</span>
                            </a>
                          </p>
                        </div>
                      );
                    })()}
                    {c.estado === 'lista' && c.valor.ok ? (
                      <p className="area-asignada" role="status">{ESTIMA.construccionValor(medida(c.valor.superficieConstruida, 'm²'), dinero(c.valor.valor))}</p>
                    ) : null}
                    <button type="button" className="boton-secundario" onClick={() => quitarConstruccion(i)}>{ESTIMA.quitarConstruccion}</button>
                  </fieldset>
                );
              })}
              <button type="button" className="boton-secundario" onClick={agregarConstruccion} disabled={fichas.length >= MAX_CONSTRUCCIONES}>
                {fichas.length === 0 ? ESTIMA.agregarConstruccion : ESTIMA.agregarOtraConstruccion}
              </button>
              {fichas.length >= MAX_CONSTRUCCIONES ? (
                <p className="aviso-estimacion" role="status">{ESTIMA.maxConstrucciones}</p>
              ) : fichas.length >= AVISO_CONSTRUCCIONES_DESDE ? (
                <p className="aviso-estimacion" role="status">{ESTIMA.avisoCercaDelMaximo(fichas.length)}</p>
              ) : null}
            </>
          ) : null}
        </section>
      ) : null}

      {datos !== null && centro !== null ? (
        <section className="estima-paso" aria-labelledby="estima-paso-3">
          <h2 id="estima-paso-3">4. {ESTIMA.paso3}</h2>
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
                    <div className={renglones.length === 0 ? 'resultado-total' : undefined}><dt>{ESTIMA.estimacion}</dt><dd className="cifra">{dinero(resultado.estimacion)}</dd></div>
                    {renglones.length === 0 ? null : (
                      <>
                        <div><dt>{ESTIMA.estimacionConstrucciones(renglones.length)}</dt><dd className="cifra">{dinero(suma!.construcciones)}</dd></div>
                        <div className="resultado-total"><dt>{ESTIMA.estimacionInmueble}</dt><dd className="cifra">{dinero(suma!.total)}</dd></div>
                      </>
                    )}
                  </dl>
                  <p className="resultado-fuente">
                    {vus.pagina === null ? null : (
                      <a href={enlaceAlDecreto(vus.pagina)} target="_blank" rel="noopener noreferrer">
                        {ESTIMA.fuente(vus.pagina)}<span className="solo-lector">{ESTIMA.pdfOficial}</span>
                      </a>
                    )}
                  </p>
                  <p className="aviso-estimacion">{renglones.length === 0 ? ESTIMA.avisoResultado : ESTIMA.avisoResultadoConConstruccion}</p>
                  <p className="resultado-criterio">{ESTIMA.criterioResultado}</p>
                  <CedulaEstimacion
                    fecha={new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}
                    municipio={datos.nombre}
                    ubicacion={desdeLista ? ESTIMA.areaSinCodigos : ESTIMA.ubicacion(clave.zona, clave.manzana)}
                    origen={vus.origen === 'banda' && vus.calle !== null ? ESTIMA.origenBanda(vus.codigosBanda.join(', '), vus.calle) : ESTIMA.origenArea(vus.codigoArea, vus.tipoArea)}
                    paginaSuelo={vus.pagina}
                    superficieTerreno={resultado.superficieM2}
                    vus={resultado.valorUnitario}
                    estimacionTerreno={resultado.estimacion}
                    construcciones={renglones}
                    totalConstrucciones={suma!.construcciones}
                    total={suma!.total}
                    practica={tablas?.practica ?? false}
                  />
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
