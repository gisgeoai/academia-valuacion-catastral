/**
 * Writes or checks the expected results of the synthetic exercises of 2027:
 * `data/synthetic/2027/expected_results.json` (parcels) and `expected_condominium_results.json`.
 *
 *   npm run casos            # write the expected results of every synthetic parcel and condominium
 *   npm run casos -- --check # fail if a committed file is not what the engine computes today
 *
 * Run from packages/motor-valuacion. The tests `test/casos-sinteticos.test.ts` and
 * `test/casos-condominios.test.ts` make the same check in CI, so a change to the engine that moves a
 * figure cannot merge without regenerating the files.
 */

import { readFileSync, writeFileSync } from 'node:fs';

import { leerCondominios, resultadosCondominios, rutaResultadosCondominios } from './casos-condominios.ts';
import {
  EDICION_2027,
  leerCasos,
  renderizar,
  resultadosEsperados,
  rutaResultados,
  tablasPublicadas,
  versionDelMotor,
} from './casos-sinteticos.ts';

const tablas = tablasPublicadas(EDICION_2027);
const version = versionDelMotor();
const archivos: readonly { readonly ruta: string; readonly texto: string }[] = [
  {
    ruta: rutaResultados(EDICION_2027.ejercicio),
    texto: renderizar(resultadosEsperados(leerCasos(EDICION_2027.ejercicio), tablas, EDICION_2027, version)),
  },
  {
    ruta: rutaResultadosCondominios(EDICION_2027.ejercicio),
    texto: renderizar(resultadosCondominios(leerCondominios(EDICION_2027.ejercicio), tablas, EDICION_2027, version)),
  },
];

for (const { ruta, texto } of archivos) {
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
}
