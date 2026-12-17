/**
 * The homogeneous areas of Decree 386 and the data the pilot page fetches per municipality. No JSON
 * import here: this module goes to the browser, the state-wide files stay at build time (piloto.ts).
 */

export interface LugarDelMapa {
  readonly name: string;
  readonly kind: 'colonia' | 'localidad';
  readonly lon: number;
  readonly lat: number;
}

/** One homogeneous area of Decree 386, as the page shows it. */
export interface AreaHomogenea {
  readonly zona: string;
  readonly cod: string;
  readonly tipo: string;
  /** Blocks of the zone the area covers, as printed. */
  readonly manzanas: readonly string[];
  /** Unit land value (VUS) in pesos per m², exactly as printed. */
  readonly vus: string;
  /** Page of the decree's PDF where the area is printed. */
  readonly pagina: number;
}

/** What the page fetches when a municipality is chosen. */
export interface DatosMunicipio {
  readonly codigo: string;
  readonly nombre: string;
  readonly bbox: readonly [number, number, number, number];
  readonly lugares: readonly LugarDelMapa[];
  readonly areas: readonly AreaHomogenea[];
  /** The published CSVs of Decree 386, as text, for the engine's adapters (VUS by area or band). */
  readonly csvAreas: string;
  readonly csvBandas: string;
}

const COLUMNAS = [
  'municipality_code',
  'zone',
  'cod',
  'area_type',
  'blocks',
  'frontage_m',
  'depth_m',
  'lot_area_m2',
  'value_per_m2',
  'source_page',
  'source_line',
  'spill',
  'pdf_sha256',
] as const;

/**
 * The homogeneous areas of one municipality from its CSV (no quoted fields: the pipeline writes none),
 * ordered by zone and code. A row that does not have the published shape is a data error.
 */
export function areasDelCsv(texto: string): AreaHomogenea[] {
  const [encabezado, ...filas] = texto.trim().split(/\r?\n/);
  if (encabezado !== COLUMNAS.join(',')) throw new Error('homogeneous_areas.csv: unexpected header');
  return filas
    .map((fila) => {
      const c = fila.split(',');
      if (c.length !== COLUMNAS.length) throw new Error(`homogeneous_areas.csv: bad row ${JSON.stringify(fila)}`);
      const vus = c[8]!;
      if (!/^\d+\.\d{2}$/.test(vus)) throw new Error(`homogeneous_areas.csv: bad value ${JSON.stringify(vus)}`);
      return {
        zona: c[1]!,
        cod: c[2]!,
        tipo: c[3]!,
        manzanas: c[4] === '' ? [] : c[4]!.split('|'),
        vus,
        pagina: Number(c[9]),
      };
    })
    .sort((a, b) => a.zona.localeCompare(b.zona) || a.cod.localeCompare(b.cod));
}

/** The areas of a zone that list a block: how the Manual locates the area (IV.4.1, step 1). */
export function areasDeManzana(areas: readonly AreaHomogenea[], zona: string, manzana: string): AreaHomogenea[] {
  const z = zona.trim().padStart(2, '0');
  const m = manzana.trim().padStart(3, '0');
  return areas.filter((a) => a.zona === z && a.manzanas.includes(m));
}

/** The zones of a municipality that the decree lists, sorted. */
export function zonasDe(areas: readonly AreaHomogenea[]): string[] {
  return [...new Set(areas.map((a) => a.zona))].sort();
}

/** The blocks the decree lists in a zone, sorted, each once. */
export function manzanasDeZona(areas: readonly AreaHomogenea[], zona: string): string[] {
  return [...new Set(areas.filter((a) => a.zona === zona).flatMap((a) => a.manzanas))].sort();
}

/**
 * The homogeneous area of a zone and block. In the 2027 decree each published zone and block belongs
 * to one area only (checked over the 125 municipalities in piloto.test.ts); if a block were listed by
 * two areas the answer would be ambiguous and this returns undefined, so the reader chooses.
 */
export function areaDeManzana(areas: readonly AreaHomogenea[], zona: string, manzana: string): AreaHomogenea | undefined {
  const encontradas = areasDeManzana(areas, zona, manzana);
  return encontradas.length === 1 ? encontradas[0] : undefined;
}
