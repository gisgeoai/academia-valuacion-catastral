/**
 * Step 2 of the parcel simulator, «medir»: does each measure of the parcel lower its value?
 *
 * The student compares the frontage with the 3.50 m minimum, the depth with the base depth and the
 * surface with the base area. The engine gives the answer and says which rule a wrong one broke.
 */

import { describe, expect, it } from 'vitest';

import {
  evaluarMedidas,
  medidasEsperadas,
  type MedidasAComparar,
  type MedidasEsperadas,
  type RespuestaMedidas,
} from '../src/ejercicio-medir.ts';
import { toFixed } from '../src/decimal.ts';
import { factoresTerreno, type PosicionEnManzana } from '../src/terreno.ts';

const LOTE_TIPO: MedidasAComparar = {
  posicion: 'intermedio',
  frenteM: '10.00',
  fondoM: '20.00',
  superficieM2: '200.00',
  loteBase: { fondoBaseM: '20.00', areaBaseM2: '200.00' },
};
const con = (cambios: Partial<MedidasAComparar>): MedidasAComparar => ({ ...LOTE_TIPO, ...cambios });
const SIN: RespuestaMedidas = { frente: 'sin-demerito', fondo: 'sin-demerito', superficie: 'sin-demerito' };
const CON: RespuestaMedidas = { frente: 'con-demerito', fondo: 'con-demerito', superficie: 'con-demerito' };
const NO: RespuestaMedidas = { frente: 'no-se-compara', fondo: 'no-se-compara', superficie: 'no-se-compara' };
const esperadas = (r: RespuestaMedidas, fondoAl50 = false): MedidasEsperadas => ({ ...r, fondoAl50 });

describe('medidasEsperadas', () => {
  it('the prototype lot loses nothing: a measure equal to its reference does not lower the value', () => {
    expect(medidasEsperadas(LOTE_TIPO).esperadas).toEqual(esperadas(SIN));
  });

  it('the frontage is compared with the fixed 3.50 m', () => {
    expect(medidasEsperadas(con({ frenteM: '3.50' })).esperadas.frente).toBe('sin-demerito');
    expect(medidasEsperadas(con({ frenteM: '3.49' })).esperadas.frente).toBe('con-demerito');
  });

  it('the depth and the surface lower the value only above the base lot', () => {
    const { esperadas: e } = medidasEsperadas(con({ fondoM: '20.01', superficieM2: '200.01' }));
    expect(e).toEqual(esperadas({ frente: 'sin-demerito', fondo: 'con-demerito', superficie: 'con-demerito' }));
    expect(medidasEsperadas(con({ fondoM: '19.99', superficieM2: '199.99' })).esperadas).toEqual(esperadas(SIN));
  });

  it.each<PosicionEnManzana>(['cabecero', 'manzanero', 'frentes-no-contiguos'])('%s compares half of the depth', (posicion) => {
    const justo = medidasEsperadas(con({ posicion, fondoM: '40.00' }));
    expect(justo.esperadas).toEqual(esperadas(SIN, true));
    expect(toFixed(justo.fondoComparadoM, 2)).toBe('20.00');
    expect(medidasEsperadas(con({ posicion, fondoM: '40.02' })).esperadas.fondo).toBe('con-demerito');
  });

  it.each<PosicionEnManzana>(['intermedio', 'esquinero'])('%s compares the whole depth', (posicion) => {
    const r = medidasEsperadas(con({ posicion, fondoM: '40.00' }));
    expect(r.esperadas.fondo).toBe('con-demerito');
    expect(r.esperadas.fondoAl50).toBe(false);
    expect(toFixed(r.fondoComparadoM, 2)).toBe('40.00');
  });

  it('an interior parcel compares nothing, whatever it measures', () => {
    expect(medidasEsperadas(con({ posicion: 'interior', frenteM: '1.00', fondoM: '90.00', superficieM2: '900.00' })).esperadas).toEqual(esperadas(NO));
  });

  it('agrees with the factors of the land: a measure lowers the value when its factor is below 1', () => {
    for (const posicion of ['intermedio', 'esquinero', 'cabecero', 'manzanero', 'frentes-no-contiguos'] as const) {
      for (const [frenteM, fondoM, superficieM2] of [['3.49', '20.01', '200.01'], ['3.50', '40.00', '200.00'], ['9.00', '41.00', '369.00']] as const) {
        const predio = con({ posicion, frenteM, fondoM, superficieM2 });
        const f = factoresTerreno(predio);
        const { esperadas: e } = medidasEsperadas(predio);
        const segunFactor = (x: typeof f.frente) => (toFixed(x, 5) === '1.00000' ? 'sin-demerito' : 'con-demerito');
        expect([e.frente, e.fondo, e.superficie]).toEqual([segunFactor(f.frente), segunFactor(f.fondo), segunFactor(f.area)]);
      }
    }
  });
});

describe('evaluarMedidas', () => {
  it('accepts the three right answers', () => {
    for (const r of [SIN, CON, NO]) expect(evaluarMedidas(r, esperadas(r))).toEqual([]);
  });

  const NUM = (n: number) => ({ fuente: 'Manual', referencia: `IV.4.1.1 núm. ${n}` });

  it('says «it does» when the measure does not lower the value', () => {
    expect(evaluarMedidas(CON, esperadas(SIN))).toEqual([
      { medida: 'frente', codigo: 'frente-alcanza-el-minimo', citas: [NUM(1)] },
      { medida: 'fondo', codigo: 'fondo-no-excede', citas: [NUM(2)] },
      { medida: 'superficie', codigo: 'superficie-no-excede', citas: [NUM(4)] },
    ]);
  });

  it('says «it does not» when the measure lowers the value', () => {
    expect(evaluarMedidas(SIN, esperadas(CON))).toEqual([
      { medida: 'frente', codigo: 'frente-bajo-el-minimo', citas: [NUM(1)] },
      { medida: 'fondo', codigo: 'fondo-excede', citas: [NUM(2)] },
      { medida: 'superficie', codigo: 'superficie-excede', citas: [NUM(4)] },
    ]);
  });

  it('a position that halves the depth has its own explanation, in both directions', () => {
    expect(evaluarMedidas({ ...SIN, fondo: 'con-demerito' }, esperadas(SIN, true))).toEqual([
      { medida: 'fondo', codigo: 'mitad-del-fondo-no-excede', citas: [NUM(2)] },
    ]);
    expect(evaluarMedidas(SIN, esperadas({ ...SIN, fondo: 'con-demerito' }, true))).toEqual([
      { medida: 'fondo', codigo: 'mitad-del-fondo-excede', citas: [NUM(2)] },
    ]);
  });

  it('an interior parcel compares nothing; any other one compares everything', () => {
    const final = { fuente: 'Manual', referencia: 'IV.4.1.1 núm. 6, párrafo final' };
    for (const r of [SIN, CON]) {
      expect(evaluarMedidas(r, esperadas(NO))).toEqual(
        (['frente', 'fondo', 'superficie'] as const).map((medida) => ({ medida, codigo: 'interior-no-se-compara', citas: [final] })),
      );
    }
    expect(evaluarMedidas(NO, esperadas(SIN, true))).toEqual(
      (['frente', 'fondo', 'superficie'] as const).map((medida) => ({ medida, codigo: 'si-se-compara', citas: [final] })),
    );
  });

  it('reports only the wrong measures', () => {
    expect(evaluarMedidas({ ...SIN, superficie: 'con-demerito' }, esperadas(SIN)).map((e) => e.medida)).toEqual(['superficie']);
  });
});
