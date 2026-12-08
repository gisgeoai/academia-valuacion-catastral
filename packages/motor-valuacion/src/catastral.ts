/**
 * The total cadastral value of a parcel: `Valor catastral = VCT + VCC`.
 *
 * Source: Manual Catastral del Estado de México 2024, apartado IV, and CFEM arts. 199 and 200,
 * written out in docs/reglas-valuacion.md sections 2, 5 and 9 num. 10.
 *
 * In pesos with cents and **with no minimum**: the norms consulted fix no minimum cadastral value
 * per parcel, and the only minimums are the floors of the factors (section 5). The tariff by ranges
 * of the property tax (CFEM art. 109) is tax, not cadastral value, and is not applied here.
 */

import { add, round, type Decimal, type Numeric } from './decimal.ts';
import { valorConstruccion, type UnidadConstructiva, type ValorConstruccion } from './construccion.ts';
import { valorTerreno, type Predio, type ValorTerreno } from './terreno.ts';

const DECIMALES_VALOR = 2;

/** The cadastral value of a parcel, with the two values it is made of. */
export interface ValorCatastral {
  readonly terreno: ValorTerreno;
  readonly construccion: ValorConstruccion;
  /** VCT + VCC, to two decimals. */
  readonly valorCatastral: Decimal;
}

/**
 * Appraises a parcel whole: its land with the unit value located for its block, and each of its
 * constructive units with the unit value of its typology.
 *
 * A parcel with no construction is valued with a VCC of 0.00, which is a valid result.
 *
 * @param predio - The land, with the judgment inputs it declares.
 * @param valorUnitarioSuelo - VUS of the homogeneous area or the value band (see `ubicarVus`).
 * @param construcciones - The constructive units, each with its own VUC.
 * @throws {RangeError} When a figure or a measurement is not valid for its step.
 */
export function valorCatastral(
  predio: Predio,
  valorUnitarioSuelo: Numeric,
  construcciones: readonly UnidadConstructiva[] = [],
): ValorCatastral {
  const terreno = valorTerreno(predio, valorUnitarioSuelo);
  const construccion = valorConstruccion(construcciones);
  return {
    terreno,
    construccion,
    valorCatastral: round(
      add(terreno.valorCatastralTerreno, construccion.valorCatastralConstruccion),
      DECIMALES_VALOR,
    ),
  };
}
