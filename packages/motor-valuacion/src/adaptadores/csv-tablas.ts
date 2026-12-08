/**
 * CSV adapter of the land-value tables port: the text of the files the pipeline publishes in
 * `data/land_values/<year>/<municipality>/` becomes records of the port.
 *
 * It receives the **text** of a file, never a path: reading a file is the caller's job, so the engine
 * keeps no data access (ADR-03). The fiscal year comes from the caller because the files do not
 * carry it — it is the name of the directory.
 *
 * Nothing is corrected here. A figure arrives as published (a value printed as `7` stays `7`) and
 * only becomes an exact decimal when a calculation consumes it; a street name the decree printed
 * truncated stays truncated. What the adapter does do is refuse text it cannot read as a record, at
 * the row where it happens, instead of letting a malformed figure travel into a valuation.
 */

import { UNIDADES_DE_MEDIDA, type UnidadDeMedida } from '../construccion.ts';
import { decimal } from '../decimal.ts';
import type { FuenteRegistro } from '../puertos/publicacion.ts';
import type { ValorUnitarioConstruccion } from '../puertos/tablas-construccion.ts';
import type { AreaHomogenea, BandaValor } from '../puertos/tablas-suelo.ts';

/** Columns of `homogeneous_areas.csv` the engine needs. */
const COLUMNAS_AREA = [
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
] as const;

/** Columns of `value_bands.csv` the engine needs. */
const COLUMNAS_BANDA = [
  'municipality_code',
  'zone',
  'street_name',
  'cod',
  'blocks',
  'value_per_m2',
  'source_page',
] as const;

/**
 * Columns of `construction_unit_values.csv` the engine needs. The value column carries the fiscal
 * year in its name (`value_2027`), so it is built from the year the caller gives.
 */
const COLUMNAS_CONSTRUCCION = ['code', 'category', 'unit', 'source_page'] as const;

/** Separator of the list of blocks inside a field, as the pipeline writes it. */
const SEPARADOR_MANZANAS = '|';

/** One row of the file, with the number it has in the file (the header is row 1). */
interface Fila {
  readonly numero: number;
  readonly campos: ReadonlyMap<string, string>;
}

/**
 * Splits CSV text into rows of fields (RFC 4180): double quotes protect a separator or a newline,
 * and `""` inside a quoted field is one quote. LF and CRLF both end a row, and a blank row is
 * skipped, so a file that ends with a newline reads clean.
 */
function filasCsv(contenido: string): string[][] {
  const filas: string[][] = [];
  let campos: string[] = [];
  let campo = '';
  let entreComillas = false;

  const cierraFila = (): void => {
    campos.push(campo);
    campo = '';
    if (!(campos.length === 1 && campos[0] === '')) filas.push(campos);
    campos = [];
  };

  for (let i = 0; i < contenido.length; i += 1) {
    const caracter = contenido.charAt(i);
    if (entreComillas) {
      if (caracter !== '"') {
        campo += caracter;
      } else if (contenido.charAt(i + 1) === '"') {
        campo += '"';
        i += 1;
      } else {
        entreComillas = false;
      }
      continue;
    }
    if (caracter === '"' && campo === '') {
      entreComillas = true;
    } else if (caracter === ',') {
      campos.push(campo);
      campo = '';
    } else if (caracter === '\n') {
      cierraFila();
    } else if (caracter !== '\r') {
      campo += caracter;
    }
  }
  if (campo !== '' || campos.length > 0) cierraFila();
  return filas;
}

/**
 * Reads the text as a table with the given columns.
 *
 * @throws {RangeError} When a required column is missing, or a row has a different number of fields
 * than the header.
 */
function tabla(contenido: string, requeridas: readonly string[]): readonly Fila[] {
  const filas = filasCsv(contenido);
  const cabecera = filas[0];
  if (cabecera === undefined) throw new RangeError('the file has no header row');
  const faltantes = requeridas.filter((columna) => !cabecera.includes(columna));
  if (faltantes.length > 0) {
    throw new RangeError(`the file has no column ${faltantes.join(', ')}`);
  }
  return filas.slice(1).map((campos, indice) => {
    const numero = indice + 2;
    if (campos.length !== cabecera.length) {
      throw new RangeError(
        `row ${numero} has ${campos.length} fields and the header has ${cabecera.length}`,
      );
    }
    return {
      numero,
      campos: new Map(cabecera.map((columna, posicion) => [columna, campos[posicion] ?? ''])),
    };
  });
}

function opcional(fila: Fila, columna: string): string | undefined {
  const valor = fila.campos.get(columna)?.trim() ?? '';
  return valor === '' ? undefined : valor;
}

function texto(fila: Fila, columna: string): string {
  const valor = opcional(fila, columna);
  if (valor === undefined) throw new RangeError(`row ${fila.numero}: ${columna} is empty`);
  return valor;
}

/** A published figure, kept as text: it is only checked here, never rounded or rewritten. */
function cifra(fila: Fila, columna: string): string {
  const valor = texto(fila, columna);
  try {
    decimal(valor);
  } catch (causa) {
    throw new RangeError(`row ${fila.numero}: ${columna} is not a plain decimal (${valor})`, {
      cause: causa,
    });
  }
  return valor;
}

function enteroPositivo(fila: Fila, columna: string): number {
  const valor = texto(fila, columna);
  if (!/^[0-9]+$/u.test(valor) || Number(valor) === 0) {
    throw new RangeError(`row ${fila.numero}: ${columna} is not a positive whole number (${valor})`);
  }
  return Number(valor);
}

function enteroPositivoOpcional(fila: Fila, columna: string): number | undefined {
  return opcional(fila, columna) === undefined ? undefined : enteroPositivo(fila, columna);
}

function manzanas(fila: Fila): readonly string[] {
  const lista = texto(fila, 'blocks')
    .split(SEPARADOR_MANZANAS)
    .map((manzana) => manzana.trim())
    .filter((manzana) => manzana !== '');
  if (lista.length === 0) throw new RangeError(`row ${fila.numero}: blocks is empty`);
  return lista;
}

function fuente(fila: Fila): FuenteRegistro {
  const linea = enteroPositivoOpcional(fila, 'source_line');
  const sha = opcional(fila, 'pdf_sha256');
  return {
    pagina: enteroPositivo(fila, 'source_page'),
    ...(linea === undefined ? {} : { linea }),
    ...(sha === undefined ? {} : { pdfSha256: sha }),
  };
}

/**
 * Reads the homogeneous areas of a municipality from the text of its `homogeneous_areas.csv`.
 *
 * @param contenido - Contents of the file.
 * @param ejercicio - Fiscal year of the edition, the name of the directory that holds the file.
 * @throws {RangeError} When the text is not that file, or a row is not a readable record.
 */
export function leerAreasPublicadas(contenido: string, ejercicio: number): readonly AreaHomogenea[] {
  return tabla(contenido, COLUMNAS_AREA).map((fila) => ({
    municipio: texto(fila, 'municipality_code'),
    ejercicio,
    zona: texto(fila, 'zone'),
    codigo: texto(fila, 'cod'),
    tipo: texto(fila, 'area_type'),
    frenteBaseM: cifra(fila, 'frontage_m'),
    fondoBaseM: cifra(fila, 'depth_m'),
    areaBaseM2: cifra(fila, 'lot_area_m2'),
    valorUnitarioM2: cifra(fila, 'value_per_m2'),
    manzanas: manzanas(fila),
    fuente: fuente(fila),
  }));
}

/** The unit of measurement of a row, which has to be one the table publishes. */
function unidadDeMedida(fila: Fila): UnidadDeMedida {
  const valor = texto(fila, 'unit');
  const unidad = UNIDADES_DE_MEDIDA.find((publicada) => publicada === valor);
  if (unidad === undefined) {
    throw new RangeError(
      `row ${fila.numero}: unit ${valor} is not published; the table uses ${UNIDADES_DE_MEDIDA.join(', ')}`,
    );
  }
  return unidad;
}

/**
 * Reads the statewide table of construction values from the text of
 * `data/catalogs/<year>/construction_unit_values.csv`.
 *
 * The value column carries the fiscal year in its name, so the year the caller gives is also what
 * names the column it reads (`value_2027`).
 *
 * @throws {RangeError} When the text is not that file, or a row is not a readable record.
 */
export function leerValoresConstruccion(
  contenido: string,
  ejercicio: number,
): readonly ValorUnitarioConstruccion[] {
  const columnaValor = `value_${ejercicio}`;
  return tabla(contenido, [...COLUMNAS_CONSTRUCCION, columnaValor]).map((fila) => ({
    ejercicio,
    tipologia: texto(fila, 'code'),
    categoria: texto(fila, 'category'),
    unidad: unidadDeMedida(fila),
    valorUnitario: cifra(fila, columnaValor),
    fuente: { pagina: enteroPositivo(fila, 'source_page') },
  }));
}

/**
 * Reads the value bands of a municipality from the text of its `value_bands.csv`.
 *
 * A municipality with no bands in the decree has a file with only its header, and reads as an empty
 * list (protocol section 6: 30 municipalities).
 *
 * @throws {RangeError} When the text is not that file, or a row is not a readable record.
 */
export function leerBandasPublicadas(contenido: string, ejercicio: number): readonly BandaValor[] {
  return tabla(contenido, COLUMNAS_BANDA).map((fila) => ({
    municipio: texto(fila, 'municipality_code'),
    ejercicio,
    zona: texto(fila, 'zone'),
    codigo: texto(fila, 'cod'),
    calle: texto(fila, 'street_name'),
    valorUnitarioM2: cifra(fila, 'value_per_m2'),
    manzanas: manzanas(fila),
    fuente: fuente(fila),
  }));
}
