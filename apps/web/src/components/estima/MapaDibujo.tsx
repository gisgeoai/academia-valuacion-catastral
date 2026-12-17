/**
 * The base map of «Estima tu terreno»: MapLibre GL over the Protomaps vector tiles of OpenStreetMap
 * (ADR-05), served from the project's own R2 bucket (mapa.catastroabierto.org, one PMTiles file read
 * by HTTP ranges). The map only shows and collects points; the surface is measured by the engine.
 *
 * - The camera stays inside the chosen municipality (maxBounds), from zoom 11 to 19, without rotation
 *   or tilt (decision of the maintainer, session 18).
 * - Labels use the Noto Sans glyphs served from the site (/mapa/fuentes, SIL OFL 1.1), so the page's
 *   CSP needs no third party. Layers with icons are left out, so no sprite is loaded.
 * - The worker is MapLibre's own file, emitted by Vite as an asset and started from a blob: module
 *   (CSP worker-src 'self' blob:).
 */

import { layers, namedFlavor } from '@protomaps/basemaps';
import {
  AttributionControl,
  Map as MapaGl,
  NavigationControl,
  addProtocol,
  setWorkerUrl,
  type GeoJSONSource,
  type LayerSpecification,
  type StyleSpecification,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import urlDelWorker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { Protocol } from 'pmtiles';
import type { Feature } from 'geojson';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

import type { PuntoGeografico } from '../../../../../packages/motor-valuacion/src/superficie-dibujada.ts';

/** The base map: Protomaps build of 16-dec-2026, State of Mexico, zoom 0 to 15. */
export const TESELAS = 'https://mapa.catastroabierto.org/edomex/v20261216.pmtiles';
const ZOOM_MINIMO = 11;
const ZOOM_MAXIMO = 19;
const ZOOM_INICIAL = 16;

let protocoloListo = false;
function prepararMapLibre(): void {
  if (protocoloListo) return;
  setWorkerUrl(urlDelWorker);
  addProtocol('pmtiles', new Protocol().tile);
  protocoloListo = true;
}

function token(nombre: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}

/** The Protomaps «light» style in Spanish, without the layers that need icons. */
function estilo(): StyleSpecification {
  const capas = layers('protomaps', namedFlavor('light'), { lang: 'es' })
    .filter((c) => !('layout' in c && c.layout !== undefined && 'icon-image' in c.layout && !('text-field' in c.layout)))
    .filter((c) => c.id !== 'pois' && c.id !== 'roads_shields')
    .map((c) => {
      if (c.type !== 'symbol' || c.layout === undefined || !('icon-image' in c.layout)) return c;
      const { 'icon-image': _sinIcono, ...layout } = c.layout;
      return { ...c, layout } as LayerSpecification;
    }) as LayerSpecification[];
  return {
    version: 8,
    glyphs: `${window.location.origin}/mapa/fuentes/{fontstack}/{range}.pbf`,
    sources: {
      protomaps: {
        type: 'vector',
        url: `pmtiles://${TESELAS}`,
        attribution:
          '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© colaboradores de OpenStreetMap</a> · <a href="https://protomaps.com" target="_blank" rel="noopener noreferrer">Protomaps</a>',
      },
    },
    layers: capas,
  };
}

/** Which layer a drawing belongs to: the lot, or a construction on it. */
export type CapaDibujo = 'terreno' | 'construccion';

/** A drawing that is not being edited: closed, shown under the one in progress. */
export interface DibujoFijo {
  readonly vertices: readonly PuntoGeografico[];
  readonly capa: CapaDibujo;
}

function coleccion(vertices: readonly PuntoGeografico[], cerrado: boolean, pendiente: PuntoGeografico | null, capa: CapaDibujo) {
  const anillo = vertices.map((v) => [v.lon, v.lat]);
  const features: Feature[] = [];
  const properties = { capa };
  if (cerrado && anillo.length >= 3) {
    features.push({ type: 'Feature', properties, geometry: { type: 'Polygon', coordinates: [[...anillo, anillo[0]!]] } });
  } else if (anillo.length >= 2) {
    features.push({ type: 'Feature', properties, geometry: { type: 'LineString', coordinates: anillo } });
  }
  for (const v of pendiente === null ? vertices : [...vertices, pendiente]) {
    features.push({ type: 'Feature', properties, geometry: { type: 'Point', coordinates: [v.lon, v.lat] } });
  }
  return { type: 'FeatureCollection' as const, features };
}

function fijos(dibujos: readonly DibujoFijo[]) {
  return {
    type: 'FeatureCollection' as const,
    features: dibujos
      .filter((d) => d.vertices.length >= 3)
      .map((d): Feature => {
        const anillo = d.vertices.map((v) => [v.lon, v.lat]);
        return { type: 'Feature', properties: { capa: d.capa }, geometry: { type: 'Polygon', coordinates: [[...anillo, anillo[0]!]] } };
      }),
  };
}

export interface MapaDibujoProps {
  readonly bbox: readonly [number, number, number, number];
  readonly centro: PuntoGeografico;
  readonly vertices: readonly PuntoGeografico[];
  readonly cerrado: boolean;
  readonly esquinaPendiente: PuntoGeografico | null;
  /** The layer of the drawing in progress. */
  readonly capa: CapaDibujo;
  /** The closed drawings of the other layers, shown under it. */
  readonly fijos: readonly DibujoFijo[];
  readonly etiqueta: string;
  readonly textoSinMapa: string;
  readonly onPunto: (punto: PuntoGeografico) => void;
}

export interface MapaDibujoControl {
  /** The point under the cross at the centre of the map. */
  centro(): PuntoGeografico | null;
}

const MapaDibujo = forwardRef<MapaDibujoControl, MapaDibujoProps>(function MapaDibujo(props, ref) {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<MapaGl | null>(null);
  const alPunto = useRef(props.onPunto);
  alPunto.current = props.onPunto;
  const [sinMapa, setSinMapa] = useState(false);
  const [listo, setListo] = useState(false);

  useImperativeHandle(ref, () => ({
    centro() {
      const c = mapa.current?.getCenter();
      return c === undefined ? null : { lon: c.lng, lat: c.lat };
    },
  }));

  // One map per municipality: created with its extent, removed when the municipality changes.
  useEffect(() => {
    if (contenedor.current === null) return undefined;
    prepararMapLibre();
    const [oeste, sur, este, norte] = props.bbox;
    let instancia: MapaGl;
    try {
      instancia = new MapaGl({
        container: contenedor.current,
        style: estilo(),
        center: [props.centro.lon, props.centro.lat],
        zoom: ZOOM_INICIAL,
        minZoom: ZOOM_MINIMO,
        maxZoom: ZOOM_MAXIMO,
        maxBounds: [
          [oeste, sur],
          [este, norte],
        ],
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        renderWorldCopies: false,
        attributionControl: false,
        cooperativeGestures: false,
      });
    } catch {
      setSinMapa(true);
      return undefined;
    }
    instancia.touchZoomRotate.disableRotation();
    instancia.keyboard.disableRotation();
    instancia.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    instancia.addControl(new AttributionControl({ compact: true }), 'bottom-right');
    instancia.getCanvas().setAttribute('aria-label', props.etiqueta);
    instancia.on('load', () => {
      const acento = token('--color-acento');
      const texto = token('--color-texto');
      const fondo = token('--color-superficie');
      // The lot in acento; a construction in texto, darker and filled more, so the two read apart
      // without relying on hue alone.
      const color = ['match', ['get', 'capa'], 'construccion', texto, acento] as unknown as string;
      const relleno = ['match', ['get', 'capa'], 'construccion', 0.3, 0.18] as unknown as number;
      instancia.addSource('fijos', { type: 'geojson', data: fijos([]) });
      instancia.addLayer({ id: 'fijos-relleno', type: 'fill', source: 'fijos', paint: { 'fill-color': color, 'fill-opacity': relleno } });
      instancia.addLayer({ id: 'fijos-borde', type: 'line', source: 'fijos', paint: { 'line-color': color, 'line-width': 2 } });
      instancia.addSource('dibujo', { type: 'geojson', data: coleccion([], false, null, 'terreno') });
      instancia.addLayer({ id: 'dibujo-relleno', type: 'fill', source: 'dibujo', filter: ['==', '$type', 'Polygon'], paint: { 'fill-color': color, 'fill-opacity': relleno } });
      instancia.addLayer({ id: 'dibujo-borde', type: 'line', source: 'dibujo', filter: ['!=', '$type', 'Point'], paint: { 'line-color': color, 'line-width': 3 } });
      instancia.addLayer({ id: 'dibujo-vertices', type: 'circle', source: 'dibujo', filter: ['==', '$type', 'Point'], paint: { 'circle-radius': 5, 'circle-color': fondo, 'circle-stroke-color': color, 'circle-stroke-width': 2 } });
      setListo(true);
    });
    instancia.on('click', (e) => alPunto.current({ lon: e.lngLat.lng, lat: e.lngLat.lat }));
    mapa.current = instancia;
    return () => {
      setListo(false);
      mapa.current = null;
      instancia.remove();
    };
    // The map is rebuilt only when the municipality's extent changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.bbox]);

  // A new place moves the camera without rebuilding the map.
  useEffect(() => {
    mapa.current?.jumpTo({ center: [props.centro.lon, props.centro.lat], zoom: ZOOM_INICIAL });
  }, [props.centro]);

  useEffect(() => {
    if (!listo) return;
    const fuente = mapa.current?.getSource<GeoJSONSource>('dibujo');
    fuente?.setData(coleccion(props.vertices, props.cerrado, props.esquinaPendiente, props.capa));
  }, [listo, props.vertices, props.cerrado, props.esquinaPendiente, props.capa]);

  useEffect(() => {
    if (!listo) return;
    mapa.current?.getSource<GeoJSONSource>('fijos')?.setData(fijos(props.fijos));
  }, [listo, props.fijos]);

  if (sinMapa) return <p className="aviso-sin-mapa" role="alert">{props.textoSinMapa}</p>;
  return (
    <div className="lienzo-mapa">
      <div ref={contenedor} className="lienzo-mapa-gl" data-listo={listo ? 'si' : 'no'} />
      <span className="lienzo-cruz" aria-hidden="true" />
    </div>
  );
});

export default MapaDibujo;
