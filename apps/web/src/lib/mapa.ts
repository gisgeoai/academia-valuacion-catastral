/**
 * The State of Mexico map of the home page, as data-pipeline/build_state_map.py writes it in
 * data/map/2027/state_map.json: INEGI outlines (simplified for the web) and, per municipality, what
 * Decree 386 publishes. The site reads it at build time; nothing here computes a figure.
 */

import archivo from '../../../../data/map/2027/state_map.json';

export interface RegistroPublicado {
  readonly value_per_m2: string;
  readonly source: { readonly page: number; readonly line: number };
}

export interface MunicipioDelMapa {
  readonly cadastral_code: string;
  readonly inegi_code: string;
  readonly name: string;
  readonly path: string;
  readonly published: {
    readonly homogeneous_areas: number;
    readonly value_bands: number;
    readonly lowest: RegistroPublicado;
    readonly highest: RegistroPublicado;
  };
}

export interface ArchivoDelMapa {
  readonly view_box: readonly [number, number, number, number];
  readonly outline_source: { readonly credit: string; readonly transformation: string; readonly not_official_boundaries: string };
  readonly municipalities: readonly MunicipioDelMapa[];
}

export const MAPA = archivo as unknown as ArchivoDelMapa;

/** The municipalities in alphabetical order (es-MX), for the list. */
export function porNombre(municipios: readonly MunicipioDelMapa[]): MunicipioDelMapa[] {
  return [...municipios].sort((a, b) => a.name.localeCompare(b.name, 'es-MX'));
}
