import { describe, expect, it } from 'vitest';

import { coeficienteDemeritoAnual, factorEdad, VIDAS_UTILES } from '../src/construccion.ts';
import { toFixed } from '../src/decimal.ts';
import { TIPOLOGIAS_POR_VIDA_UTIL, TIPOLOGIAS_SOLO_EN_MANUAL, vidaUtilDeTipologia } from '../src/vida-util.ts';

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

/**
 * The cuadro of the Manual Catastral (IV.4.2.1 num. 1, folio 61, Gaceta 29-may-2024), transcribed row
 * by row as it is printed. It is an image in the PDF, so this transcription is the check: the
 * Reglamento's 110 plus the nine kept apart must give back exactly these rows.
 */
const CUADRO_DEL_MANUAL: ReadonlyMap<number, string> = new Map([
  [15, 'HA1 HA2 HA3 EB1 ED1 EG1 EL1 ES1 EM1'],
  [20, 'IA1 IA2 IA3 IF1 EC2 ED2 EG2 EE1 EF2 EL2 ER1 EN1'],
  [40, 'HB1 HB2 HB3 HC1 HC2 HC3 CA1 CA2 CA3 IB1 IB2 IB3 IG2 II1 IJ2 IK3 IK4 IQ2 QA1 QA2 QE1 EA1 EA2 EC3 EC4 EH3 EI1 EJ2 EL3 EQ1 EQ2 ER2 ES2'],
  [60, 'HD1 HD2 HD3 CB1 CB2 CB3 IC1 IC2 IC3 IH3 IL1 QB3 QC1 QC2 QC3 QE3 QD1 QD2 QD3 QE2 QF1 QF2 QG3 QH1 QH2 QH3 QJ1 QK2 EH4 EK3 EK4 CF1 CF2 CF3'],
  [70, 'HE1 HE2 HE3 CC1 CC2 CC3 ID1 ID2 ID3 IH4 IM2 QI1 QI2 QI3 CF4 QD4'],
  [80, 'HF1 HF2 HF3 HG1 HG2 HG3 CD1 CD2 CD3 CE1 CE2 CE3 QL1 QL2 QL3'],
]);

describe('TIPOLOGIAS_SOLO_EN_MANUAL · what the Manual adds to the Reglamento', () => {
  it('adds nine typologies, none of them in the Reglamento', () => {
    const solo = [...TIPOLOGIAS_SOLO_EN_MANUAL.values()].flat();
    const reglamento = new Set([...TIPOLOGIAS_POR_VIDA_UTIL.values()].flat());

    expect(solo.toSorted()).toEqual(['EQ1', 'EQ2', 'ER1', 'ER2', 'ES1', 'ES2', 'IK4', 'IQ2', 'QE3']);
    expect(solo.filter((codigo) => reglamento.has(codigo))).toEqual([]);
  });

  it('together with the Reglamento gives back every row of the Manual, and nothing else', () => {
    for (const [vida, fila] of CUADRO_DEL_MANUAL) {
      const juntas = [
        ...(TIPOLOGIAS_POR_VIDA_UTIL.get(vida) ?? []),
        ...(TIPOLOGIAS_SOLO_EN_MANUAL.get(vida) ?? []),
      ];
      expect(juntas.toSorted()).toEqual(fila.split(' ').toSorted());
    }
    expect([...CUADRO_DEL_MANUAL.values()].flatMap((fila) => fila.split(' '))).toHaveLength(119);
  });

  it('uses only the useful lives the Reglamento publishes coefficients for', () => {
    for (const vida of TIPOLOGIAS_SOLO_EN_MANUAL.keys()) expect(VIDAS_UTILES).toContain(vida);
  });
});

describe('vidaUtilDeTipologia', () => {
  // The four worked examples of the Manual (IV.4.2.1 num. 1) print the typology next to its useful
  // life, so they check the row each code belongs to, not only the arithmetic.
  it('agrees with the four examples printed in the Manual', () => {
    expect(vidaUtilDeTipologia('HB3')).toEqual({ ok: true, tipologia: 'HB3', vidaUtilAnios: 40, fuente: 'reglamento-y-manual' });
    expect(vidaUtilDeTipologia('QG3')).toEqual({ ok: true, tipologia: 'QG3', vidaUtilAnios: 60, fuente: 'reglamento-y-manual' });
    expect(vidaUtilDeTipologia('CA3')).toEqual({ ok: true, tipologia: 'CA3', vidaUtilAnios: 40, fuente: 'reglamento-y-manual' });
    expect(vidaUtilDeTipologia('CE1')).toEqual({ ok: true, tipologia: 'CE1', vidaUtilAnios: 80, fuente: 'reglamento-y-manual' });
  });

  it('finds the typology however the caller wrote the code', () => {
    expect(vidaUtilDeTipologia(' hb3 ')).toEqual({
      ok: true,
      tipologia: 'HB3',
      vidaUtilAnios: 40,
      fuente: 'reglamento-y-manual',
    });
  });

  it('takes the nine typologies the Reglamento leaves out from the Manual, and says so', () => {
    expect(vidaUtilDeTipologia('ES1')).toEqual({ ok: true, tipologia: 'ES1', vidaUtilAnios: 15, fuente: 'solo-manual' });
    expect(vidaUtilDeTipologia('ER1')).toEqual({ ok: true, tipologia: 'ER1', vidaUtilAnios: 20, fuente: 'solo-manual' });
    expect(vidaUtilDeTipologia('eq1')).toEqual({ ok: true, tipologia: 'EQ1', vidaUtilAnios: 40, fuente: 'solo-manual' });
    expect(vidaUtilDeTipologia('QE3')).toEqual({ ok: true, tipologia: 'QE3', vidaUtilAnios: 60, fuente: 'solo-manual' });
  });

  it('answers with an error for a code that is not a typology at all', () => {
    const resultado = vidaUtilDeTipologia('ZZ9');

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('tipologia-sin-vida-util');
    expect(resultado.error.mensaje).toContain('ZZ9');
    expect(resultado.error.mensaje).toContain('Manual IV.4.2.1');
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
