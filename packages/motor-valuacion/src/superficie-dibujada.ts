import { add, compare, decimal, isPositive, mul, numeric, round, type Decimal, type Numeric } from './decimal.ts';

/**
 * Surface of a lot drawn over the base map, and the land estimate without factors of the pilot
 * «Estima tu terreno» (docs/reglas-valuacion.md section 3.6).
 *
 * A drawn surface is **not** the land surface (SP) of a valuation: the Manual Catastral takes SP from
 * the property document or from a survey by the municipal cadastre (Manual Catastral 2024, formato
 * «Muestreo de operaciones comerciales», instructivo de llenado, Gaceta 29-may-2024 p. 172). This
 * module never feeds the valuation sequence of section 3.1.
 */

/** A vertex as a map gives it: longitude and latitude in degrees, WGS84 (EPSG:4326). */
export interface PuntoGeografico {
  readonly lon: number;
  readonly lat: number;
}

/** A vertex in UTM zone 14 north (EPSG:32614), in metres, rounded to the millimetre. */
export interface PuntoUtm {
  readonly este: Decimal;
  readonly norte: Decimal;
}

/**
 * Largest drawn surface the pilot accepts: 5 ha. A product decision for urban lots, not a rule of the
 * regulation (docs/reglas-valuacion.md section 3.6; maintainer's decision of 17-dec-2026).
 */
export const SUPERFICIE_DIBUJADA_MAXIMA_M2 = decimal('50000');

const DECIMALES_COORDENADA = 3;
const DECIMALES_SUPERFICIE = 2;
const DECIMALES_VALOR = 2;

// UTM zone 14 north on WGS84: «proyección Universal Transversa de Mercator (UTM) con datum WGS84 y
// esferoide WGS84, que para la entidad correspondería la zona 14» (Manual Catastral 2024, VI.4.1,
// núm. 8, Gaceta 29-may-2024 p. 103). Parameters of EPSG:32614.
const SEMIEJE_MAYOR = 6378137;
const APLANAMIENTO = 1 / 298.257223563;
const MERIDIANO_CENTRAL = -99;
const LIMITE_OESTE = -102;
const LIMITE_ESTE = -96;
const LATITUD_MINIMA = -80;
const LATITUD_MAXIMA = 84;
const FACTOR_DE_ESCALA = 0.9996;
const FALSO_ESTE = 500000;

// Krüger series to sixth order in the third flattening n (Karney 2011, «Transverse Mercator with an
// accuracy of a few nanometers», J. Geodesy 85:475–485, eqs. 14 and 35). Floating point is a criterio
// of geodesy, not of valuation: the series needs trigonometry, and each coordinate is rounded to the
// millimetre before any exact arithmetic (section 3.6).
// Stryker disable ArithmeticOperator: equivalent mutants. The terms of fourth order and above move a
// coordinate of zone 14 by less than 0.1 mm, so no test at the millimetre can tell them apart; the
// series as a whole is checked against PROJ at seven points (test/superficie-dibujada.test.ts).
const N = APLANAMIENTO / (2 - APLANAMIENTO);
const RADIO_RECTIFICANTE = (SEMIEJE_MAYOR / (1 + N)) * (1 + N ** 2 / 4 + N ** 4 / 64 + N ** 6 / 256);
const EXCENTRICIDAD = (2 * Math.sqrt(N)) / (1 + N);
const ALFA = [
  N / 2 - (2 * N ** 2) / 3 + (5 * N ** 3) / 16 + (41 * N ** 4) / 180 - (127 * N ** 5) / 288 + (7891 * N ** 6) / 37800,
  (13 * N ** 2) / 48 - (3 * N ** 3) / 5 + (557 * N ** 4) / 1440 + (281 * N ** 5) / 630 - (1983433 * N ** 6) / 1935360,
  (61 * N ** 3) / 240 - (103 * N ** 4) / 140 + (15061 * N ** 5) / 26880 + (167603 * N ** 6) / 181440,
  (49561 * N ** 4) / 161280 - (179 * N ** 5) / 168 + (6601661 * N ** 6) / 7257600,
  (34729 * N ** 5) / 80640 - (3418889 * N ** 6) / 1995840,
  (212378941 * N ** 6) / 319334400,
];
// Stryker restore ArithmeticOperator

/**
 * Projects a WGS84 point to UTM zone 14 north, rounded to the millimetre.
 *
 * @throws {RangeError} When a coordinate is not finite, the longitude is outside zone 14 (102° W to
 *   96° W) or the latitude is outside the UTM band (80° S to 84° N).
 */
export function proyectarUtm14(punto: PuntoGeografico): PuntoUtm {
  const { lon, lat } = punto;
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
    throw new RangeError(`a vertex must have finite coordinates (received ${lon}, ${lat})`);
  }
  if (lon < LIMITE_OESTE || lon > LIMITE_ESTE) {
    throw new RangeError(`longitude ${lon} is outside UTM zone 14 (from ${LIMITE_OESTE} to ${LIMITE_ESTE})`);
  }
  if (lat < LATITUD_MINIMA || lat > LATITUD_MAXIMA) {
    throw new RangeError(`latitude ${lat} is outside the UTM band (from ${LATITUD_MINIMA} to ${LATITUD_MAXIMA})`);
  }
  const phi = (lat * Math.PI) / 180;
  const lambda = ((lon - MERIDIANO_CENTRAL) * Math.PI) / 180;
  const sinPhi = Math.sin(phi);
  const tau = Math.sinh(Math.atanh(sinPhi) - EXCENTRICIDAD * Math.atanh(EXCENTRICIDAD * sinPhi));
  const xiPrima = Math.atan2(tau, Math.cos(lambda));
  const etaPrima = Math.atanh(Math.sin(lambda) / Math.sqrt(1 + tau * tau));
  let xi = xiPrima;
  let eta = etaPrima;
  ALFA.forEach((alfa, i) => {
    const k = 2 * (i + 1);
    xi += alfa * Math.sin(k * xiPrima) * Math.cosh(k * etaPrima);
    eta += alfa * Math.cos(k * xiPrima) * Math.sinh(k * etaPrima);
  });
  return {
    este: aMilimetros(FALSO_ESTE + FACTOR_DE_ESCALA * RADIO_RECTIFICANTE * eta),
    norte: aMilimetros(FACTOR_DE_ESCALA * RADIO_RECTIFICANTE * xi),
  };
}

function aMilimetros(metros: number): Decimal {
  return decimal(metros.toFixed(DECIMALES_COORDENADA));
}

/**
 * Exact area of a simple polygon in the plane, by the surveyor formula: |Σ (xᵢ·yᵢ₊₁ − xᵢ₊₁·yᵢ)| / 2.
 * No rounding: the caller rounds the surface (section 5).
 *
 * The ring is open: the last vertex must not repeat the first.
 *
 * @throws {RangeError} With fewer than 3 vertices, two consecutive equal vertices, or sides that
 *   cross, touch or overlap (the polygon is not simple, so the formula would not give its surface).
 */
export function areaEnPlano(vertices: readonly PuntoUtm[]): Decimal {
  const n = vertices.length;
  if (n < 3) {
    throw new RangeError(`a polygon needs at least 3 vertices (received ${n})`);
  }
  const p = vertices.map((v) => ({ x: v.este.units, y: v.norte.units }));
  p.forEach((a, i) => {
    const b = p[(i + 1) % n]!;
    if (a.x === b.x && a.y === b.y) {
      throw new RangeError(`vertex ${i} is repeated by the next one: a side has no length`);
    }
  });
  verificarQueNoSeCruza(p);
  let doble = 0n;
  p.forEach((a, i) => {
    const b = p[(i + 1) % n]!;
    // Stryker disable next-line AssignmentOperator: equivalent mutant. Subtracting every term gives
    // the opposite sign, which the absolute value below removes.
    doble += a.x * b.y - b.x * a.y;
  });
  // Stryker disable next-line EqualityOperator: equivalent mutant. At 0 both branches give 0.
  const absoluto = doble < 0n ? -doble : doble;
  // Units are 10^-20 m, so each product is in 10^-40 m²; dividing by 2 × 10^20 brings the area back
  // to the engine's scale. It is exact while coordinates have at most 9 decimals (a product has at
  // most 18, the half adds one); drawn vertices have 3. Beyond that it truncates at 10^-20 m².
  return { units: absoluto / (2n * 10n ** 20n) };
}

/** A point in engine units (10^-20 m), for the exact tests of the polygon. */
export interface Punto {
  readonly x: bigint;
  readonly y: bigint;
}

function orientacion(a: Punto, b: Punto, c: Punto): -1 | 0 | 1 {
  const v = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  return v > 0n ? 1 : v < 0n ? -1 : 0;
}

/**
 * Whether the closed segments a–b and c–d share at least one point. If they are not collinear, the
 * classic orientation test decides, endpoints included (a vertex that touches another side is a
 * shared point). If they are collinear, they meet when their extents along the line overlap.
 */
export function segmentosSeTocan(a: Punto, b: Punto, c: Punto, d: Punto): boolean {
  const o1 = orientacion(a, b, c);
  const o2 = orientacion(a, b, d);
  if (o1 === 0 && o2 === 0) {
    const eje = a.x === b.x ? (p: Punto) => p.y : (p: Punto) => p.x;
    const [ab0, ab1] = ordenados(eje(a), eje(b));
    const [cd0, cd1] = ordenados(eje(c), eje(d));
    return ab0 <= cd1 && cd0 <= ab1;
  }
  return o1 !== o2 && orientacion(c, d, a) !== orientacion(c, d, b);
}

function ordenados(u: bigint, v: bigint): readonly [bigint, bigint] {
  // Stryker disable next-line EqualityOperator: equivalent mutant. When u equals v both orders match.
  return u < v ? [u, v] : [v, u];
}

function verificarQueNoSeCruza(p: readonly Punto[]): void {
  const n = p.length;
  for (let i = 0; i < n; i++) {
    const a = p[i]!;
    const b = p[(i + 1) % n]!;
    // The next side shares vertex b: it is wrong only if it doubles back over this one.
    const c = p[(i + 2) % n]!;
    // Stryker disable next-line EqualityOperator: equivalent mutant. The dot product is 0 only when c
    // equals b, which the check of repeated vertices has already refused.
    if (orientacion(a, b, c) === 0 && (a.x - b.x) * (c.x - b.x) + (a.y - b.y) * (c.y - b.y) > 0n) {
      throw new RangeError(`side ${i} doubles back over the previous one: two sides overlap`);
    }
    // Sides that share no vertex must not meet at all.
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segmentosSeTocan(a, b, p[j]!, p[(j + 1) % n]!)) {
        throw new RangeError(`sides ${i} and ${j} cross or touch: the drawing crosses itself`);
      }
    }
  }
}

/**
 * Surface of a drawn lot in square metres, two decimals (section 3.6): each vertex projected to UTM
 * zone 14 and rounded to the millimetre, then the exact surveyor formula, rounded half away from zero.
 * A closed ring (first vertex repeated at the end) is accepted.
 *
 * @throws {RangeError} When a vertex is outside zone 14, the polygon is not simple or has fewer than 3
 *   vertices, or the surface is over {@link SUPERFICIE_DIBUJADA_MAXIMA_M2}.
 */
export function superficieDibujada(vertices: readonly PuntoGeografico[]): Decimal {
  const primero = vertices[0];
  const ultimo = vertices.at(-1);
  // Stryker disable next-line EqualityOperator: equivalent mutant. A single vertex is refused either
  // way: kept, or dropped as its own closing vertex.
  const cerrado = vertices.length > 1 && primero!.lon === ultimo!.lon && primero!.lat === ultimo!.lat;
  const abierto = cerrado ? vertices.slice(0, -1) : vertices;
  const superficie = round(areaEnPlano(abierto.map(proyectarUtm14)), DECIMALES_SUPERFICIE);
  if (compare(superficie, SUPERFICIE_DIBUJADA_MAXIMA_M2) > 0) {
    throw new RangeError(`the drawn surface is over the pilot's cap of 50000 m² (5 ha)`);
  }
  return superficie;
}

/** Land estimate without factors (section 3.6). Not a cadastral value. */
export interface EstimacionSinFactores {
  readonly superficieDibujadaM2: Decimal;
  readonly valorUnitarioSuelo: Decimal;
  /** VUS × drawn surface, two decimals. */
  readonly estimacion: Decimal;
}

/**
 * Land estimate of a drawn lot: VUS × drawn surface, rounded to two decimals (section 5). It omits the
 * seven factors of Manual IV.4.1 (criterio, section 3.6), as if all seven were 1.00000, which is not the
 * model lot of the area when the surface differs from its base area. Never the VCT.
 *
 * @throws {RangeError} When the surface or the unit value is not a figure greater than 0.
 */
export function estimacionSinFactores(superficieDibujadaM2: Numeric, valorUnitarioSuelo: Numeric): EstimacionSinFactores {
  const superficie = positivo(superficieDibujadaM2, 'superficieDibujadaM2');
  const vus = positivo(valorUnitarioSuelo, 'valorUnitarioSuelo');
  return {
    superficieDibujadaM2: superficie,
    valorUnitarioSuelo: vus,
    estimacion: round(mul(vus, superficie), DECIMALES_VALOR),
  };
}

function positivo(value: Numeric, name: string): Decimal {
  const cifra = numeric(value);
  if (!isPositive(cifra)) {
    throw new RangeError(`${name} must be a figure greater than 0 (received ${String(value)})`);
  }
  return cifra;
}

/**
 * Most drawings one property may have: one per block, up to 3 (docs/reglas-valuacion.md section 3.6;
 * maintainer's decision of 17-dec-2026).
 */
export const DIGITALIZACIONES_MAXIMAS = 3;

/** One drawing: its surface and the VUS of the area of the block it lies in. */
export interface Digitalizacion {
  readonly superficieDibujadaM2: Numeric;
  readonly valorUnitarioSuelo: Numeric;
}

/** Estimate of a property drawn as one piece per block. Not a cadastral value. */
export interface EstimacionPorManzanas {
  readonly partes: readonly EstimacionSinFactores[];
  readonly superficieTotalM2: Decimal;
  /** Sum of the rounded estimates of the parts. */
  readonly estimacion: Decimal;
}

/**
 * Estimate of a property that spans several blocks: one drawing per block, each estimated with the VUS
 * of its block's area and rounded to two decimals, then added without rounding again (criterio,
 * section 3.6). The 50000 m² cap tops the sum of the surfaces. That each drawing lies inside a single
 * block is the caller's job: the engine has no block geometry.
 *
 * @throws {RangeError} With no drawings or more than {@link DIGITALIZACIONES_MAXIMAS}, a part whose
 *   surface or unit value is not positive, or a total surface over {@link SUPERFICIE_DIBUJADA_MAXIMA_M2}.
 */
export function estimacionPorManzanas(digitalizaciones: readonly Digitalizacion[]): EstimacionPorManzanas {
  const n = digitalizaciones.length;
  if (n < 1 || n > DIGITALIZACIONES_MAXIMAS) {
    throw new RangeError(`a property takes 1 to ${DIGITALIZACIONES_MAXIMAS} drawings, one per block (received ${n})`);
  }
  const partes = digitalizaciones.map((d) => estimacionSinFactores(d.superficieDibujadaM2, d.valorUnitarioSuelo));
  const superficieTotalM2 = partes.map((p) => p.superficieDibujadaM2).reduce(add);
  if (compare(superficieTotalM2, SUPERFICIE_DIBUJADA_MAXIMA_M2) > 0) {
    throw new RangeError(`the drawn surfaces add up to more than the pilot's cap of 50000 m² (5 ha)`);
  }
  return { partes, superficieTotalM2, estimacion: partes.map((p) => p.estimacion).reduce(add) };
}
