/**
 * Writes or checks `data/synthetic/2027/expected_results.json`.
 *
 *   npm run casos            # write the expected results of every synthetic parcel
 *   npm run casos -- --check # fail if the committed file is not what the engine computes today
 *
 * Run from packages/motor-valuacion. The test `test/casos-sinteticos.test.ts` makes the same check
 * in CI, so a change to the engine that moves a figure cannot merge without regenerating the file.
 */

import { readFileSync, writeFileSync } from 'node:fs';

import {
  EDICION_2027,
  leerCasos,
  renderizar,
  resultadosEsperados,
  rutaResultados,
  tablasPublicadas,
  versionDelMotor,
} from './casos-sinteticos.ts';

const texto = renderizar(
  resultadosEsperados(leerCasos(EDICION_2027.ejercicio), tablasPublicadas(EDICION_2027), EDICION_2027, versionDelMotor()),
);
const ruta = rutaResultados(EDICION_2027.ejercicio);

if (process.argv.includes('--check')) {
  let actual = '';
  try {
    actual = readFileSync(ruta, 'utf8');
  } catch {
    actual = '';
  }
  if (actual !== texto) {
    console.error(`${ruta} is out of date: run npm run casos`);
    process.exitCode = 1;
  } else {
    console.log(`${ruta} is up to date`);
  }
} else {
  writeFileSync(ruta, texto);
  console.log(`wrote ${ruta}`);
}
