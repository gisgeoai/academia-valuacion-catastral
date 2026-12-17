import { describe, expect, it } from 'vitest';
import {
  areaEnPlano,
  DIGITALIZACIONES_MAXIMAS,
  estimacionPorManzanas,
  decimal,
  estimacionSinFactores,
  proyectarUtm14,
  superficieDibujada,
  SUPERFICIE_DIBUJADA_MAXIMA_M2,
  toFixed,
  toText,
  type PuntoUtm,
} from '../src/index.ts';
import { segmentosSeTocan } from '../src/superficie-dibujada.ts';

// docs/reglas-valuacion.md section 3.6. All coordinates are synthetic points, not parcels.
//
// Reference values of the projection come from PROJ (EPSG:4326 -> EPSG:32614, always_xy) through
// DuckDB 1.1.3 spatial, run on 17-dec-2026 outside the engine, and are rounded here to the
// millimetre by hand. The two points on the central meridian follow from the definition of UTM.

function utm(este: string, norte: string): PuntoUtm {
  return { este: decimal(este), norte: decimal(norte) };
}

describe('proyectarUtm14', () => {
  it('puts the central meridian at the equator on the false easting and northing (500000, 0)', () => {
    // UTM zone 14: central meridian 99° W, false easting 500 000 m, false northing 0 m.
    const p = proyectarUtm14({ lon: -99, lat: 0 });
    expect(toFixed(p.este, 3)).toBe('500000.000');
    expect(toFixed(p.norte, 3)).toBe('0.000');
  });

  it('keeps a point on the central meridian at easting 500000', () => {
    // PROJ: (-99, 19.5) -> 500000.000000, 2156152.853082
    const p = proyectarUtm14({ lon: -99, lat: 19.5 });
    expect(toFixed(p.este, 3)).toBe('500000.000');
    expect(toFixed(p.norte, 3)).toBe('2156152.853');
  });

  it.each([
    // [lon, lat, PROJ easting, PROJ northing, both rounded to the millimetre]
    [-98.5, 19.3, '552530.443', '2134098.088'], // 552530.443497, 2134098.087545
    [-100.6, 18.4, '330988.093', '2035185.929'], // 330988.093401, 2035185.929161
    [-99.13321, 19.43255, '486016.277', '2148694.688'], // 486016.276889, 2148694.687990
    [-96.0001, 20.3, '813315.883', '2247527.369'], // 813315.883228, 2247527.368713 (east edge of the zone)
    [-101.9999, 19.0, '184146.347', '2103521.234'], // 184146.347021, 2103521.234014 (west edge)
  ])('matches PROJ to the millimetre at (%s, %s)', (lon, lat, este, norte) => {
    const p = proyectarUtm14({ lon, lat });
    expect(toFixed(p.este, 3)).toBe(este);
    expect(toFixed(p.norte, 3)).toBe(norte);
  });

  it('rounds each coordinate to the millimetre', () => {
    // PROJ 552530.443497 -> 552530.443 (three decimals, not more).
    expect(toText(proyectarUtm14({ lon: -98.5, lat: 19.3 }).este)).toBe('552530.443');
  });

  it.each([
    ['east of zone 14', -95.9, 19, /zone 14/],
    ['west of zone 14', -102.1, 19, /zone 14/],
    ['north of the UTM band', -99, 84.5, /band/],
    ['south of the UTM band', -99, -80.5, /band/],
    ['with a NaN longitude', Number.NaN, 19, /finite/],
    ['with a NaN latitude', -99, Number.NaN, /finite/],
    ['with an infinite latitude', -99, Number.POSITIVE_INFINITY, /finite/],
  ])('rejects a point %s, saying why', (_label, lon, lat, why) => {
    expect(() => proyectarUtm14({ lon, lat })).toThrow(RangeError);
    expect(() => proyectarUtm14({ lon, lat })).toThrow(why);
  });

  it('accepts the zone limits themselves (102° W and 96° W) and the band limits (80° S, 84° N)', () => {
    expect(() => proyectarUtm14({ lon: -102, lat: 19 })).not.toThrow();
    expect(() => proyectarUtm14({ lon: -96, lat: 19 })).not.toThrow();
    expect(() => proyectarUtm14({ lon: -99, lat: 84 })).not.toThrow();
    expect(() => proyectarUtm14({ lon: -99, lat: -80 })).not.toThrow();
  });

  it('puts the southern hemisphere below the equator (negative northing, no false northing)', () => {
    // EPSG:32614 is zone 14 north: false northing 0 everywhere, so a southern latitude is negative.
    expect(proyectarUtm14({ lon: -99, lat: -1 }).norte.units < 0n).toBe(true);
  });
});

describe('areaEnPlano (surveyor formula, exact)', () => {
  it('measures a 20 × 30 rectangle as 600 m²', () => {
    const r = [utm('0', '0'), utm('20', '0'), utm('20', '30'), utm('0', '30')];
    expect(toText(areaEnPlano(r))).toBe('600');
  });

  it('gives the same area clockwise and counterclockwise', () => {
    const r = [utm('0', '0'), utm('0', '30'), utm('20', '30'), utm('20', '0')];
    expect(toText(areaEnPlano(r))).toBe('600');
  });

  it('measures a right triangle with legs 10 and 5 as 25 m²', () => {
    expect(toText(areaEnPlano([utm('0', '0'), utm('10', '0'), utm('0', '5')]))).toBe('25');
  });

  it('measures a concave L shape as 64 m² (10 × 4 + 4 × 6)', () => {
    const l = [utm('0', '0'), utm('10', '0'), utm('10', '4'), utm('4', '4'), utm('4', '10'), utm('0', '10')];
    expect(toText(areaEnPlano(l))).toBe('64');
  });

  it('is exact with decimal coordinates (7.5 × 12.2 = 91.5)', () => {
    const r = [utm('0', '0'), utm('7.5', '0'), utm('7.5', '12.2'), utm('0', '12.2')];
    expect(toText(areaEnPlano(r))).toBe('91.5');
  });

  it('does not round: an area of 0.0005 m² is kept whole', () => {
    // Triangle with legs 0.01 and 0.1: 0.01 × 0.1 / 2 = 0.0005.
    expect(toText(areaEnPlano([utm('0', '0'), utm('0.01', '0'), utm('0', '0.1')]))).toBe('0.0005');
  });

  it('works far from the origin, with real-size UTM coordinates', () => {
    // The 20 × 30 rectangle moved to (431700, 2133040): same 600 m².
    const r = [utm('431700', '2133040'), utm('431720', '2133040'), utm('431720', '2133070'), utm('431700', '2133070')];
    expect(toText(areaEnPlano(r))).toBe('600');
  });

  it.each([
    ['no vertices', [] as PuntoUtm[]],
    ['two vertices', [utm('0', '0'), utm('1', '0')]],
  ])('rejects %s', (_label, vertices) => {
    expect(() => areaEnPlano(vertices)).toThrow(/at least 3/);
  });

  it('rejects two consecutive equal vertices', () => {
    expect(() => areaEnPlano([utm('0', '0'), utm('10', '0'), utm('10', '0'), utm('0', '10')])).toThrow(/repeated/);
  });

  it('rejects the last vertex equal to the first (the caller drops the closing vertex)', () => {
    expect(() => areaEnPlano([utm('0', '0'), utm('10', '0'), utm('0', '10'), utm('0', '0')])).toThrow(/repeated/);
  });

  it('rejects three collinear vertices (no area)', () => {
    expect(() => areaEnPlano([utm('0', '0'), utm('5', '0'), utm('10', '0')])).toThrow(/overlap/);
  });

  it('rejects a bow tie (two sides cross)', () => {
    const bowTie = [utm('0', '0'), utm('10', '10'), utm('10', '0'), utm('0', '10')];
    expect(() => areaEnPlano(bowTie)).toThrow(/cross/);
  });

  it('rejects a vertex that touches another side', () => {
    // Vertex (5, 0) of the second triangle-like loop lies on side (0,0)-(10,0).
    const touching = [utm('0', '0'), utm('10', '0'), utm('10', '10'), utm('5', '0'), utm('0', '10')];
    expect(() => areaEnPlano(touching)).toThrow(/cross/);
  });

  it.each([
    ['horizontal', [utm('0', '0'), utm('10', '0'), utm('5', '0'), utm('5', '5')]],
    ['vertical', [utm('0', '0'), utm('0', '10'), utm('0', '5'), utm('5', '5')]],
    ['diagonal', [utm('0', '0'), utm('10', '10'), utm('4', '4'), utm('8', '0')]],
    ['beyond the previous vertex', [utm('0', '0'), utm('2', '0'), utm('-5', '0'), utm('-5', '5')]],
  ])('rejects a side that doubles back over the previous one (%s spike)', (_label, spike) => {
    expect(() => areaEnPlano(spike)).toThrow(/overlap/);
  });

  it('accepts a side that continues straight on (collinear, no overlap)', () => {
    // (0,0)-(5,0)-(10,0) is one straight side split in two: still a 10 × 10 square.
    const sq = [utm('0', '0'), utm('5', '0'), utm('10', '0'), utm('10', '10'), utm('0', '10')];
    expect(toText(areaEnPlano(sq))).toBe('100');
  });

  it('accepts a vertex on the extension of another side (18 m²)', () => {
    // Vertex (6,0) lies on the line of side (0,0)-(4,0) but outside it. Triangle (0,0),(6,0),(2,5)
    // = 6 × 5 / 2 = 15, plus triangle (4,0),(5,-3),(6,0) = 2 × 3 / 2 = 3: 18.
    const p = [utm('0', '0'), utm('4', '0'), utm('5', '-3'), utm('6', '0'), utm('2', '5')];
    expect(toText(areaEnPlano(p))).toBe('18');
  });

  it('rejects a crossing between the last side and a middle one', () => {
    // Side 4, (20,5)-(0,0), crosses side 1, (10,0)-(10,10), at (10, 2.5). No other pair meets.
    const p = [utm('0', '0'), utm('10', '0'), utm('10', '10'), utm('20', '10'), utm('20', '5')];
    expect(() => areaEnPlano(p)).toThrow(/cross/);
  });

  it('accepts two sides on the same line that do not overlap (horizontal)', () => {
    // A notch in the bottom side: sides (0,0)-(3,0) and (7,0)-(10,0) share the line y = 0 only.
    // Area: 10 × 5 − 4 × 2 = 42.
    const notch = [
      utm('0', '0'), utm('3', '0'), utm('3', '2'), utm('7', '2'),
      utm('7', '0'), utm('10', '0'), utm('10', '5'), utm('0', '5'),
    ];
    expect(toText(areaEnPlano(notch))).toBe('42');
  });

  it('accepts two sides on the same line that do not overlap (vertical)', () => {
    // The same notch turned on its side: sides on x = 0 from 0 to 3 and from 7 to 10. Area 42.
    const notch = [
      utm('0', '0'), utm('5', '0'), utm('5', '10'), utm('0', '10'),
      utm('0', '7'), utm('2', '7'), utm('2', '3'), utm('0', '3'),
    ];
    expect(toText(areaEnPlano(notch))).toBe('42');
  });

  it('rejects two vertical sides on the same line that overlap', () => {
    // Sides (0,0)-(0,10) and (0,8)-(0,2) overlap on x = 0.
    const overlap = [utm('0', '0'), utm('0', '10'), utm('5', '10'), utm('0', '8'), utm('0', '2'), utm('5', '0')];
    expect(() => areaEnPlano(overlap)).toThrow(/cross/);
  });

  it('rejects sides that overlap without crossing (non-adjacent, collinear)', () => {
    // Sides (0,0)-(10,0) and (8,0)-(2,0) lie on the same line and overlap.
    const overlap = [utm('0', '0'), utm('10', '0'), utm('10', '5'), utm('8', '0'), utm('2', '0'), utm('0', '5')];
    expect(() => areaEnPlano(overlap)).toThrow(/cross/);
  });
});

describe('superficieDibujada', () => {
  // Synthetic lot of about 21 × 22 m. PROJ coordinates rounded to the millimetre:
  //   (-99.65,   19.29  ) -> 431705.805, 2133043.793
  //   (-99.6498, 19.29  ) -> 431726.819, 2133043.715
  //   (-99.6498, 19.2902) -> 431726.902, 2133065.846
  //   (-99.65,   19.2902) -> 431705.887, 2133065.925
  // Surveyor formula on those four points, by hand with Python's decimal module (not the engine):
  //   |Σ (x_i·y_{i+1} − x_{i+1}·y_i)| / 2 = 465.088883 m² -> 465.09 m² (two decimals, section 5).
  // PROJ's own area of the unrounded polygon is 465.0818 m²: the millimetre rounding of the
  // vertices moves it by less than 0.01 m².
  const lote = [
    { lon: -99.65, lat: 19.29 },
    { lon: -99.6498, lat: 19.29 },
    { lon: -99.6498, lat: 19.2902 },
    { lon: -99.65, lat: 19.2902 },
  ];

  it('measures the synthetic lot as 465.09 m²', () => {
    expect(toFixed(superficieDibujada(lote), 2)).toBe('465.09');
  });

  it('rounds to two decimals', () => {
    expect(toText(superficieDibujada(lote))).toBe('465.09');
  });

  it('accepts a closed ring (first vertex repeated at the end) with the same result', () => {
    expect(toText(superficieDibujada([...lote, lote[0]!]))).toBe('465.09');
  });

  it('gives the same surface in either direction', () => {
    expect(toText(superficieDibujada([...lote].reverse()))).toBe('465.09');
  });

  it('keeps a last vertex that only shares the latitude of the first (not a closing vertex)', () => {
    // Order 0, 3, 2, 1: vertex 1 has the latitude of vertex 0 but another longitude.
    expect(toText(superficieDibujada([lote[0]!, lote[3]!, lote[2]!, lote[1]!]))).toBe('465.09');
  });

  it('keeps a last vertex that only shares the longitude of the first (not a closing vertex)', () => {
    // Order 0, 1, 2, 3: vertex 3 has the longitude of vertex 0 but another latitude.
    expect(toText(superficieDibujada([lote[1]!, lote[2]!, lote[3]!, lote[0]!]))).toBe('465.09');
  });

  it('rejects an empty drawing', () => {
    expect(() => superficieDibujada([])).toThrow(/at least 3/);
  });

  it('accepts a drawing of exactly 50000.00 m², the cap itself', () => {
    // PROJ, millimetres: (431705.805, 2133043.793) (431915.948, 2133043.007)
    // (431916.837, 2133280.919) (431706.697, 2133281.744) -> 49999.999605 -> 50000.00 m².
    const enElTope = [
      { lon: -99.65, lat: 19.29 },
      { lon: -99.648, lat: 19.29 },
      { lon: -99.648, lat: 19.29215 },
      { lon: -99.649999998, lat: 19.292150343 },
    ];
    expect(toText(superficieDibujada(enElTope))).toBe('50000');
  });

  it('accepts a drawing under the 5 ha cap (46508.02 m²)', () => {
    // PROJ, millimetres: (431705.805, 2133043.793) (431915.948, 2133043.007)
    // (431916.775, 2133264.321) (431706.634, 2133265.107) -> 46508.017396 -> 46508.02 m².
    const debajo = [
      { lon: -99.65, lat: 19.29 },
      { lon: -99.648, lat: 19.29 },
      { lon: -99.648, lat: 19.292 },
      { lon: -99.65, lat: 19.292 },
    ];
    expect(toText(superficieDibujada(debajo))).toBe('46508.02');
  });

  it('rejects a drawing over the 5 ha cap (104642.38 m²)', () => {
    // PROJ, millimetres: (431705.805, 2133043.793) (432021.019, 2133042.615)
    // (432022.258, 2133374.585) (431707.049, 2133375.764) -> 104642.3823685 m².
    const grande = [
      { lon: -99.65, lat: 19.29 },
      { lon: -99.647, lat: 19.29 },
      { lon: -99.647, lat: 19.293 },
      { lon: -99.65, lat: 19.293 },
    ];
    expect(() => superficieDibujada(grande)).toThrow(/50000/);
  });

  it('fixes the cap at 50000 m² (5 ha), a product decision of the pilot', () => {
    expect(toText(SUPERFICIE_DIBUJADA_MAXIMA_M2)).toBe('50000');
  });

  it('rejects a drawing with a vertex outside zone 14', () => {
    expect(() => superficieDibujada([...lote.slice(0, 3), { lon: -95, lat: 19.2902 }])).toThrow(RangeError);
  });

  it('rejects a crossing drawing', () => {
    const [a, b, c, d] = lote as [typeof lote[0], typeof lote[0], typeof lote[0], typeof lote[0]];
    expect(() => superficieDibujada([a, c, b, d])).toThrow(/cross/);
  });

  it('rejects fewer than three vertices, even after dropping the closing one', () => {
    expect(() => superficieDibujada([lote[0]!, lote[1]!, lote[0]!])).toThrow(/at least 3/);
  });
});

describe('estimacionSinFactores', () => {
  it('multiplies the drawn surface by the unit value: 465.09 × 1250.50 = 581595.05', () => {
    // 465.09 × 1250.50 = 465.09 × 1250 + 465.09 × 0.5 = 581362.50 + 232.545 = 581595.045
    // -> 581595.05 (two decimals, half away from zero, section 5).
    const e = estimacionSinFactores('465.09', '1250.50');
    expect(toFixed(e.estimacion, 2)).toBe('581595.05');
    expect(toText(e.superficieDibujadaM2)).toBe('465.09');
    expect(toText(e.valorUnitarioSuelo)).toBe('1250.5');
  });

  it('rounds half away from zero: 100.01 × 0.75 = 75.0075 -> 75.01', () => {
    expect(toFixed(estimacionSinFactores('100.01', '0.75').estimacion, 2)).toBe('75.01');
  });

  it('keeps two decimals and no more: 10 × 3.333 = 33.33', () => {
    expect(toText(estimacionSinFactores('10', '3.333').estimacion)).toBe('33.33');
  });

  it.each([
    ['zero surface', '0', '100'],
    ['negative surface', '-1', '100'],
    ['zero unit value (a row published as 0.0)', '100', '0'],
    ['negative unit value', '100', '-5'],
  ])('rejects a %s', (_label, sup, vus) => {
    expect(() => estimacionSinFactores(sup, vus)).toThrow(RangeError);
  });

  it('names the invalid argument', () => {
    expect(() => estimacionSinFactores('0', '100')).toThrow(/superficie/);
    expect(() => estimacionSinFactores('100', '0')).toThrow(/valorUnitarioSuelo/);
  });
});

describe('segmentosSeTocan (exact test of two closed segments)', () => {
  // Internal primitive of areaEnPlano, tested alone: inside a polygon, another pair of sides always
  // reports a collinear overlap first, so the collinear cases are only reachable here.
  const p = (x: number, y: number) => ({ x: BigInt(x), y: BigInt(y) });

  it.each([
    ['proper crossing', p(0, 0), p(10, 10), p(0, 10), p(10, 0), true],
    ['parallel, not collinear', p(0, 0), p(10, 0), p(0, 1), p(10, 1), false],
    ['T: an endpoint on the other segment', p(0, 0), p(10, 0), p(5, 0), p(5, 5), true],
    ['shared endpoint, not collinear', p(0, 0), p(10, 0), p(10, 0), p(10, 5), true],
    ['endpoint on the extension of the other, away from it', p(0, 0), p(4, 0), p(6, 0), p(2, 5), false],
    ['other endpoint on the extension, away from it', p(0, 0), p(4, 0), p(2, 5), p(6, 0), false],
    ['collinear, overlapping', p(0, 0), p(10, 0), p(8, 0), p(2, 0), true],
    ['collinear, disjoint', p(0, 0), p(3, 0), p(7, 0), p(10, 0), false],
    ['collinear, touching at one end', p(0, 0), p(5, 0), p(5, 0), p(9, 0), true],
    ['collinear, touching, both reversed', p(5, 0), p(0, 0), p(9, 0), p(5, 0), true],
    ['collinear, one inside the other', p(0, 0), p(10, 0), p(3, 0), p(4, 0), true],
    ['collinear vertical, overlapping', p(0, 0), p(0, 10), p(0, 8), p(0, 12), true],
    ['collinear vertical, disjoint', p(0, 0), p(0, 3), p(0, 7), p(0, 10), false],
    ['collinear vertical, touching at one end', p(0, 3), p(0, 0), p(0, 3), p(0, 7), true],
  ])('%s', (_label, a, b, c, d, expected) => {
    expect(segmentosSeTocan(a, b, c, d)).toBe(expected);
    expect(segmentosSeTocan(c, d, a, b)).toBe(expected);
  });
});

describe('estimacionPorManzanas (one drawing per block, up to 3)', () => {
  // docs/reglas-valuacion.md section 3.6: each drawing lies in one block and is estimated with the
  // VUS of its block's area; the property is the sum of the rounded parts; the cap tops the sum.

  it('allows at most 3 drawings', () => {
    expect(DIGITALIZACIONES_MAXIMAS).toBe(3);
  });

  it('with one drawing, equals the estimate of that drawing', () => {
    // 465.09 × 1250.50 = 581595.045 -> 581595.05
    const e = estimacionPorManzanas([{ superficieDibujadaM2: '465.09', valorUnitarioSuelo: '1250.50' }]);
    expect(toText(e.estimacion)).toBe('581595.05');
    expect(toText(e.superficieTotalM2)).toBe('465.09');
    expect(e.partes).toHaveLength(1);
  });

  it('adds two blocks with different unit values', () => {
    // 465.09 × 1250.50 = 581595.05; 200 × 980 = 196000.00; sum 777595.05. Surface 665.09.
    const e = estimacionPorManzanas([
      { superficieDibujadaM2: '465.09', valorUnitarioSuelo: '1250.50' },
      { superficieDibujadaM2: '200', valorUnitarioSuelo: '980' },
    ]);
    expect(toFixed(e.estimacion, 2)).toBe('777595.05');
    expect(toText(e.superficieTotalM2)).toBe('665.09');
    expect(e.partes.map((p) => toFixed(p.estimacion, 2))).toEqual(['581595.05', '196000.00']);
  });

  it('adds three blocks', () => {
    // 581595.05 + 196000.00 + 75.01 (100.01 × 0.75 = 75.0075) = 777670.06. Surface 765.10.
    const e = estimacionPorManzanas([
      { superficieDibujadaM2: '465.09', valorUnitarioSuelo: '1250.50' },
      { superficieDibujadaM2: '200', valorUnitarioSuelo: '980' },
      { superficieDibujadaM2: '100.01', valorUnitarioSuelo: '0.75' },
    ]);
    expect(toFixed(e.estimacion, 2)).toBe('777670.06');
    expect(toFixed(e.superficieTotalM2, 2)).toBe('765.10');
  });

  it('rounds each part before adding, and not the sum (criterio)', () => {
    // Each part: 1 × 0.005 = 0.005 -> 0.01. Sum of rounded parts 0.03; rounding the exact sum
    // (0.015) would give 0.02.
    const parte = { superficieDibujadaM2: '1', valorUnitarioSuelo: '0.005' };
    expect(toFixed(estimacionPorManzanas([parte, parte, parte]).estimacion, 2)).toBe('0.03');
  });

  it('accepts a sum of surfaces of exactly 50000 m²', () => {
    const e = estimacionPorManzanas([
      { superficieDibujadaM2: '25000', valorUnitarioSuelo: '1' },
      { superficieDibujadaM2: '25000', valorUnitarioSuelo: '1' },
    ]);
    expect(toText(e.superficieTotalM2)).toBe('50000');
  });

  it('rejects a sum of surfaces over 50000 m², even if each drawing is under it', () => {
    // 30000 + 20000.01 = 50000.01
    expect(() =>
      estimacionPorManzanas([
        { superficieDibujadaM2: '30000', valorUnitarioSuelo: '1' },
        { superficieDibujadaM2: '20000.01', valorUnitarioSuelo: '1' },
      ]),
    ).toThrow(/50000/);
  });

  it('rejects no drawings', () => {
    expect(() => estimacionPorManzanas([])).toThrow(/1 to 3/);
  });

  it('rejects a fourth drawing', () => {
    const parte = { superficieDibujadaM2: '10', valorUnitarioSuelo: '1' };
    expect(() => estimacionPorManzanas([parte, parte, parte, parte])).toThrow(/1 to 3/);
  });

  it('rejects a part with an invalid unit value', () => {
    expect(() =>
      estimacionPorManzanas([
        { superficieDibujadaM2: '10', valorUnitarioSuelo: '1' },
        { superficieDibujadaM2: '10', valorUnitarioSuelo: '0' },
      ]),
    ).toThrow(/valorUnitarioSuelo/);
  });
});
