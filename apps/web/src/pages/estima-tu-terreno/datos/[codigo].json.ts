import type { APIRoute, GetStaticPaths } from 'astro';

import { MUNICIPIOS_PILOTO, areasDelCsv, type DatosMunicipio } from '../../../lib/piloto.ts';

// The homogeneous areas of Decree 386 for each municipality, read from the published CSVs at build time.
const CSV = import.meta.glob<string>('../../../../../../data/land_values/2027/*/homogeneous_areas.csv', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function csvDe(codigo: string): string {
  const ruta = Object.keys(CSV).find((r) => r.includes(`/2027/${codigo}-`));
  if (ruta === undefined) throw new Error(`no homogeneous_areas.csv for municipality ${codigo}`);
  return CSV[ruta]!;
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
    areas: areasDelCsv(csvDe(m.cadastral_code)),
  };
  return new Response(JSON.stringify(datos), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
