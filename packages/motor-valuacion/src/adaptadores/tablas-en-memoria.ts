/**
 * In-memory adapter of the land-value tables port.
 *
 * It indexes records that somebody else already read — the CSV adapter, a database query, a
 * synthetic fixture of a lesson — so the engine itself never touches a file (ADR-03).
 *
 * It is also the last gate of the invariants that layer V4 of the validation protocol enforces on
 * the published data (data-pipeline/protocolo_validacion.md). A caller can feed it anything, and a
 * table that breaks one of those invariants cannot be looked up unambiguously, so it is refused
 * while it is being indexed instead of producing a wrong value later.
 */

import { compare, numeric, type Numeric } from '../decimal.ts';
import type { EdicionTablas } from '../puertos/publicacion.ts';
import type {
  ClaveTipologia,
  TablasDeValores,
  ValorUnitarioConstruccion,
} from '../puertos/tablas-construccion.ts';
import type {
  AreaHomogenea,
  BandaValor,
  ClaveArea,
  ClaveManzana,
} from '../puertos/tablas-suelo.ts';

/** Published records of one or more editions. */
export interface DatosTablas {
  readonly ediciones: readonly EdicionTablas[];
  readonly areas: readonly AreaHomogenea[];
  readonly bandas: readonly BandaValor[];
  /** The statewide table of construction values. Absent means an edition with no VUC loaded yet. */
  readonly valoresConstruccion?: readonly ValorUnitarioConstruccion[];
}

/** Separator of the index keys: a control character no cadastral code contains. */
const SEP = '\u001f';

function parte(value: string): string {
  return value.trim();
}

function clave(...partes: readonly (string | number)[]): string {
  return partes.map((p) => (typeof p === 'number' ? String(p) : parte(p))).join(SEP);
}

/** Numeric fields of an area: V4 error (b) compares them between zones of the same code. */
const CIFRAS_AREA = ['frenteBaseM', 'fondoBaseM', 'areaBaseM2', 'valorUnitarioM2'] as const;

function mismaCifra(a: Numeric, b: Numeric): boolean {
  return compare(numeric(a), numeric(b)) === 0;
}

function difiere(a: AreaHomogenea, b: AreaHomogenea): boolean {
  if (a.tipo !== b.tipo) return true;
  return CIFRAS_AREA.some((campo) => !mismaCifra(a[campo], b[campo]));
}

/**
 * Builds the port from records already read.
 *
 * @throws {RangeError} When the records break an invariant of V4: two editions of the same fiscal
 * year; the same area code twice in a zone (error (a)); an area code whose figures differ between
 * zones (error (b)); a block listed by two areas of the same zone (error (c)); or a block listed
 * twice by the same band code of a zone (error (h)). Also when a typology is published twice in the
 * same edition, which `catalog.construction_unit_value` forbids too.
 */
export function tablasEnMemoria(datos: DatosTablas): TablasDeValores {
  const ediciones = new Map<number, EdicionTablas>();
  for (const edicion of datos.ediciones) {
    if (ediciones.has(edicion.ejercicio)) {
      throw new RangeError(`two editions of fiscal year ${edicion.ejercicio}`);
    }
    ediciones.set(edicion.ejercicio, edicion);
  }

  const areasPorZonaCodigo = new Map<string, AreaHomogenea>();
  const areasPorCodigo = new Map<string, AreaHomogenea>();
  const areasPorManzana = new Map<string, AreaHomogenea>();
  for (const area of datos.areas) {
    const enZona = clave(area.municipio, area.ejercicio, area.zona, area.codigo);
    if (areasPorZonaCodigo.has(enZona)) {
      throw new RangeError(
        `area ${area.codigo} is published twice in zone ${area.zona} of municipality ${area.municipio} (V4 error (a))`,
      );
    }
    areasPorZonaCodigo.set(enZona, area);

    const enMunicipio = clave(area.municipio, area.ejercicio, area.codigo);
    const otra = areasPorCodigo.get(enMunicipio);
    if (otra === undefined) {
      areasPorCodigo.set(enMunicipio, area);
    } else if (difiere(otra, area)) {
      throw new RangeError(
        `area ${area.codigo} of municipality ${area.municipio} publishes different figures in zones ${otra.zona} and ${area.zona} (V4 error (b))`,
      );
    }

    for (const manzana of area.manzanas) {
      const enManzana = clave(area.municipio, area.ejercicio, area.zona, manzana);
      const previa = areasPorManzana.get(enManzana);
      if (previa !== undefined) {
        throw new RangeError(
          `block ${manzana} of zone ${area.zona} is listed by areas ${previa.codigo} and ${area.codigo} of municipality ${area.municipio} (V4 error (c))`,
        );
      }
      areasPorManzana.set(enManzana, area);
    }
  }

  const bandasPorManzana = new Map<string, BandaValor[]>();
  const manzanasPorCodigoBanda = new Set<string>();
  for (const banda of datos.bandas) {
    for (const manzana of banda.manzanas) {
      const porCodigo = clave(banda.municipio, banda.ejercicio, banda.zona, banda.codigo, manzana);
      if (manzanasPorCodigoBanda.has(porCodigo)) {
        throw new RangeError(
          `band ${banda.codigo} of zone ${banda.zona} lists block ${manzana} twice in municipality ${banda.municipio} (V4 error (h))`,
        );
      }
      manzanasPorCodigoBanda.add(porCodigo);

      const enManzana = clave(banda.municipio, banda.ejercicio, banda.zona, manzana);
      const lista = bandasPorManzana.get(enManzana);
      if (lista === undefined) bandasPorManzana.set(enManzana, [banda]);
      else lista.push(banda);
    }
  }

  const construccionPorTipologia = new Map<string, ValorUnitarioConstruccion>();
  const construccionPorEjercicio = new Map<number, ValorUnitarioConstruccion[]>();
  for (const valor of datos.valoresConstruccion ?? []) {
    const porTipologia = clave(valor.ejercicio, valor.tipologia);
    if (construccionPorTipologia.has(porTipologia)) {
      throw new RangeError(
        `typology ${valor.tipologia} is published twice in the ${valor.ejercicio} table of construction values`,
      );
    }
    construccionPorTipologia.set(porTipologia, valor);
    const lista = construccionPorEjercicio.get(valor.ejercicio);
    if (lista === undefined) construccionPorEjercicio.set(valor.ejercicio, [valor]);
    else lista.push(valor);
  }

  return {
    edicion: (ejercicio) => ediciones.get(ejercicio),
    areaDeManzana: (c: ClaveManzana) =>
      areasPorManzana.get(clave(c.municipio, c.ejercicio, c.zona, c.manzana)),
    areaPorCodigo: (c: ClaveArea) => areasPorCodigo.get(clave(c.municipio, c.ejercicio, c.codigo)),
    bandasDeManzana: (c: ClaveManzana) =>
      bandasPorManzana.get(clave(c.municipio, c.ejercicio, c.zona, c.manzana)) ?? [],
    valorUnitarioConstruccion: (c: ClaveTipologia) =>
      construccionPorTipologia.get(clave(c.ejercicio, c.tipologia)),
    tipologiasPublicadas: (ejercicio: number) => construccionPorEjercicio.get(ejercicio) ?? [],
  };
}
