/**
 * The unit land value (VUS) of the pilot, located by the engine (packages/motor-valuacion, `ubicarVus`)
 * from the published CSVs of Decree 386 for one municipality: the block gives the homogeneous area;
 * when the main access faces a street with a band in that block, the band's VUS applies to the whole
 * lot (docs/reglas-valuacion.md sections 3.1 and 3.2; CFEM art. 191; Manual IV.4.1, paso SEGUNDO).
 * This module chooses nothing itself: it asks the engine and returns its answer as text.
 */

import { leerAreasPublicadas, leerBandasPublicadas } from '../../../../../packages/motor-valuacion/src/adaptadores/csv-tablas.ts';
import { tablasEnMemoria } from '../../../../../packages/motor-valuacion/src/adaptadores/tablas-en-memoria.ts';
import { toFixed } from '../../../../../packages/motor-valuacion/src/decimal.ts';
import type { TablasSuelo } from '../../../../../packages/motor-valuacion/src/puertos/tablas-suelo.ts';
import { ubicarVus } from '../../../../../packages/motor-valuacion/src/vus.ts';

export const EJERCICIO = 2027;

/** The published tables of one municipality, as the engine's port. */
export interface TablasPiloto {
  readonly tablas: TablasSuelo;
  readonly municipio: string;
  /** True while the edition is validated but not in force (before 1 Jan 2027): practice mode. */
  readonly practica: boolean;
}

export function tablasDelMunicipio(municipio: string, areasCsv: string, bandasCsv: string, practica: boolean): TablasPiloto {
  const tablas = tablasEnMemoria({
    ediciones: [{ ejercicio: EJERCICIO, estado: practica ? 'validated' : 'in_force' }],
    areas: leerAreasPublicadas(areasCsv, EJERCICIO),
    bandas: leerBandasPublicadas(bandasCsv, EJERCICIO),
  });
  return { tablas, municipio, practica };
}

/** A street with a band in the block, as the decree prints it, with its published value(s). */
export interface CalleConBanda {
  readonly calle: string;
  readonly valores: readonly string[];
}

/** The streets with a band in a block, each once, in the order of the decree. */
export function callesConBanda(t: TablasPiloto, zona: string, manzana: string): CalleConBanda[] {
  const porCalle = new Map<string, { calle: string; valores: Set<string> }>();
  for (const b of t.tablas.bandasDeManzana({ municipio: t.municipio, ejercicio: EJERCICIO, zona, manzana })) {
    const llave = b.calle.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().replace(/\s+/g, ' ').trim();
    const r = porCalle.get(llave) ?? { calle: b.calle, valores: new Set<string>() };
    r.valores.add(String(b.valorUnitarioM2));
    porCalle.set(llave, r);
  }
  return [...porCalle.values()].map((r) => ({ calle: r.calle, valores: [...r.valores] }));
}

export type VusPiloto =
  | {
      readonly ok: true;
      readonly vus: string;
      readonly origen: 'area' | 'banda';
      readonly codigoArea: string;
      readonly tipoArea: string;
      readonly codigosBanda: readonly string[];
      readonly calle: string | null;
      readonly pagina: number | null;
    }
  | { readonly ok: false; readonly motivo: 'banda-ambigua'; readonly candidatos: readonly { codigo: string; vus: string }[] }
  | { readonly ok: false; readonly motivo: 'fuera-de-tabla' | 'otro' };

/**
 * The VUS of a block, and of the street of the main access when the reader gives one. A street the
 * block has no band on keeps the area VUS. Where one street of the block carries two published values,
 * the engine refuses to choose until the band code is given (pending num. 4 of section 10).
 */
export function vusDelPredio(
  t: TablasPiloto,
  consulta: { readonly zona: string; readonly manzana: string; readonly calle?: string; readonly codigoBanda?: string },
): VusPiloto {
  const r = ubicarVus(
    {
      municipio: t.municipio,
      ejercicio: EJERCICIO,
      zona: consulta.zona,
      manzana: consulta.manzana,
      ...(consulta.calle === undefined ? {} : { calleAccesoPrincipal: consulta.calle }),
      ...(consulta.codigoBanda === undefined ? {} : { codigoBanda: consulta.codigoBanda }),
    },
    t.tablas,
    { modoPractica: t.practica },
  );
  if (!r.ok) {
    if (r.error.codigo === 'banda-ambigua') {
      return {
        ok: false,
        motivo: 'banda-ambigua',
        candidatos: r.error.candidatos.map((c) => ({ codigo: c.codigo, vus: String(c.valorUnitarioM2) })),
      };
    }
    return { ok: false, motivo: r.error.codigo === 'manzana-fuera-de-tabla' ? 'fuera-de-tabla' : 'otro' };
  }
  const u = r.ubicacion;
  return {
    ok: true,
    vus: toFixed(u.valorUnitarioSuelo, 2),
    origen: u.origen,
    codigoArea: u.area.codigo,
    tipoArea: u.area.tipo,
    codigosBanda: u.banda?.codigos ?? [],
    calle: u.banda?.calle ?? null,
    pagina: u.fuente?.pagina ?? null,
  };
}

/**
 * A published block of an area (its zone and block), so a reader who chose the area from the list
 * still gets the VUS from the engine. Same area, same VUS, whichever of its blocks is asked.
 */
export function manzanaDeArea(t: TablasPiloto, codigoArea: string): { zona: string; manzana: string } | undefined {
  const area = t.tablas.areaPorCodigo({ municipio: t.municipio, ejercicio: EJERCICIO, codigo: codigoArea });
  const manzana = area?.manzanas[0];
  return area === undefined || manzana === undefined ? undefined : { zona: area.zona, manzana };
}

/** 1 Jan 2027, 00:00 in Mexico City (UTC−6): Decree 386 enters into force (docs/reglas-valuacion.md). */
const ENTRADA_EN_VIGOR = Date.UTC(2027, 0, 1, 6);

/** Before the decree is in force the pilot appraises in practice mode, and says so. */
export function edicionEnPractica(hoy: Date): boolean {
  return hoy.getTime() < ENTRADA_EN_VIGOR;
}
