// Presentation helpers of step 3. Run with: node --test (Node strips the types).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { FACTORES_SUELO } from '../../../../../packages/motor-valuacion/src/ejercicio-suelo.ts';
import { resumenDeDados, resumenDeRevision } from '../../content/simulador/suelo.ts';
import { SIMULADOR } from '../../lib/casos.ts';
import { conteoDeRevision, datosDeLaFormula, formulaDelFactor, marcaDeCampo, notasVistaPrevia, textoCambio } from './vista-suelo.ts';

const vista = (clave: string) => {
  const land = SIMULADOR.cases.find((c) => c.synthetic_key === clave)?.land;
  if (land == null) throw new Error(`no step 3 in ${clave}`);
  return land.expected.vistaPrevia;
};

test('a percent change gets the typographic minus and a thin no-break space before «%»', () => {
  assert.equal(textoCambio('-41'), '−41 %');
  assert.equal(textoCambio('+10'), '+10 %');
  assert.equal(textoCambio('0'), '0 %');
  assert.equal(textoCambio(null), null);
  assert.throws(() => textoCambio('10.5'), /not a percent change/);
});

test('the notes of the preview follow the rows the engine wrote', () => {
  // Interior: no row has a base to compare with.
  assert.deepEqual(notasVistaPrevia(vista('SYN-2027-P010')), { sinCifras: true, interiorDistinto: false, igualPorPiso: false });
  // Integrator: the interior row drops 41 %, not 50 %, because its other factors are excluded.
  assert.deepEqual(notasVistaPrevia(vista('SYN-2027-P033')), { sinCifras: false, interiorDistinto: true, igualPorPiso: false });
  // Floor: every position with frontage ends at 0.50000.
  assert.equal(notasVistaPrevia(vista('SYN-2027-P015')).igualPorPiso, true);
  // A plain intermedio: interior is exactly half.
  assert.deepEqual(notasVistaPrevia(vista('SYN-2027-P001')), { sinCifras: false, interiorDistinto: false, igualPorPiso: false });
});

test('the mark of a field comes from the last check, and none while its answer was not checked', () => {
  const evaluacion = {
    avisos: [{ campo: 'valorTerreno', codigo: 'no-es-numero' }],
    errores: [{ campo: 'fondo', codigo: 'factor-sin-redondeo', citas: [], contra: 'valores-correctos' }],
    conTusValores: ['valorUnitario'],
  } as const;
  const comprobados = ['fondo', 'factorAplicable', 'valorUnitario'] as const;
  assert.equal(marcaDeCampo(null, comprobados, 'fondo'), undefined);
  assert.equal(marcaDeCampo(evaluacion, comprobados, 'fondo'), 'incorrecta');
  assert.equal(marcaDeCampo(evaluacion, comprobados, 'factorAplicable'), 'correcta');
  assert.equal(marcaDeCampo(evaluacion, comprobados, 'valorUnitario'), 'con-tus-valores');
  assert.equal(marcaDeCampo(evaluacion, comprobados, 'valorTerreno'), 'aviso');
  assert.equal(marcaDeCampo(evaluacion, comprobados, 'frente'), undefined);
});

test('the data of a formula carry their unit and keep the engine digits', () => {
  // formato.ts joins figure and unit with a no-break space.
  const sinCorte = (t: string) => t.replace(' ', '\u00a0');
  assert.deepEqual(datosDeLaFormula({ FoB: '26.00', Fo: '77.48' }), [
    { letra: 'FoB', texto: sinCorte('26.00 m') },
    { letra: 'Fo', texto: sinCorte('77.48 m') },
  ]);
  assert.deepEqual(datosDeLaFormula({ AB: '1200.00', SP: '271.60' }), [
    { letra: 'AB', texto: sinCorte('1,200.00 m²') },
    { letra: 'SP', texto: sinCorte('271.60 m²') },
  ]);
  assert.throws(() => datosDeLaFormula({ X: '1.00' }), /no unit/);
});

test('every factor has its formula in letters in the guide of step 3, with its own citation', () => {
  for (const [i, factor] of FACTORES_SUELO.entries()) {
    assert.equal(formulaDelFactor(factor).cita.referencia, `IV.4.1.1 núm. ${i + 1}`);
  }
});

test('the live summary counts the fields to fix and the empty ones, each field once', () => {
  assert.deepEqual(conteoDeRevision(null), { porRevisar: 0, porLlenar: 0 });
  assert.deepEqual(
    conteoDeRevision({
      avisos: [
        { campo: 'fondo', codigo: 'no-es-numero' },
        { campo: 'valorTerreno', codigo: 'vacio' },
        { campo: 'posicion', codigo: 'vacio' },
      ],
      errores: [
        { campo: 'area', codigo: 'factor-sin-redondeo', citas: [], contra: 'valores-correctos' },
        { campo: 'factorAplicable', codigo: 'producto-incorrecto', citas: [], contra: 'ambos' },
      ],
      conTusValores: ['valorUnitario'],
    }),
    { porRevisar: 3, porLlenar: 2 },
  );
});

test('the wording of the summary and of the given factors agrees in number', () => {
  assert.equal(resumenDeRevision(0, 0), '');
  assert.equal(resumenDeRevision(1, 0), '1 campo por revisar.');
  assert.equal(resumenDeRevision(2, 1), '2 campos por revisar y 1 por llenar.');
  assert.equal(resumenDeRevision(0, 3), '3 campos por llenar.');
  assert.equal(resumenDeDados(['FR']), 'FR vale 1.00000 por regla · ver por qué');
  assert.equal(resumenDeDados(['FFe', 'FFo', 'FA', 'FR']), 'FFe, FFo, FA y FR valen 1.00000 por regla · ver por qué');
});
