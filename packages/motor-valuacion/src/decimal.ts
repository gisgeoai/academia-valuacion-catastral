/**
 * Exact decimal arithmetic for cadastral figures.
 *
 * The Manual Catastral del Estado de México (Gaceta del Gobierno, 29-may-2024) fixes where a figure
 * is rounded and to how many decimals: every factor and the product of factors to five decimals,
 * unit values and surfaces to two, and the result in pesos with centavos
 * (apartados IV, IV.4.1 and IV.4.2; see docs/reglas-valuacion.md section 5). It says "redondeado",
 * so the engine rounds half away from zero, and it rounds **only** at those steps.
 *
 * Binary floating point cannot hold 0.1, so no `number` arithmetic happens in the engine: a value is
 * a bigint of hundred-quintillionths (scale {@link SCALE}), which is exact for every figure the
 * tables publish and leaves room for the intermediate quotients of the factors.
 *
 * Multiplication and division truncate what does not fit in {@link SCALE} decimals. That cannot
 * change a rounded result: a quotient or product that lands exactly on a rounding tie (…5 at the
 * next decimal) has few enough decimals to be exact here, and a value that needs more decimals than
 * that is never exactly on a tie, so an error of 10^-20 cannot move it across one.
 */

/** Decimals kept internally. Working precision for the quotients of the factor formulas. */
const SCALE = 20;
const UNIT = 10n ** BigInt(SCALE);
const PLAIN_DECIMAL = /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?$/;

/** An exact decimal number. Build it with {@link decimal}; the field is an implementation detail. */
export interface Decimal {
  /** Value in units of 10^-SCALE. */
  readonly units: bigint;
}

/**
 * An exact decimal from a plain decimal string (preferred), a safe number or a bigint.
 *
 * A string must be a plain decimal: optional minus sign, digits, optional fraction, no exponent, no
 * separators, no leading or trailing space, and at most {@link SCALE} decimals. A number is read
 * through its shortest round-trip text, so `0.1` is exactly one tenth; a number that only prints in
 * exponent notation is rejected, because the caller means a figure, not a magnitude.
 *
 * @throws {RangeError} When the value is not a plain decimal the engine can hold exactly.
 */
export function decimal(value: string | number | bigint): Decimal {
  if (typeof value === 'bigint') return { units: value * UNIT };
  const text = typeof value === 'number' ? numberText(value) : value;
  if (!PLAIN_DECIMAL.test(text)) {
    throw new RangeError(`not a plain decimal number: ${JSON.stringify(text)}`);
  }
  const [whole, fraction = ''] = text.replace('-', '').split('.') as [string, string?];
  if (fraction.length > SCALE) {
    throw new RangeError(`${text} has more than ${SCALE} decimals, which the engine does not keep`);
  }
  const units = BigInt(whole + fraction.padEnd(SCALE, '0'));
  return { units: text.startsWith('-') ? -units : units };
}

function numberText(value: number): string {
  if (!Number.isFinite(value)) {
    throw new RangeError(`not a finite number: ${value}`);
  }
  const text = String(value);
  if (!PLAIN_DECIMAL.test(text)) {
    throw new RangeError(`${value} does not print as a plain decimal number (got ${text})`);
  }
  return text;
}

/** a + b, exact. */
export function add(a: Decimal, b: Decimal): Decimal {
  return { units: a.units + b.units };
}

/** a - b, exact. */
export function sub(a: Decimal, b: Decimal): Decimal {
  return { units: a.units - b.units };
}

/** a × b, truncated toward zero at SCALE decimals. */
export function mul(a: Decimal, b: Decimal): Decimal {
  return { units: (a.units * b.units) / UNIT };
}

/**
 * a ÷ b, truncated toward zero at SCALE decimals.
 *
 * @throws {RangeError} When b is zero.
 */
export function div(a: Decimal, b: Decimal): Decimal {
  if (b.units === 0n) throw new RangeError('division by zero');
  return { units: (a.units * UNIT) / b.units };
}

/** The product of every value, left to right. The empty product is one. */
export function product(values: readonly Decimal[]): Decimal {
  return values.reduce(mul, ONE);
}

/**
 * `value` rounded to `places` decimals, half away from zero ("redondeado", Manual IV.4.1).
 *
 * @throws {RangeError} When `places` is not an integer between 0 and SCALE.
 */
export function round(value: Decimal, places: number): Decimal {
  if (!Number.isInteger(places) || places < 0 || places > SCALE) {
    throw new RangeError(`places must be an integer between 0 and ${SCALE} (received ${places})`);
  }
  const step = 10n ** BigInt(SCALE - places);
  if (step === 1n) return value;
  // Stryker disable next-line EqualityOperator: equivalent mutant. For zero both readings give the
  // same result, because -0n is 0n in bigint arithmetic.
  const negative = value.units < 0n;
  const magnitude = negative ? -value.units : value.units;
  const remainder = magnitude % step;
  const rounded = magnitude - remainder + (remainder * 2n >= step ? step : 0n);
  return { units: negative ? -rounded : rounded };
}

/**
 * `value` cut to `places` decimals, toward zero. The engine never truncates a figure: this exists
 * only so the evaluators of the simulator can recognize a student who cut instead of rounding.
 *
 * @throws {RangeError} When `places` is not an integer between 0 and SCALE.
 */
export function truncate(value: Decimal, places: number): Decimal {
  if (!Number.isInteger(places) || places < 0 || places > SCALE) {
    throw new RangeError(`places must be an integer between 0 and ${SCALE} (received ${places})`);
  }
  const step = 10n ** BigInt(SCALE - places);
  // bigint division truncates toward zero.
  return { units: (value.units / step) * step };
}

/** -1, 0 or 1, as `a` is smaller than, equal to or greater than `b`. */
export function compare(a: Decimal, b: Decimal): -1 | 0 | 1 {
  if (a.units < b.units) return -1;
  return a.units > b.units ? 1 : 0;
}

/** The greater of two values. */
export function max(a: Decimal, b: Decimal): Decimal {
  // Stryker disable next-line EqualityOperator: equivalent mutant. When the two are equal it does
  // not matter which one comes back: a Decimal is a value, and both hold the same units.
  return compare(a, b) >= 0 ? a : b;
}

/** The smaller of two values. */
export function min(a: Decimal, b: Decimal): Decimal {
  // Stryker disable next-line EqualityOperator: equivalent mutant, as in max.
  return compare(a, b) <= 0 ? a : b;
}

/** True when the value is greater than zero. */
export function isPositive(value: Decimal): boolean {
  return value.units > 0n;
}

/** The value as text, with no trailing zeros: for messages, logs and tests. */
export function toText(value: Decimal): string {
  return render(value, SCALE).replace(/\.?0+$/, '') || '0';
}

/**
 * The value rounded to `places` decimals and rendered with exactly that many: `toFixed(x, 2)` is a
 * figure in pesos with centavos.
 *
 * @throws {RangeError} When `places` is not an integer between 0 and SCALE.
 */
export function toFixed(value: Decimal, places: number): string {
  return render(round(value, places), places);
}

function render(value: Decimal, places: number): string {
  // Stryker disable next-line EqualityOperator: equivalent mutant. For zero both readings give the
  // same result, because -0n is 0n in bigint arithmetic.
  const negative = value.units < 0n;
  const digits = (negative ? -value.units : value.units).toString().padStart(SCALE + 1, '0');
  const whole = digits.slice(0, digits.length - SCALE);
  const fraction = digits.slice(digits.length - SCALE, digits.length - SCALE + places);
  const sign = negative ? '-' : '';
  return places === 0 ? `${sign}${whole}` : `${sign}${whole}.${fraction}`;
}

/** Zero. */
export const ZERO: Decimal = decimal('0');
/** One: the neutral factor of the Manual, written 1.00000. */
export const ONE: Decimal = decimal('1');

/** What the engine accepts as a figure: an exact {@link Decimal}, or anything {@link decimal} reads. */
export type Numeric = Decimal | string | number | bigint;

/** A {@link Numeric} as an exact decimal. */
export function numeric(value: Numeric): Decimal {
  return typeof value === 'object' ? value : decimal(value);
}
