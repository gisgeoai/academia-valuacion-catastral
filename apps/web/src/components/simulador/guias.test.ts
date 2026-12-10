import assert from 'node:assert/strict';
import { test } from 'node:test';

import { coeficienteDemeritoAnual, factorConservacion, factorEdad, factorNiveles } from '../../../../../packages/motor-valuacion/src/construccion.ts';
import { toFixed, toText, type Decimal } from '../../../../../packages/motor-valuacion/src/decimal.ts';
import {
  factorArea,
  factorFondo,
  factorFrente,
  factorIrregularidad,
  factorPosicion,
  factorRestriccion,
  factorTopografia,
} from '../../../../../packages/motor-valuacion/src/terreno.ts';
import { GUIAS, RUTA_DEL_CALCULO, SIMBOLOS, simbolosDe, type Formula, type NumeroDePaso } from '../../content/simulador/guias.ts';

const PASOS: readonly NumeroDePaso[] = [1, 2, 3, 4, 5];
const formulasDe = (paso: NumeroDePaso): readonly Formula[] => GUIAS[paso].etapas.flatMap((e) => e.formulas);
const formula = (paso: NumeroDePaso, inicio: string): Formula => {
  const f = formulasDe(paso).find((x) => x.expresion.startsWith(inicio));
  assert.ok(f, inicio);
  return f;
};

/** Works out the expression the student reads, at five decimals. Only to compare it with the engine. */
function resolver(expresion: string, datos: Readonly<Record<string, number>>): string {
  const cuenta = expresion
    .slice(expresion.indexOf('=') + 1)
    .replace(/\p{L}+/gu, (s) => {
      assert.ok(s in datos, `no value for ${s}`);
      return String(datos[s]);
    })
    .replaceAll('÷', '/')
    .replaceAll('×', '*')
    .replaceAll('−', '-');
  assert.match(cuenta, /^[\d.+\-*/() ]+$/);
  return (new Function(`return ${cuenta}`)() as number).toFixed(5);
}

test('the factor formulas shown give what the engine gives', () => {
  const casos: readonly [NumeroDePaso, string, Readonly<Record<string, number>>, Decimal][] = [
    [3, 'FFe =', { Fe: 2.9 }, factorFrente('2.90')],
    [3, 'FFo =', { FoB: 35, Fo: 45.73 }, factorFondo({ fondoM: '45.73', fondoBaseM: '35.00', posicion: 'intermedio' })],
    [3, 'FI =', { AI: 403.5, SP: 465 }, factorIrregularidad({ superficieM2: '465.00', forma: 'irregular', areaInscritaM2: '403.50' })],
    [3, 'FA =', { AB: 1000, SP: 4826.74 }, factorArea({ superficieM2: '4826.74', areaBaseM2: '1000.00' })],
    [3, 'FT =', { H: 4.5, Fo: 23.42 }, factorTopografia({ fondoM: '23.42', alturaM: '4.50' })],
    [3, 'FR =', { AA: 306, SP: 465 }, factorRestriccion({ superficieM2: '465.00', areaAprovechableM2: '306.00' })],
    [4, 'FEC =', { ACI: 12, CDA: Number(toText(coeficienteDemeritoAnual(40))) }, factorEdad({ anios: 12, vidaUtilAnios: 40 })],
    [4, 'FN =', { NN: 9 }, factorNiveles(9)],
  ];
  for (const [paso, inicio, datos, motor] of casos) assert.equal(resolver(formula(paso, inicio).expresion, datos), toFixed(motor, 5), inicio);
});

test('the position and conservation factors shown are those of the engine', () => {
  const posicion = formula(3, 'FP =').enPalabras.toLowerCase();
  for (const [nombre, p] of [['interior', 'interior'], ['intermedio', 'intermedio'], ['esquinero', 'esquinero'], ['frentes no contiguos', 'frentes-no-contiguos'], ['cabecero', 'cabecero'], ['manzanero', 'manzanero']] as const) {
    assert.ok(posicion.includes(`${nombre} ${toFixed(factorPosicion(p), 2)}`), nombre);
  }
  const conservacion = formula(4, 'FGC =').enPalabras.toLowerCase();
  for (const grado of ['bueno', 'normal', 'regular', 'malo', 'ruinoso'] as const) {
    assert.ok(conservacion.includes(`${grado} ${toFixed(factorConservacion(grado), 5)}`), grado);
  }
});

test('every abbreviation of a formula is explained', () => {
  for (const paso of PASOS) {
    for (const f of formulasDe(paso)) {
      for (const sigla of f.expresion.match(/\b[A-Z]\p{L}*/gu) ?? []) assert.ok(sigla in SIMBOLOS, `${paso} ${sigla}`);
    }
  }
  assert.deepEqual(simbolosDe('FFo = 0.60 + ((FoB ÷ Fo) × 0.40)'), ['FoB', 'Fo']);
});

test('the route of the calculation goes from step 1 to step 5, and only uses earlier steps', () => {
  assert.deepEqual(
    RUTA_DEL_CALCULO.map((t) => t.paso),
    [...PASOS],
  );
  for (const t of RUTA_DEL_CALCULO) for (const antes of t.usa ?? []) assert.ok(antes < t.paso, `${t.paso} uses ${antes}`);
});
