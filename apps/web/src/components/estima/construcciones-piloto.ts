/**
 * Constructions of the pilot «Estima tu terreno»: the typologies the reader chooses from, and the value
 * of each construction, located and computed by the engine (packages/motor-valuacion: `ubicarVuc`,
 * `vidaUtilDeTipologia`, `superficieConstruidaDibujada`, `valorUnidadConstructiva`; docs/reglas-valuacion.md
 * section 4). Everything the reader gives is chosen from a list; nothing is typed.
 */

import { leerValoresConstruccion } from '../../../../../packages/motor-valuacion/src/adaptadores/csv-tablas.ts';
import { tablasEnMemoria } from '../../../../../packages/motor-valuacion/src/adaptadores/tablas-en-memoria.ts';
import { valorUnidadConstructiva, type GradoConservacion } from '../../../../../packages/motor-valuacion/src/construccion.ts';
import { add, decimal, round, toFixed } from '../../../../../packages/motor-valuacion/src/decimal.ts';
import type { TablasConstruccion } from '../../../../../packages/motor-valuacion/src/puertos/tablas-construccion.ts';
import { superficieConstruidaDibujada } from '../../../../../packages/motor-valuacion/src/superficie-dibujada.ts';
import { vidaUtilDeTipologia } from '../../../../../packages/motor-valuacion/src/vida-util.ts';
import { ubicarVuc } from '../../../../../packages/motor-valuacion/src/vuc.ts';
import { EJERCICIO } from './vus-piloto.ts';

/** A typology the reader can choose: only those measured in m², which a drawn footprint can measure. */
export interface TipologiaPiloto {
  readonly codigo: string;
  readonly uso: string;
  readonly clase: string;
  readonly categoria: string;
  /** Page of its sheet in RCAT art. 48. */
  readonly paginaRcat: number;
}

export interface CatalogoConstruccion {
  readonly tablas: TablasConstruccion;
  readonly tipologias: readonly TipologiaPiloto[];
  readonly practica: boolean;
}

function filas(texto: string): Record<string, string>[] {
  const [encabezado, ...resto] = texto.trim().split(/\r?\n/);
  const columnas = encabezado!.split(',');
  return resto.map((linea) => {
    const c = linea.split(',');
    return Object.fromEntries(columnas.map((k, i) => [k, c[i] ?? '']));
  });
}

/**
 * The catalogue from the decree's table of construction values and the typology names of RCAT art. 48
 * (data/catalogs/2027). Typologies measured in ML, M3, KG or TON (fences, tanks, lifts…) are left
 * out: a footprint drawn on the map gives m² only.
 */
export function catalogoConstruccion(valoresCsv: string, nombresCsv: string, practica: boolean): CatalogoConstruccion {
  const valores = leerValoresConstruccion(valoresCsv, EJERCICIO);
  const tablas = tablasEnMemoria({
    ediciones: [{ ejercicio: EJERCICIO, estado: practica ? 'validated' : 'in_force' }],
    areas: [],
    bandas: [],
    valoresConstruccion: valores,
  });
  const enM2 = new Set(valores.filter((v) => v.unidad === 'M2').map((v) => v.tipologia));
  const tipologias = filas(nombresCsv)
    .filter((n) => enM2.has(n['code']!))
    .map((n) => ({
      codigo: n['code']!,
      uso: n['use_name']!,
      clase: n['class_name']!,
      categoria: n['category']!,
      paginaRcat: Number(n['rcat_page']),
    }));
  return { tablas, tipologias, practica };
}

const unicos = (xs: readonly string[]) => [...new Set(xs)];

export const usos = (c: CatalogoConstruccion) => unicos(c.tipologias.map((t) => t.uso));
export const clases = (c: CatalogoConstruccion, uso: string) => unicos(c.tipologias.filter((t) => t.uso === uso).map((t) => t.clase));
export const categorias = (c: CatalogoConstruccion, uso: string, clase: string) =>
  c.tipologias.filter((t) => t.uso === uso && t.clase === clase);

/** The five grades of conservation (Manual IV.4.2.1 num. 2; RCAT art. 48 fr. II). */
export const CONSERVACION: readonly GradoConservacion[] = ['bueno', 'normal', 'regular', 'malo', 'ruinoso'];

/** Levels the selector offers. FN has no cap (section 4.2); the pilot is for urban lots. */
export const NIVELES = Array.from({ length: 10 }, (_, i) => i + 1);

/**
 * Ages the selector offers, in whole years. Past 80, the longest useful life of the table, FEC stays
 * at its floor of 0.60000 for every typology, so «more than 80» is one option, valued as 81.
 */
export const ANIOS = Array.from({ length: 82 }, (_, i) => i);
export const ANIOS_MAS_DE_80 = 81;

export interface ConstruccionElegida {
  readonly tipologia: string;
  /** Drawn footprint, m², as the engine measured it (`superficieDibujada`). */
  readonly desplanteM2: string;
  readonly niveles: number;
  readonly anios: number;
  readonly conservacion: GradoConservacion;
}

export type ValorConstruccionPiloto =
  | {
      readonly ok: true;
      readonly tipologia: string;
      readonly superficieConstruida: string;
      readonly vuc: string;
      readonly paginaDecreto: number | null;
      readonly vidaUtil: number;
      readonly vidaUtilSoloManual: boolean;
      readonly fec: string;
      readonly fgc: string;
      readonly fn: string;
      readonly factor: string;
      readonly sinEdadNiNiveles: boolean;
      readonly valorUnitarioAplicable: string;
      readonly valor: string;
    }
  | { readonly ok: false; readonly motivo: 'tipologia' | 'superficie' };

/** The value of one construction, every figure from the engine, as text with its decimals. */
export function valuarConstruccion(c: CatalogoConstruccion, e: ConstruccionElegida): ValorConstruccionPiloto {
  const vuc = ubicarVuc({ ejercicio: EJERCICIO, tipologia: e.tipologia }, c.tablas, { modoPractica: c.practica });
  const vida = vidaUtilDeTipologia(e.tipologia);
  if (!vuc.ok || !vida.ok || vuc.ubicacion.unidad !== 'M2') return { ok: false, motivo: 'tipologia' };
  let cantidad;
  try {
    cantidad = superficieConstruidaDibujada(e.desplanteM2, e.niveles);
  } catch {
    return { ok: false, motivo: 'superficie' };
  }
  const v = valorUnidadConstructiva({
    cantidad,
    unidad: 'M2',
    valorUnitarioConstruccion: vuc.ubicacion.valorUnitarioConstruccion,
    anios: e.anios,
    vidaUtilAnios: vida.vidaUtilAnios,
    conservacion: e.conservacion,
    niveles: e.niveles,
    tipologia: vuc.ubicacion.tipologia,
  });
  return {
    ok: true,
    tipologia: vuc.ubicacion.tipologia,
    superficieConstruida: toFixed(v.cantidad, 2),
    vuc: toFixed(vuc.ubicacion.valorUnitarioConstruccion, 2),
    paginaDecreto: vuc.ubicacion.fuente?.pagina ?? null,
    vidaUtil: vida.vidaUtilAnios,
    vidaUtilSoloManual: vida.fuente === 'solo-manual',
    fec: toFixed(v.factores.edad, 5),
    fgc: toFixed(v.factores.conservacion, 5),
    fn: toFixed(v.factores.niveles, 5),
    factor: toFixed(v.factores.aplicable, 5),
    sinEdadNiNiveles: v.factores.sinEdadNiNiveles,
    valorUnitarioAplicable: toFixed(v.valorUnitarioAplicable, 2),
    valor: toFixed(v.valor, 2),
  };
}

/**
 * The estimate of the property: the land estimate without factors plus the value of each construction
 * (VCC, the sum of the units, Manual IV.4.2 step 7), to two decimals. Not a cadastral value: the land
 * part omits its factors (section 3.6).
 */
export function sumaEstimacion(terreno: string, construcciones: readonly string[]): { construcciones: string; total: string } {
  const vcc = construcciones.reduce((s, v) => add(s, decimal(v)), decimal('0'));
  return { construcciones: toFixed(round(vcc, 2), 2), total: toFixed(round(add(decimal(terreno), vcc), 2), 2) };
}
