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

/** A state that touches the State of Mexico: context only, never clickable. */
export interface EstadoVecino {
  readonly inegi_code: string;
  readonly name: string;
  readonly short_name: string;
  readonly path: string;
  /** Where its name goes: the point of its visible part with the most room. */
  readonly label: readonly [number, number];
  /** Near a side the name grows inward. */
  readonly anchor: 'start' | 'middle' | 'end';
}

export interface ArchivoDelMapa {
  readonly view_box: readonly [number, number, number, number];
  readonly neighbours: readonly EstadoVecino[];
  /** Where «Estado de México» is written: the point of the state with the most room. */
  readonly state_label: readonly [number, number];
  readonly outline_source: { readonly credit: string; readonly transformation: string; readonly not_official_boundaries: string };
  readonly municipalities: readonly MunicipioDelMapa[];
}

export const MAPA = archivo as unknown as ArchivoDelMapa;

/** The municipalities in alphabetical order (es-MX), for the list. */
export function porNombre(municipios: readonly MunicipioDelMapa[]): MunicipioDelMapa[] {
  return [...municipios].sort((a, b) => a.name.localeCompare(b.name, 'es-MX'));
}
