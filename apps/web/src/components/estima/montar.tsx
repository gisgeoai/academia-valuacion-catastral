/**
 * Mounts «Estima tu terreno» on [data-estima], loaded as an external module script (ADR-10: no
 * client:* island, whose inline script and style the CSP refuses). The list of municipalities travels
 * in a data attribute (JSON), which is data and never executed.
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import EstimaTerreno, { type MunicipioOpcion } from './EstimaTerreno.tsx';

for (const contenedor of document.querySelectorAll<HTMLElement>('[data-estima]')) {
  const municipios = JSON.parse(contenedor.dataset.municipios ?? 'null') as MunicipioOpcion[] | null;
  if (municipios === null) throw new Error('«Estima tu terreno» needs data-municipios');
  createRoot(contenedor).render(
    <StrictMode>
      <EstimaTerreno municipios={municipios} />
    </StrictMode>,
  );
}
