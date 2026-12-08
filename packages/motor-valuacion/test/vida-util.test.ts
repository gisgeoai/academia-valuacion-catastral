import { describe, expect, it } from 'vitest';

import { coeficienteDemeritoAnual, factorEdad, VIDAS_UTILES } from '../src/construccion.ts';
import { toFixed } from '../src/decimal.ts';
import { TIPOLOGIAS_POR_VIDA_UTIL, vidaUtilDeTipologia } from '../src/vida-util.ts';

describe('TIPOLOGIAS_POR_VIDA_UTIL · the cuadro of RCAT art. 48 fr. I', () => {
  it('has the six rows the Reglamento prints, with 110 typologies in all', () => {
    expect([...TIPOLOGIAS_POR_VIDA_UTIL.keys()]).toEqual([15, 20, 40, 60, 70, 80]);
    expect([...TIPOLOGIAS_POR_VIDA_UTIL.values()].map((fila) => fila.length)).toEqual([
      8, 11, 27, 33, 16, 15,
    ]);
    expect([...TIPOLOGIAS_POR_VIDA_UTIL.values()].flat()).toHaveLength(110);
  });

  it('assigns each typology to one useful life only', () => {
    const todas = [...TIPOLOGIAS_POR_VIDA_UTIL.values()].flat();

    expect(new Set(todas).size).toBe(todas.length);
  });

  it('uses the same six useful lives as the coefficients of RCAT art. 48 fr. I', () => {
    expect([...TIPOLOGIAS_POR_VIDA_UTIL.keys()]).toEqual([...VIDAS_UTILES]);
    for (const vida of TIPOLOGIAS_POR_VIDA_UTIL.keys()) {
      expect(() => coeficienteDemeritoAnual(vida)).not.toThrow();
    }
  });

  it('writes every code as a use letter, a class letter and a category digit', () => {
    for (const tipologia of [...TIPOLOGIAS_POR_VIDA_UTIL.values()].flat()) {
      expect(tipologia).toMatch(/^[HCIQE][A-Z][1-4]$/u);
    }
  });
});

describe('vidaUtilDeTipologia', () => {
  // The four worked examples of the Manual (IV.4.2.1 num. 1) print the typology next to its useful
  // life, so they check the row each code belongs to, not only the arithmetic.
  it('agrees with the four examples printed in the Manual', () => {
    expect(vidaUtilDeTipologia('HB3')).toEqual({ ok: true, tipologia: 'HB3', vidaUtilAnios: 40 });
    expect(vidaUtilDeTipologia('QG3')).toEqual({ ok: true, tipologia: 'QG3', vidaUtilAnios: 60 });
    expect(vidaUtilDeTipologia('CA3')).toEqual({ ok: true, tipologia: 'CA3', vidaUtilAnios: 40 });
    expect(vidaUtilDeTipologia('CE1')).toEqual({ ok: true, tipologia: 'CE1', vidaUtilAnios: 80 });
  });

  it('finds the typology however the caller wrote the code', () => {
    expect(vidaUtilDeTipologia(' hb3 ')).toEqual({ ok: true, tipologia: 'HB3', vidaUtilAnios: 40 });
  });

  it('answers with an error for a priced typology the cuadro leaves out', () => {
    const resultado = vidaUtilDeTipologia('EQ1');

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('tipologia-sin-vida-util');
    expect(resultado.error.mensaje).toContain('EQ1');
  });

  it('answers with an error for a code that is not a typology at all', () => {
    expect(vidaUtilDeTipologia('ZZ9').ok).toBe(false);
  });
});

describe('vidaUtilDeTipologia feeds factorEdad', () => {
  it('reproduces the first example of the Manual from its typology alone', () => {
    const vida = vidaUtilDeTipologia('HB3');
    expect(vida.ok).toBe(true);
    if (!vida.ok) return;

    expect(toFixed(factorEdad({ anios: 12, vidaUtilAnios: vida.vidaUtilAnios }), 5)).toBe('0.88000');
  });
});
