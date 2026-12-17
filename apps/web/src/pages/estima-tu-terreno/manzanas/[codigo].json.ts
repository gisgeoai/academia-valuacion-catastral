import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import type { APIRoute, GetStaticPaths } from 'astro';

import { MUNICIPIOS_PILOTO } from '../../../lib/piloto.ts';

// The blocks and band streets of each municipality (data-pipeline/build_pilot_blocks.py; IGECEM,
// Atlas Cibernético, «Manzanas 2025» and «Red Vial 2024»). Read from disk at build time, one file per
// request: a municipality without a file gets an empty one and the page falls back to the lists.
const CARPETA = resolve(process.cwd(), '../../data/map/2027/blocks');
const VACIO = '{"manzanas":[],"calles":[]}\n';

export const getStaticPaths = (() =>
  MUNICIPIOS_PILOTO.map((m) => ({ params: { codigo: m.cadastral_code } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) => {
  const archivo = resolve(CARPETA, `${params.codigo ?? ''}.json`);
  const cuerpo = archivo.startsWith(CARPETA) && existsSync(archivo) ? readFileSync(archivo, 'utf8') : VACIO;
  return new Response(cuerpo, { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
