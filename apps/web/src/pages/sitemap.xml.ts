import type { APIRoute } from 'astro';

import { SIMULADOR } from '../lib/casos.ts';
import { rutasDelSitio, sitemapXml } from '../lib/sitemap.ts';

// Built once into dist/sitemap.xml (static output); robots.txt points to it.
export const GET: APIRoute = ({ site }) => {
  const sitio = (site ?? new URL('https://catastroabierto.org')).toString();
  const rutas = rutasDelSitio(SIMULADOR.cases.map((caso) => caso.synthetic_key));
  return new Response(sitemapXml(sitio, rutas), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
