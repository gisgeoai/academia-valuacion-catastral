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

/**
 * Errors Playwright raises when a page navigates away or a test ends while a routed request is
 * still in flight: the request was abandoned, so there is nothing left to serve. Any other error
 * still fails the test.
 */
const CIERRE = /disposed|has been closed|Target closed|Route is already handled/i;

function esCierre(error: unknown): boolean {
  return error instanceof Error && CIERRE.test(error.message);
}

export const test = base.extend<{ problemas: string[] }>({
  problemas: [
    async ({ page }, use) => {
      const csp = cspDelSitio();
      const problemas: string[] = [];
      await page.route('**/*', async (route) => {
        try {
          const respuesta = await route.fetch();
          await route.fulfill({ response: respuesta, headers: { ...respuesta.headers(), 'content-security-policy': csp } });
        } catch (error) {
          if (!esCierre(error)) throw error;
        }
      });
      page.on('console', (m) => {
        if (/Content.Security.Policy|Refused to/i.test(m.text())) problemas.push(m.text());
      });
      page.on('pageerror', (e) => problemas.push(`page error: ${e.message}`));
      await use(problemas);
      // Requests still in flight when the test ends are dropped instead of failing it.
      await page.unrouteAll({ behavior: 'ignoreErrors' });
      expect(problemas, 'CSP violations or page errors').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
