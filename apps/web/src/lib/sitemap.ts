// Sitemap for search engines (sitemaps.org protocol 0.9). Only public pages; the 404 page is left out.
// The list is explicit: a new page must be added here, and the e2e test checks every link in the sitemap answers 200.

const PAGINAS_FIJAS = ['/', '/estima-tu-terreno/', '/glosario/', '/privacidad/', '/simulador/', '/valor-comercial/'];

export function rutasDelSitio(clavesDeCasos: readonly string[]): string[] {
  const casos = clavesDeCasos.map((clave) => `/simulador/${clave}/`);
  return [...PAGINAS_FIJAS, ...casos].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

function escaparXml(texto: string): string {
  return texto
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function sitemapXml(sitio: string, rutas: readonly string[]): string {
  const base = sitio.replace(/\/+$/, '');
  const urls = rutas.map((ruta) => `  <url><loc>${escaparXml(base + ruta)}</loc></url>`).join('\n');
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    `${urls}\n` +
    '</urlset>\n'
  );
}
