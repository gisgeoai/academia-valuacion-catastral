/**
 * Mounts the steps panel of the parcel simulator on [data-simulador].
 *
 * Loaded by the page as an external module script that Astro bundles into /_astro, instead of a
 * `client:load` island: islands inject an inline <script> and <style>, which the site's CSP
 * (script-src 'self'; style-src 'self') refuses. See docs/adr/ADR-10-react-without-inline-scripts.md.
 * The case travels in a data attribute (JSON), which is data and never executed.
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import type { CasoSimulador } from '../../lib/casos.ts';
import SimuladorPredio from './SimuladorPredio.tsx';

for (const contenedor of document.querySelectorAll<HTMLElement>('[data-simulador]')) {
  const caso = JSON.parse(contenedor.dataset.caso ?? 'null') as CasoSimulador | null;
  const ejercicio = Number(contenedor.dataset.ejercicio);
  if (caso === null || !Number.isInteger(ejercicio)) throw new Error('the simulator needs data-caso and data-ejercicio');
  createRoot(contenedor).render(
    <StrictMode>
      <SimuladorPredio caso={caso} ejercicio={ejercicio} />
    </StrictMode>,
  );
}
