/**
 * Data of the pilot «Estima tu terreno», read at build time:
 * - data/map/2027/pilot_places.json (data-pipeline/build_pilot_places.py): each municipality's extent
 *   and the places to centre the map (INEGI localities, OpenStreetMap neighbourhoods under ODbL);
 * - data/land_values/2027/<code>-<slug>/homogeneous_areas.csv: the homogeneous areas of Decree 386,
 *   with the page and line where each is printed.
 * The page gets one small JSON per municipality (/estima-tu-terreno/datos/<code>.json) instead of
 * the whole state. Nothing here computes a figure: unit values travel as the text the decree prints.
 */

import archivo from '../../../../data/map/2027/pilot_places.json' with { type: 'json' };

import type { LugarDelMapa } from './areas-homogeneas.ts';

export { areasDeManzana, areasDelCsv, type AreaHomogenea, type DatosMunicipio, type LugarDelMapa } from './areas-homogeneas.ts';

export interface MunicipioPiloto {
  readonly cadastral_code: string;
  readonly inegi_code: string;
  readonly name: string;
  /** West, south, east, north, in degrees (WGS84). */
  readonly bbox: readonly [number, number, number, number];
  readonly places: readonly LugarDelMapa[];
}

// The JSON's kind is a plain string; build_pilot_places.py writes only «colonia» or «localidad» (tested there).
export const MUNICIPIOS_PILOTO = archivo.municipalities as unknown as readonly MunicipioPiloto[];
