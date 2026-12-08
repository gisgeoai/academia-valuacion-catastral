import { describe, expect, it } from 'vitest';
import { areaRectangular, toFixed, toText } from '../src/index.ts';

describe('areaRectangular', () => {
  // Control case: Tablas de valores 2027 (Decreto 386, Gaceta del Gobierno del
  // Estado de México), Cuautitlán, zona 01, área homogénea COD 004:
  // lote tipo H3, frente 7 m, fondo 15 m, área 105 m².
  it('matches the control case from the 2027 value tables (7 × 15 = 105)', () => {
    expect(toText(areaRectangular('7', '15'))).toBe('105');
  });

  it('is exact with decimal measurements, where binary floating point is not', () => {
    // 7.5 * 12.2 === 91.49999999999999 with JavaScript numbers.
    expect(toText(areaRectangular('7.5', '12.2'))).toBe('91.5');
    expect(toFixed(areaRectangular('7.5', '12.2'), 2)).toBe('91.50');
  });

  it.each([
    ['zero frente', '0', '15'],
    ['zero fondo', '7', '0'],
    ['negative frente', '-7', '15'],
    ['negative fondo', '7', '-15'],
  ])('rejects %s', (_label, frente, fondo) => {
    expect(() => areaRectangular(frente, fondo)).toThrow(RangeError);
  });

  it.each([
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
  ])('rejects a non-finite value (%s)', (_label, value) => {
    expect(() => areaRectangular(value, '15')).toThrow(RangeError);
    expect(() => areaRectangular('7', value)).toThrow(RangeError);
  });

  it('names the invalid argument in the error message', () => {
    expect(() => areaRectangular('7', '0')).toThrow(/fondo/);
    expect(() => areaRectangular('-1', '15')).toThrow(/frente/);
  });
});
