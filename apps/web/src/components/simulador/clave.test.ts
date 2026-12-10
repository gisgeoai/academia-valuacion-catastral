import assert from 'node:assert/strict';
import { test } from 'node:test';

import { partesDeLaClave } from '../../content/simulador/clave.ts';
import { SIMULADOR } from '../../lib/casos.ts';

test('the parts of every key add up to its 16 characters (CFEM art. 179, fr. I)', () => {
  for (const c of SIMULADOR.cases) {
    const partes = partesDeLaClave(c.location);
    assert.equal(partes.reduce((suma, p) => suma + p.caracteres, 0), 16);
    for (const p of partes) if (p.digitos !== null) assert.equal(p.digitos.length, p.caracteres, `${c.synthetic_key} ${p.id}`);
  }
});

test('the parcel, the building and the apartment are never filled in', () => {
  for (const c of SIMULADOR.cases) {
    const vacias = partesDeLaClave(c.location).filter((p) => p.digitos === null);
    assert.deepEqual(vacias.map((p) => p.id), ['predio', 'edificio', 'departamento']);
    for (const p of vacias) assert.doesNotMatch(p.texto, /\d/);
  }
});
