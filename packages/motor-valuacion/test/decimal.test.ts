import { describe, expect, it } from 'vitest';
import {
  add,
  compare,
  decimal,
  div,
  isPositive,
  max,
  min,
  mul,
  numeric,
  ONE,
  product,
  round,
  sub,
  toFixed,
  toText,
  truncate,
  ZERO,
} from '../src/decimal.ts';

// The Manual Catastral requires exact decimal arithmetic: factors to five decimals, unit values
// and surfaces to two, and "redondeado" (rounded), never truncated
// (docs/reglas-valuacion.md section 5). Binary floating point cannot do that, so every figure of
// the engine goes through this fixed-point type.

describe('decimal', () => {
  it('reads a plain decimal string exactly', () => {
    expect(toText(decimal('3263.00'))).toBe('3263');
    expect(toText(decimal('0.05'))).toBe('0.05');
    expect(toText(decimal('-1.25'))).toBe('-1.25');
  });

  it('reads integers and numbers', () => {
    expect(toText(decimal(105))).toBe('105');
    expect(toText(decimal(7.5))).toBe('7.5');
    expect(toText(decimal(0n))).toBe('0');
  });

  it('keeps the tenths that binary floating point cannot', () => {
    // 0.1 + 0.2 === 0.30000000000000004 with JavaScript numbers.
    expect(toText(add(decimal('0.1'), decimal('0.2')))).toBe('0.3');
    expect(compare(add(decimal('0.1'), decimal('0.2')), decimal('0.3'))).toBe(0);
  });

  it.each([
    ['empty', ''],
    ['not a number', 'abc'],
    ['exponent notation', '1e5'],
    ['two dots', '1.2.3'],
    ['a thousands separator', '1,000.00'],
    ['leading space', ' 1.00'],
    ['more decimals than the engine keeps', `0.${'1'.repeat(21)}`],
  ])('rejects %s', (_label, text) => {
    expect(() => decimal(text)).toThrow(RangeError);
  });

  it.each([
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['a number that only prints in exponent notation', 1e21],
  ])('rejects %s', (_label, value) => {
    expect(() => decimal(value)).toThrow(RangeError);
  });

  it('adds, subtracts and multiplies exactly', () => {
    expect(toText(add(decimal('389160.00'), decimal('432000.00')))).toBe('821160');
    expect(toText(sub(decimal('500.00'), decimal('350.25')))).toBe('149.75');
    expect(toText(mul(decimal('250.00'), decimal('1556.64')))).toBe('389160');
    expect(toText(mul(decimal('0.92000'), decimal('0.94000')))).toBe('0.8648');
  });

  it('divides with enough working precision', () => {
    expect(toText(round(div(decimal('35.00'), decimal('45.73')), 5))).toBe('0.76536');
    expect(toText(div(decimal('1.65'), decimal('80.00')))).toBe('0.020625');
  });

  it('refuses to divide by zero', () => {
    expect(() => div(decimal('1.00'), decimal('0'))).toThrow(RangeError);
  });

  it('rounds half away from zero, as the Manual says "redondeado"', () => {
    expect(toText(round(decimal('0.979375'), 5))).toBe('0.97938');
    expect(toText(round(decimal('0.5142857142857142857'), 5))).toBe('0.51429');
    expect(toText(round(decimal('2.5'), 0))).toBe('3');
    expect(toText(round(decimal('-2.5'), 0))).toBe('-3');
    expect(toText(round(decimal('0.025'), 2))).toBe('0.03');
  });

  it('truncates toward zero, to name the mistake of a student who cut instead of rounding', () => {
    // The Manual says "redondeado"; truncating is the error the evaluators of the simulator detect.
    expect(toText(truncate(decimal('0.909828'), 5))).toBe('0.90982');
    expect(toText(truncate(decimal('-2.59'), 1))).toBe('-2.5');
    expect(toText(truncate(decimal('1649.5402368'), 2))).toBe('1649.54');
    expect(toText(truncate(decimal('7'), 20))).toBe('7');
    expect(toText(truncate(decimal('2.9'), 0))).toBe('2');
    expect(() => truncate(decimal('1'), 21)).toThrow(RangeError);
    expect(() => truncate(decimal('1'), 1.5)).toThrow(RangeError);
    expect(() => truncate(decimal('1'), -1)).toThrow(RangeError);
  });

  it('rounding is idempotent and keeps an exact value', () => {
    expect(toText(round(decimal('0.86480'), 5))).toBe('0.8648');
    expect(toText(round(round(decimal('0.1234567'), 5), 5))).toBe('0.12346');
  });

  it('rejects a negative number of places', () => {
    expect(() => round(decimal('1.00'), -1)).toThrow(RangeError);
  });

  it('renders a fixed number of decimals, for pesos with centavos', () => {
    expect(toFixed(decimal('389160'), 2)).toBe('389160.00');
    expect(toFixed(decimal('0.043240'), 2)).toBe('0.04');
    expect(toFixed(decimal('1556.6400'), 2)).toBe('1556.64');
    expect(toFixed(decimal('0.8648'), 5)).toBe('0.86480');
    expect(toFixed(decimal('-0.5'), 2)).toBe('-0.50');
  });

  it('compares values', () => {
    expect(compare(decimal('0.50000'), decimal('0.5'))).toBe(0);
    expect(compare(decimal('0.49999'), decimal('0.50000'))).toBe(-1);
    expect(compare(decimal('1.30'), decimal('1.00'))).toBe(1);
  });

  it('keeps every decimal the engine holds when nothing is cut', () => {
    const many = `0.${'1'.repeat(20)}`;
    expect(toText(round(decimal(many), 20))).toBe(many);
  });

  it('picks the smaller and the greater value', () => {
    expect(toText(max(decimal('0.50000'), decimal('0.86480')))).toBe('0.8648');
    expect(toText(max(decimal('0.86480'), decimal('0.50000')))).toBe('0.8648');
    expect(toText(min(decimal('1.03520'), ONE))).toBe('1');
    expect(toText(min(ONE, decimal('1.03520')))).toBe('1');
  });

  it('tells a positive figure from zero and from a negative one', () => {
    expect(isPositive(decimal('0.01'))).toBe(true);
    expect(isPositive(ZERO)).toBe(false);
    expect(isPositive(decimal('-0.01'))).toBe(false);
  });

  it('multiplies a list of factors, and the empty product is one', () => {
    expect(toText(product([decimal('0.92'), decimal('0.94')]))).toBe('0.8648');
    expect(toText(product([]))).toBe('1');
  });

  it('reads anything the engine accepts as a figure', () => {
    expect(toText(numeric('1.25'))).toBe('1.25');
    expect(toText(numeric(1.25))).toBe('1.25');
    expect(toText(numeric(3n))).toBe('3');
    expect(toText(numeric(decimal('1.25')))).toBe('1.25');
  });

  it('renders zero and whole figures', () => {
    expect(toText(ZERO)).toBe('0');
    expect(toFixed(ZERO, 2)).toBe('0.00');
    expect(toFixed(decimal('105'), 0)).toBe('105');
  });
});
