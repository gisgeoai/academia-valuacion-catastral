import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONTEO_POR_POSICION, POSICIONES_CON_CASOS, SIMULADOR, vecinosConFiltro, vecinosDelCaso } from './casos.ts';

const claves = SIMULADOR.cases.map((c) => c.synthetic_key);

test('the first case has no previous one and the last has no next one', () => {
  assert.deepEqual(vecinosDelCaso(claves[0]!), { anterior: null, siguiente: claves[1] });
  assert.deepEqual(vecinosDelCaso(claves.at(-1)!), { anterior: claves.at(-2), siguiente: null });
});

test('a middle case points to its neighbours in the order of the list', () => {
  assert.deepEqual(vecinosDelCaso(claves[9]!), { anterior: claves[8], siguiente: claves[10] });
});

test('an unknown key is an error, not a silent link', () => {
  assert.throws(() => vecinosDelCaso('SYN-0000-X'), /SYN-0000-X/);
});

test('the positions with cases follow the order of the Manual', () => {
  assert.deepEqual(POSICIONES_CON_CASOS, ['intermedio', 'esquinero', 'cabecero', 'manzanero', 'frentes-no-contiguos', 'interior']);
});

test('with the filter, a middle case walks only the cases of its position, in the order of the list', () => {
  assert.deepEqual(vecinosConFiltro('SYN-2027-P030'), {
    posicion: 'esquinero',
    numero: 2,
    total: 3,
    anterior: { clave: 'SYN-2027-P006', posicion: 'esquinero' },
    siguiente: { clave: 'SYN-2027-P033', posicion: 'esquinero' },
  });
});

test('past the last case of a position, next goes to the first case of the next position', () => {
  assert.deepEqual(vecinosConFiltro('SYN-2027-P033').siguiente, { clave: 'SYN-2027-P007', posicion: 'cabecero' });
});

test('before the first case of a position, previous goes to the last case of the previous position', () => {
  assert.deepEqual(vecinosConFiltro('SYN-2027-P006').anterior, { clave: 'SYN-2027-P032', posicion: 'intermedio' });
});

test('a position with a single case crosses both ways', () => {
  assert.deepEqual(vecinosConFiltro('SYN-2027-P008'), {
    posicion: 'manzanero',
    numero: 1,
    total: 1,
    anterior: { clave: 'SYN-2027-P007', posicion: 'cabecero' },
    siguiente: { clave: 'SYN-2027-P009', posicion: 'frentes-no-contiguos' },
  });
});

test('the absolute ends have no previous or no next', () => {
  assert.equal(vecinosConFiltro('SYN-2027-P001').anterior, null);
  assert.equal(vecinosConFiltro('SYN-2027-P010').siguiente, null);
  assert.deepEqual(vecinosConFiltro('SYN-2027-P010').anterior, { clave: 'SYN-2027-P009', posicion: 'frentes-no-contiguos' });
});

test('walking next from the first case visits every case once, position by position', () => {
  const visto: string[] = [];
  let clave: string | undefined = 'SYN-2027-P001';
  while (clave !== undefined) {
    visto.push(clave);
    clave = vecinosConFiltro(clave).siguiente?.clave;
  }
  assert.equal(visto.length, SIMULADOR.cases.length);
  assert.deepEqual(visto.slice(25, 30), ['SYN-2027-P032', 'SYN-2027-P006', 'SYN-2027-P030', 'SYN-2027-P033', 'SYN-2027-P007']);
});

test('each position of the filter carries how many cases it has, and they add up to the list', () => {
  assert.deepEqual(CONTEO_POR_POSICION.map((x) => [x.posicion, x.casos]), [
    ['intermedio', 26],
    ['esquinero', 3],
    ['cabecero', 1],
    ['manzanero', 1],
    ['frentes-no-contiguos', 1],
    ['interior', 1],
  ]);
  assert.equal(CONTEO_POR_POSICION.reduce((n, x) => n + x.casos, 0), SIMULADOR.cases.length);
});
