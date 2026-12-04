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
});
