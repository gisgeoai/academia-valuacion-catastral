import type { APIRoute, GetStaticPaths } from 'astro';

import { MUNICIPIOS_PILOTO, areasDelCsv, type DatosMunicipio } from '../../../lib/piloto.ts';

// The homogeneous areas and value bands of Decree 386 for each municipality, read from the published
// CSVs at build time. The page hands their text to the engine's adapters, which locate the VUS.
const AREAS = import.meta.glob<string>('../../../../../../data/land_values/2027/*/homogeneous_areas.csv', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const BANDAS = import.meta.glob<string>('../../../../../../data/land_values/2027/*/value_bands.csv', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function csvDe(archivos: Record<string, string>, codigo: string): string {
  const ruta = Object.keys(archivos).find((r) => r.includes(`/2027/${codigo}-`));
  if (ruta === undefined) throw new Error(`no published CSV for municipality ${codigo}`);
  return archivos[ruta]!;
}

// One static JSON per municipality: the page fetches only the one the reader chooses.
export const getStaticPaths = (() =>
  MUNICIPIOS_PILOTO.map((m) => ({ params: { codigo: m.cadastral_code } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) => {
  const m = MUNICIPIOS_PILOTO.find((x) => x.cadastral_code === params.codigo);
  if (m === undefined) return new Response('not found', { status: 404 });
  const datos: DatosMunicipio = {
    codigo: m.cadastral_code,
    nombre: m.name,
    bbox: m.bbox,
    lugares: m.places,
    areas: areasDelCsv(csvDe(AREAS, m.cadastral_code)),
    csvAreas: csvDe(AREAS, m.cadastral_code),
    csvBandas: csvDe(BANDAS, m.cadastral_code),
  };
  return new Response(JSON.stringify(datos), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
