// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  site: 'https://catastroabierto.org',
  integrations: [react()],
  build: {
    // Always emit CSS as files so the CSP can keep style-src 'self' (no inline styles).
    inlineStylesheets: 'never',
  },
  vite: {
    build: {
      // Never inline small scripts or assets either: a module under 4 KB would become an inline
      // <script>, which the CSP refuses (ADR-10). Everything is served as a file from 'self'.
      assetsInlineLimit: 0,
    },
  },
});
