import { isPositive, mul, numeric, type Decimal, type Numeric } from './decimal.ts';

/**
 * Land area of a rectangular lot, in square metres.
 *
 * Exact decimal arithmetic, like every figure of the engine: a surface fed to a valuation is
 * normalized to two decimals by the step that consumes it (docs/reglas-valuacion.md section 5), and
 * no rounding happens here.
 *
 * The lot base of a homogeneous area follows this identity: AB = FeB × FoB (Manual Catastral 2024,
 * apartado IV.4.1, paso TERCERO).
 *
 * @param frente - Street frontage in metres (a figure greater than 0).
 * @param fondo - Lot depth in metres (a figure greater than 0).
 * @throws {RangeError} When either measurement is not a figure greater than 0.
 */
export function areaRectangular(frente: Numeric, fondo: Numeric): Decimal {
  return mul(medidaPositiva(frente, 'frente'), medidaPositiva(fondo, 'fondo'));
}

function medidaPositiva(value: Numeric, name: string): Decimal {
  const medida = numeric(value);
  if (!isPositive(medida)) {
    throw new RangeError(`${name} must be a figure greater than 0 (received ${String(value)})`);
  }
  return medida;
}
