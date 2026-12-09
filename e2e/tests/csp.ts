/**
 * A test fixture that serves every response with the site's real CSP and fails the test on any CSP
 * violation or uncaught page error.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { test as base, expect } from '@playwright/test';

const HEADERS = fileURLToPath(new URL('../../apps/web/public/_headers', import.meta.url));

/** The Content-Security-Policy of the `/*` block of _headers, exactly as Cloudflare will send it. */
export function cspDelSitio(): string {
  const linea = readFileSync(HEADERS, 'utf8')
    .split('\n')
    .find((l) => l.trim().startsWith('Content-Security-Policy:'));
  if (linea === undefined) throw new Error('no Content-Security-Policy in apps/web/public/_headers');
  // upgrade-insecure-requests would send the local http preview to https.
  return linea
    .slice(linea.indexOf(':') + 1)
    .split(';')
    .map((d) => d.trim())
    .filter((d) => d !== '' && d !== 'upgrade-insecure-requests')
    .join('; ');
}

export const test = base.extend<{ problemas: string[] }>({
  problemas: [
    async ({ page }, use) => {
      const csp = cspDelSitio();
      const problemas: string[] = [];
      await page.route('**/*', async (route) => {
        const respuesta = await route.fetch();
        await route.fulfill({ response: respuesta, headers: { ...respuesta.headers(), 'content-security-policy': csp } });
      });
      page.on('console', (m) => {
        if (/Content.Security.Policy|Refused to/i.test(m.text())) problemas.push(m.text());
      });
      page.on('pageerror', (e) => problemas.push(`page error: ${e.message}`));
      await use(problemas);
      expect(problemas, 'CSP violations or page errors').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
