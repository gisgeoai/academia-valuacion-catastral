// Run with: node --test src/lib/*.test.ts  (Node strips the types).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { rutasDelSitio, sitemapXml } from './sitemap.ts';

test('the site routes are the fixed pages plus one per simulator case, sorted, without the 404', () => {
  const rutas = rutasDelSitio(['SYN-2027-P002', 'SYN-2027-P001']);
  assert.deepEqual(rutas, [
    '/',
    '/estima-tu-terreno/',
    '/glosario/',
    '/privacidad/',
    '/simulador/',
    '/simulador/SYN-2027-P001/',
    '/simulador/SYN-2027-P002/',
    '/valor-comercial/',
  ]);
  assert.ok(!rutas.some((r) => r.includes('404')));
});

test('the sitemap is valid XML with absolute https URLs on the site domain', () => {
  const xml = sitemapXml('https://catastroabierto.org', ['/', '/glosario/']);
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n'));
  assert.match(xml, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.match(xml, /<url><loc>https:\/\/catastroabierto\.org\/<\/loc><\/url>/);
  assert.match(xml, /<url><loc>https:\/\/catastroabierto\.org\/glosario\/<\/loc><\/url>/);
  assert.equal((xml.match(/<url>/g) ?? []).length, 2);
});

test('special characters in a route are escaped', () => {
  const xml = sitemapXml('https://catastroabierto.org/', ['/a&b/']);
  assert.match(xml, /<loc>https:\/\/catastroabierto\.org\/a&amp;b\/<\/loc>/);
});
