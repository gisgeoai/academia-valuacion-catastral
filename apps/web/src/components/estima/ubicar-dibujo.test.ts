import assert from 'node:assert/strict';
import { test } from 'node:test';

import { callesJuntoAlDibujo, decodificarGeo, dentro, distanciaM, manzanaDelDibujo, type GeoMunicipio } from './ubicar-dibujo.ts';

// Two synthetic blocks side by side, about 100 m each, with a street between them and one in front.
const geo: GeoMunicipio = {
  manzanas: [
    { z: '01', m: '001', r: [[[-99.6, 19.26], [-99.599, 19.26], [-99.599, 19.261], [-99.6, 19.261], [-99.6, 19.26]]] },
    { z: '01', m: '002', r: [[[-99.5988, 19.26], [-99.5978, 19.26], [-99.5978, 19.261], [-99.5988, 19.261], [-99.5988, 19.26]]] },
  ],
  calles: [
    // A street along the south side of block 001, 10 m below it, with the decree's name.
    { c: 'AVENIDA HIDALGO', l: [[[-99.601, 19.25991], [-99.597, 19.25991]]] },
    // A street far to the north.
    { c: 'CALLE MORELOS', l: [[[-99.601, 19.27], [-99.597, 19.27]]] },
  ],
};

const lote = [
  { lon: -99.5998, lat: 19.2601 },
  { lon: -99.5996, lat: 19.2601 },
  { lon: -99.5996, lat: 19.2603 },
  { lon: -99.5998, lat: 19.2603 },
];

test('even-odd: inside the ring, outside it, and inside a hole', () => {
  const conHueco = [
    [[0, 0], [10, 0], [10, 10], [0, 10]],
    [[4, 4], [6, 4], [6, 6], [4, 6]],
  ] as const;
  assert.equal(dentro({ lon: 1, lat: 1 }, conHueco), true);
  assert.equal(dentro({ lon: 5, lat: 5 }, conHueco), false);
  assert.equal(dentro({ lon: 11, lat: 1 }, conHueco), false);
});

test('a lot inside block 001 is located there, without spanning another', () => {
  assert.deepEqual(manzanaDelDibujo(geo, lote), { zona: '01', manzana: '001', tocaVarias: false });
});

test('a drawing over the street between two blocks is flagged as spanning both', () => {
  const cruzado = [
    { lon: -99.5992, lat: 19.2603 },
    { lon: -99.5986, lat: 19.2603 },
    { lon: -99.5986, lat: 19.2605 },
    { lon: -99.5992, lat: 19.2605 },
  ];
  assert.equal(manzanaDelDibujo(geo, cruzado)?.tocaVarias, true);
});

test('a drawing in no block has no block', () => {
  assert.equal(manzanaDelDibujo(geo, [{ lon: -99.5, lat: 19.5 }, { lon: -99.4999, lat: 19.5 }, { lon: -99.4999, lat: 19.5001 }]), null);
  assert.equal(manzanaDelDibujo(geo, []), null);
});

test('distance from the lot to the street in front: about 21 m (0.00019° of latitude)', () => {
  const d = distanciaM(lote, geo.calles[0]!.l[0]!);
  assert.ok(d > 19 && d < 23, String(d));
});

test('a street that crosses the drawing, with its ends far away, is at distance 0', () => {
  const cruza = [[-99.61, 19.2602], [-99.59, 19.2602]] as const;
  assert.equal(distanciaM(lote, cruza), 0);
});

test('only the streets with a band of the block within 30 m are proposed, nearest first, by decree name', () => {
  assert.deepEqual(
    callesJuntoAlDibujo(geo, lote, ['Avenida Hidalgo', 'CALLE MORELOS']).map((c) => c.calle),
    ['Avenida Hidalgo'],
  );
  assert.deepEqual(callesJuntoAlDibujo(geo, lote, ['CALLE MORELOS']), []);
});

test('decodes the served file: first point, then steps of 0.00001°', () => {
  const g = decodificarGeo({ manzanas: [{ z: '01', m: '001', r: [[-9960000, 1926000, 1, 2, -1, -2]] }], calles: [{ c: 'X', l: [[-9960000, 1926000, 0, 5]] }] });
  assert.deepEqual(g.manzanas[0]!.r[0], [[-99.6, 19.26], [-99.59999, 19.26002], [-99.6, 19.26]]);
  assert.deepEqual(g.calles[0]!.l[0], [[-99.6, 19.26], [-99.6, 19.26005]]);
});
