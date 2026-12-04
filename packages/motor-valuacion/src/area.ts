/**
 * Land area of a rectangular lot, in square metres.
 *
 * Pure and deterministic: no rounding is applied here. Rounding rules belong
 * to the valuation step that consumes this area and must cite the Manual
 * Catastral when they are added.
 *
 * @param frente - Street frontage in metres (must be a finite number > 0).
 * @param fondo - Lot depth in metres (must be a finite number > 0).
 * @throws {RangeError} When either measurement is not a finite number > 0.
 */
export function areaRectangular(frente: number, fondo: number): number {
  assertPositiveMeasurement(frente, 'frente');
  assertPositiveMeasurement(fondo, 'fondo');
  return frente * fondo;
}

function assertPositiveMeasurement(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a finite number greater than 0 (received ${value})`);
  }
}
