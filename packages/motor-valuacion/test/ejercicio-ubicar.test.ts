/**
 * Step 1 of the parcel simulator, «ubicar»: where does the VUS of the parcel come from?
 *
 * The student picks one of the published records of the block (its area, or a band of one of its
 * streets) or says that the engine must refuse (ambiguous band, block off the table). The engine
 * already knows the answer for every synthetic parcel; this module only compares the pick with it and
 * says which rule the pick broke. It never computes a figure.
 */

import { describe, expect, it } from 'vitest';

import {
  evaluarUbicacion,
  opcionesDeUbicacion,
  type RespuestaUbicacion,
  type UbicacionEsperada,
} from '../src/ejercicio-ubicar.ts';
import { tablasEnMemoria } from '../src/adaptadores/tablas-en-memoria.ts';

const AREA: UbicacionEsperada = { tipo: 'area', codigo: '111' };
const BANDA: UbicacionEsperada = { tipo: 'banda', codigos: ['340', '341'] };
const AMBIGUA: UbicacionEsperada = { tipo: 'banda-ambigua', codigos: ['711', '721'] };
const FUERA: UbicacionEsperada = { tipo: 'manzana-fuera-de-tabla' };

const area = (codigo: string): RespuestaUbicacion => ({ tipo: 'area', codigo });
const banda = (codigo: string): RespuestaUbicacion => ({ tipo: 'banda', codigo });
const AMBIGUA_R: RespuestaUbicacion = { tipo: 'banda-ambigua' };
const FUERA_R: RespuestaUbicacion = { tipo: 'manzana-fuera-de-tabla' };

function error(respuesta: RespuestaUbicacion, esperada: UbicacionEsperada) {
  const evaluacion = evaluarUbicacion(respuesta, esperada);
  if (evaluacion.correcta) throw new Error('expected a wrong answer');
  return evaluacion.error;
}

describe('evaluarUbicacion: the right answers', () => {
  it('the area of the block, when no band reaches the main access', () => {
    expect(evaluarUbicacion(area('111'), AREA)).toEqual({ correcta: true });
  });

  it('any of the codes of a band repeated with the same value on the main access', () => {
    expect(evaluarUbicacion(banda('340'), BANDA)).toEqual({ correcta: true });
    expect(evaluarUbicacion(banda('341'), BANDA)).toEqual({ correcta: true });
  });

  it('refusing to pick when the main access has two bands with different values', () => {
    expect(evaluarUbicacion(AMBIGUA_R, AMBIGUA)).toEqual({ correcta: true });
  });

  it('refusing to value a block the table does not publish', () => {
    expect(evaluarUbicacion(FUERA_R, FUERA)).toEqual({ correcta: true });
  });
});

describe('evaluarUbicacion: what each wrong pick breaks', () => {
  it('the area when a band reaches the main access: the band rules the whole parcel', () => {
    const e = error(area('111'), BANDA);
    expect(e.codigo).toBe('area-con-banda-en-el-acceso');
    expect(e.citas).toEqual([
      { fuente: 'CFEM', referencia: 'art. 191, segundo párrafo' },
      { fuente: 'Manual', referencia: 'IV.4.1, paso SEGUNDO' },
    ]);
  });

  it('a band when none reaches the main access: the area applies', () => {
    const e = error(banda('340'), AREA);
    expect(e.codigo).toBe('banda-sin-acceso');
    expect(e.citas).toEqual([
      { fuente: 'CFEM', referencia: 'art. 191, segundo párrafo' },
      { fuente: 'Manual', referencia: 'IV.4.1, paso SEGUNDO' },
    ]);
  });

  it('another area than the one that lists the block', () => {
    const e = error(area('112'), AREA);
    expect(e.codigo).toBe('otra-area');
    expect(e.citas).toEqual([{ fuente: 'Manual', referencia: 'IV.4.1, paso PRIMERO' }]);
  });

  it('a band of another street than the main access', () => {
    const e = error(banda('399'), BANDA);
    expect(e.codigo).toBe('banda-de-otra-calle');
    expect(e.citas).toEqual([{ fuente: 'CFEM', referencia: 'art. 191, segundo párrafo' }]);
  });

  it('any record when the two bands of the main access have different values: the engine does not pick', () => {
    for (const respuesta of [banda('711'), banda('721'), area('111')]) {
      const e = error(respuesta, AMBIGUA);
      expect(e.codigo).toBe('eligio-con-banda-ambigua');
      expect(e.candidatos).toEqual(['711', '721']);
      expect(e.citas).toEqual([
        { fuente: 'CFEM', referencia: 'art. 191, segundo párrafo' },
        { fuente: 'criterio', referencia: 'docs/reglas-valuacion.md §10 núm. 4' },
      ]);
    }
  });

  it('calling a band ambiguous when the main access has one value', () => {
    for (const esperada of [BANDA, AREA]) {
      expect(error(AMBIGUA_R, esperada)).toStrictEqual({
        codigo: 'no-es-ambigua',
        citas: [{ fuente: 'CFEM', referencia: 'art. 191, segundo párrafo' }],
      });
    }
  });

  it('any record when the block is off the table', () => {
    for (const respuesta of [area('111'), banda('340'), AMBIGUA_R]) {
      const e = error(respuesta, FUERA);
      expect(e.codigo).toBe('eligio-con-manzana-fuera-de-tabla');
      expect(e.citas).toEqual([
        { fuente: 'Manual', referencia: 'IV.4.1, paso SEGUNDO' },
        { fuente: 'CFEM', referencia: 'art. 198 Bis' },
      ]);
    }
  });

  it('calling a published block off the table', () => {
    for (const esperada of [AREA, BANDA, AMBIGUA]) {
      expect(error(FUERA_R, esperada)).toStrictEqual({
        codigo: 'manzana-si-publicada',
        citas: [{ fuente: 'Manual', referencia: 'IV.4.1, paso SEGUNDO' }],
      });
    }
  });

  it('only the ambiguous band carries candidates', () => {
    expect(error(area('111'), BANDA)).not.toHaveProperty('candidatos');
    expect(error(FUERA_R, AREA)).not.toHaveProperty('candidatos');
    expect(error(banda('711'), AMBIGUA)).toHaveProperty('candidatos', ['711', '721']);
  });
});

describe('opcionesDeUbicacion: the published records of the block, never computed', () => {
  const tablas = tablasEnMemoria({
    ediciones: [{ ejercicio: 2027, estado: 'validated' }],
    areas: [
      {
        municipio: '015', ejercicio: 2027, zona: '04', codigo: '111', tipo: 'H3',
        frenteBaseM: '10', fondoBaseM: '20', areaBaseM2: '200', valorUnitarioM2: '629.00',
        manzanas: ['700', '701'], fuente: { pagina: 72, linea: 25 },
      },
      {
        municipio: '015', ejercicio: 2027, zona: '04', codigo: '112', tipo: 'H2',
        frenteBaseM: '8', fondoBaseM: '16', areaBaseM2: '128', valorUnitarioM2: '450.00',
        manzanas: ['800'],
      },
    ],
    bandas: [
      {
        municipio: '015', ejercicio: 2027, zona: '04', codigo: '340', calle: 'AVENIDA UNO',
        valorUnitarioM2: '900.00', manzanas: ['700'], fuente: { pagina: 80, linea: 3 },
      },
      {
        municipio: '015', ejercicio: 2027, zona: '04', codigo: '341', calle: 'CALLE DOS',
        valorUnitarioM2: '800.00', manzanas: ['700', '800'],
      },
    ],
  });
  const manzana = { municipio: '015', ejercicio: 2027, zona: '04', manzana: '700' };

  it('the area of the block and every band that lists it, as published', () => {
    expect(opcionesDeUbicacion(tablas, manzana)).toStrictEqual({
      area: { codigo: '111', tipo: 'H3', valorUnitarioM2: '629.00', fuente: { pagina: 72, linea: 25 } },
      bandas: [
        { codigo: '340', calle: 'AVENIDA UNO', valorUnitarioM2: '900.00', fuente: { pagina: 80, linea: 3 } },
        { codigo: '341', calle: 'CALLE DOS', valorUnitarioM2: '800.00' },
      ],
    });
  });

  it('a block off the table has no area and no band', () => {
    expect(opcionesDeUbicacion(tablas, { ...manzana, manzana: '999' })).toStrictEqual({ bandas: [] });
  });

  it('a new block takes the area that contains it (CFEM art. 198 Bis), and has no band yet', () => {
    expect(opcionesDeUbicacion(tablas, { ...manzana, manzana: '999' }, '112')).toStrictEqual({
      area: { codigo: '112', tipo: 'H2', valorUnitarioM2: '450.00' },
      bandas: [],
    });
  });

  it('a declared new block ignores the bands its number may list in the table', () => {
    expect(opcionesDeUbicacion(tablas, manzana, '112').bandas).toEqual([]);
  });
});
