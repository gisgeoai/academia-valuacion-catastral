import { describe, expect, it } from 'vitest';

import {
  indivisosDelCondominio,
  indivisosPorAutoridad,
  indivisosPorValor,
  TOLERANCIA_CIERRE_INDIVISOS,
  valorCondominio,
  type Condominio,
  type UnidadConstructiva,
  type UnidadPrivativa,
} from '../src/index.ts';
import { decimal, toFixed } from '../src/decimal.ts';

const NADA = decimal('0');

const VUS = '1000';

function construccion(cantidad: string, extra: Partial<UnidadConstructiva> = {}): UnidadConstructiva {
  return {
    cantidad,
    unidad: 'M2',
    valorUnitarioConstruccion: '2000',
    anios: 0,
    vidaUtilAnios: 40,
    conservacion: 'bueno',
    niveles: 1,
    ...extra,
  };
}

/** Three houses of 100 m2 of land each, on 400 m2: 100 m2 of common land. */
const HORIZONTAL: Condominio = {
  modalidad: 'horizontal',
  superficieTerrenoM2: '400.00',
  unidades: ['A', 'B', 'C'].map((id) => ({
    identificador: id,
    areaPrivativaTerrenoM2: '100.00',
    construccionesPrivativas: [construccion('60.00')],
  })),
};

/** Four apartments of 50, 50, 100 and 100 m2 on a plot of 500 m2, all of it common. */
const VERTICAL: Condominio = {
  modalidad: 'vertical',
  superficieTerrenoM2: '500.00',
  unidades: [
    { identificador: '101', construccionesPrivativas: [construccion('50.00')] },
    { identificador: '102', construccionesPrivativas: [construccion('50.00')] },
    { identificador: '201', construccionesPrivativas: [construccion('100.00')] },
    { identificador: '202', construccionesPrivativas: [construccion('100.00')] },
  ],
};

describe('indivisos · method c) by modality (RCAT art. 63 fr. IV inciso c)', () => {
  it('divides the private land in a horizontal condominium', () => {
    const resultado = indivisosDelCondominio(HORIZONTAL);

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.indivisos.origen).toBe('autoridad-catastral');
    expect(resultado.indivisos.indivisos.map((i) => toFixed(i.porcentaje, 5))).toEqual([
      '33.33333',
      '33.33333',
      '33.33333',
    ]);
    // Three equal units cannot close at exactly 100 with five decimals; the tolerance covers it.
    expect(toFixed(resultado.indivisos.suma, 5)).toBe('99.99999');
  });

  it('divides the private construction in a vertical condominium', () => {
    const resultado = indivisosDelCondominio(VERTICAL);

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.indivisos.indivisos.map((i) => toFixed(i.porcentaje, 5))).toEqual([
      '16.66667',
      '16.66667',
      '33.33333',
      '33.33333',
    ]);
  });

  it('refuses when the areas it would divide by add up to zero', () => {
    const resultado = indivisosDelCondominio({
      modalidad: 'vertical',
      superficieTerrenoM2: '500.00',
      unidades: [{ identificador: '101' }, { identificador: '102' }],
    });

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('indiviso-sin-base');
  });

  it('refuses a mixed condominium whose unit does not say which part it is in', () => {
    const resultado = indivisosDelCondominio({
      ...HORIZONTAL,
      modalidad: 'mixto',
    });

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('parte-no-declarada');
    expect(resultado.error).toMatchObject({ unidad: 'A' });
  });

  it('counts only the square metres of the private construction, never cubic metres', () => {
    const resultado = indivisosDelCondominio({
      modalidad: 'vertical',
      superficieTerrenoM2: '500.00',
      unidades: [
        { identificador: '101', construccionesPrivativas: [construccion('50.00')] },
        {
          identificador: '102',
          construccionesPrivativas: [
            construccion('50.00'),
            construccion('900.00', { unidad: 'M3' }),
          ],
        },
      ],
    });

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.indivisos.indivisos.map((i) => toFixed(i.porcentaje, 5))).toEqual([
      '50.00000',
      '50.00000',
    ]);
  });

  it('refuses a condominium with no units', () => {
    const resultado = indivisosDelCondominio({ ...HORIZONTAL, unidades: [] });

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('sin-unidades');
  });
});

describe('indivisos · declared in the memoria descriptiva or the assembly', () => {
  const declarados = (porcentajes: readonly string[], condominio = HORIZONTAL): Condominio => ({
    ...condominio,
    unidades: condominio.unidades.map((unidad, i) => ({
      ...unidad,
      indivisoPorcentaje: porcentajes[i] ?? '0',
    })),
  });

  it('uses the declared indivisos and says where they come from', () => {
    const resultado = indivisosDelCondominio({
      ...declarados(['50.00000', '25.00000', '25.00000']),
      origenIndivisos: 'asamblea',
    });

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.indivisos.origen).toBe('asamblea');
    expect(resultado.indivisos.indivisos.map((i) => toFixed(i.porcentaje, 5))).toEqual([
      '50.00000',
      '25.00000',
      '25.00000',
    ]);
  });

  it('takes the memoria descriptiva as the source when none is declared', () => {
    const resultado = indivisosDelCondominio(declarados(['50.00000', '25.00000', '25.00000']));

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.indivisos.origen).toBe('memoria-descriptiva');
  });

  it('accepts a sum inside the tolerance of one hundredth of a point', () => {
    expect(toFixed(TOLERANCIA_CIERRE_INDIVISOS, 2)).toBe('0.01');
    const resultado = indivisosDelCondominio(declarados(['50.00000', '25.00000', '24.99000']));

    expect(resultado.ok).toBe(true);
  });

  it('refuses a sum outside the tolerance, saying what it adds up to', () => {
    const resultado = indivisosDelCondominio(declarados(['50.00000', '25.00000', '24.00000']));

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('indivisos-no-cierran');
    expect(resultado.error).toMatchObject({ suma: expect.anything() });
    if (resultado.error.codigo !== 'indivisos-no-cierran') return;
    expect(toFixed(resultado.error.suma, 5)).toBe('99.00000');
    expect(resultado.error.mensaje).toContain('99');
  });

  it('refuses a sum over 100 as well', () => {
    const resultado = indivisosDelCondominio(declarados(['50.00000', '25.00000', '26.00000']));

    expect(resultado.ok).toBe(false);
  });

  it('takes the tolerance as a parameter', () => {
    const casi = declarados(['50.00000', '25.00000', '24.99000']);

    expect(indivisosDelCondominio(casi, { toleranciaCierre: '0' }).ok).toBe(false);
    expect(indivisosDelCondominio(casi, { toleranciaCierre: '0.5' }).ok).toBe(true);
  });

  it('recomputes with method c) in practice mode, and says so', () => {
    const resultado = valorCondominio(
      declarados(['50.00000', '25.00000', '24.00000']),
      VUS,
      { modoPractica: true },
    );

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.valor.indivisos.origen).toBe('autoridad-catastral');
    expect(resultado.valor.avisos.map((aviso) => aviso.codigo)).toContain('indivisos-recalculados');
  });

  it('refuses an incomplete declaration, in practice mode too', () => {
    const incompleto: Condominio = {
      ...HORIZONTAL,
      unidades: HORIZONTAL.unidades.map((unidad, i) =>
        i === 0 ? { ...unidad, indivisoPorcentaje: '50.00000' } : unidad,
      ),
    };

    for (const opciones of [{}, { modoPractica: true }]) {
      const resultado = indivisosDelCondominio(incompleto, opciones);
      expect(resultado.ok).toBe(false);
      if (resultado.ok) continue;
      expect(resultado.error.codigo).toBe('indivisos-incompletos');
      expect(resultado.error).toMatchObject({ unidad: 'B' });
    }
  });
});

describe('valorCondominio · the unit and its common areas (RCAT art. 64)', () => {
  it('values a horizontal unit as VCTP + VCTC + VCCP + VCCC', () => {
    const resultado = valorCondominio(
      {
        ...HORIZONTAL,
        construccionesComunes: [construccion('30.00', { valorUnitarioConstruccion: '1000' })],
      },
      VUS,
    );

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    const unidad = resultado.valor.unidades[0];
    if (unidad === undefined) return;

    // TP 100.00 x 1,000 = 100,000.00; TC 100.00 x 33.33333 % = 33.33 m2 x 1,000 = 33,330.00
    expect(toFixed(unidad.valorTerrenoPrivativo, 2)).toBe('100000.00');
    expect(toFixed(unidad.areaComunTerrenoM2, 2)).toBe('33.33');
    expect(toFixed(unidad.valorTerrenoComun, 2)).toBe('33330.00');
    // 60.00 m2 x 2,000 x 1.00000 = 120,000.00
    expect(toFixed(unidad.valorConstruccionPrivativa, 2)).toBe('120000.00');
    // 30.00 m2 x 1,000 = 30,000.00, of which 33.33333 % = 9,999.999 -> 10,000.00
    expect(toFixed(unidad.valorConstruccionComun, 2)).toBe('10000.00');
    expect(toFixed(unidad.valorCatastral, 2)).toBe('263330.00');
  });

  it('values a vertical unit with no private land area at all', () => {
    const resultado = valorCondominio(VERTICAL, VUS);

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    const unidad = resultado.valor.unidades[0];
    if (unidad === undefined) return;

    expect(toFixed(resultado.valor.areaComunTerrenoM2, 2)).toBe('500.00');
    expect(toFixed(unidad.areaPrivativaTerrenoM2, 2)).toBe('0.00');
    expect(toFixed(unidad.valorTerrenoPrivativo, 2)).toBe('0.00');
    // 500.00 x 16.66667 % = 83.33 m2 x 1,000
    expect(toFixed(unidad.valorTerrenoComun, 2)).toBe('83330.00');
    expect(toFixed(unidad.valorCatastral, 2)).toBe('183330.00');
  });

  it('values a condominium with no common constructions, with VCCC of 0.00', () => {
    const resultado = valorCondominio(HORIZONTAL, VUS);

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(toFixed(resultado.valor.areaComunConstruccionM2, 2)).toBe('0.00');
    expect(toFixed(resultado.valor.unidades[0]?.valorConstruccionComun ?? NADA, 2)).toBe('0.00');
    expect(resultado.valor.construccionesComunes).toHaveLength(0);
  });

  it('adds up the units into the total of the condominium', () => {
    const resultado = valorCondominio(VERTICAL, VUS);

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    const suma = resultado.valor.unidades.reduce(
      (total, unidad) => total + Number(toFixed(unidad.valorCatastral, 2)),
      0,
    );
    expect(toFixed(resultado.valor.valorCatastralTotal, 2)).toBe(suma.toFixed(2));
  });

  it('refuses a unit of the vertical part that declares a private land area', () => {
    const resultado = valorCondominio(
      {
        modalidad: 'mixto',
        superficieTerrenoM2: '500.00',
        unidades: [
          {
            identificador: '101',
            parte: 'vertical',
            areaPrivativaTerrenoM2: '50.00',
            construccionesPrivativas: [construccion('50.00')],
          },
          {
            identificador: 'A',
            parte: 'horizontal',
            areaPrivativaTerrenoM2: '100.00',
            construccionesPrivativas: [construccion('60.00')],
          },
        ],
      },
      VUS,
    );

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('terreno-privativo-en-parte-vertical');
    expect(resultado.error).toMatchObject({ unidad: '101' });
  });

  // A horizontal condominium can have no common land at all: every square metre is privative. The
  // identity still holds, TC is 0.00 and VCTC is 0.00 for every unit. Mutation testing asked for
  // this one: nothing distinguished «TC below zero» from «TC at zero or below».
  it('accepts a condominium whose land is all privative, with TC of 0.00', () => {
    const resultado = valorCondominio({ ...HORIZONTAL, superficieTerrenoM2: '300.00' }, VUS);

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(toFixed(resultado.valor.areaComunTerrenoM2, 2)).toBe('0.00');
    expect(toFixed(resultado.valor.unidades[0]?.areaComunTerrenoM2 ?? NADA, 2)).toBe('0.00');
    expect(toFixed(resultado.valor.unidades[0]?.valorTerrenoComun ?? NADA, 2)).toBe('0.00');
    expect(toFixed(resultado.valor.unidades[0]?.valorTerrenoPrivativo ?? NADA, 2)).toBe('100000.00');
  });

  it('accepts a declared private land area of zero, which is data and not an error', () => {
    const resultado = valorCondominio(
      {
        modalidad: 'horizontal',
        superficieTerrenoM2: '400.00',
        unidades: [
          { identificador: 'A', areaPrivativaTerrenoM2: '100.00' },
          { identificador: 'B', areaPrivativaTerrenoM2: '0.00' },
        ],
      },
      VUS,
    );

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    // All of ΣTP is A's, so A takes the whole indiviso and B none of it.
    expect(toFixed(resultado.valor.unidades[0]?.indiviso.porcentaje ?? NADA, 5)).toBe('100.00000');
    expect(toFixed(resultado.valor.unidades[1]?.indiviso.porcentaje ?? NADA, 5)).toBe('0.00000');
    expect(toFixed(resultado.valor.unidades[1]?.valorCatastral ?? NADA, 2)).toBe('0.00');
  });

  it('refuses a condominium whose private land areas exceed its own surface', () => {
    const resultado = valorCondominio({ ...HORIZONTAL, superficieTerrenoM2: '250.00' }, VUS);

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('area-comun-terreno-negativa');
    if (resultado.error.codigo !== 'area-comun-terreno-negativa') return;
    expect(toFixed(resultado.error.sumaAreasPrivativasM2, 2)).toBe('300.00');
  });

  it('refuses a declared total construction that breaks CC = CT - ΣCP', () => {
    const resultado = valorCondominio(
      {
        ...HORIZONTAL,
        construccionesComunes: [construccion('30.00')],
        superficieConstruccionTotalM2: '500.00',
      },
      VUS,
    );

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('area-comun-construccion-no-cuadra');
    if (resultado.error.codigo !== 'area-comun-construccion-no-cuadra') return;
    // 180.00 m2 of private construction, so CT - ΣCP = 320.00 against the 30.00 declared.
    expect(toFixed(resultado.error.esperada, 2)).toBe('320.00');
    expect(toFixed(resultado.error.declarada, 2)).toBe('30.00');
  });

  it('accepts a declared total construction that holds', () => {
    const resultado = valorCondominio(
      {
        ...HORIZONTAL,
        construccionesComunes: [construccion('30.00')],
        superficieConstruccionTotalM2: '210.00',
      },
      VUS,
    );

    expect(resultado.ok).toBe(true);
  });

  it('leaves a common construction measured in linear metres out of CC, but values it', () => {
    const resultado = valorCondominio(
      {
        ...HORIZONTAL,
        construccionesComunes: [
          construccion('30.00'),
          construccion('40.00', { unidad: 'ML', valorUnitarioConstruccion: '500' }),
        ],
      },
      VUS,
    );

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(toFixed(resultado.valor.areaComunConstruccionM2, 2)).toBe('30.00');
    expect(resultado.valor.construccionesComunes).toHaveLength(2);
    expect(resultado.valor.unidades[0]?.construccionesComunes).toHaveLength(2);
  });
});

describe('valorCondominio · a mixed condominium with a unit that has no construction', () => {
  // This is the case the second formula of the Manual is written for: «condominios mixtos donde
  // alguna unidad o unidades no cuenten con construcción». The indiviso of the empty lot comes from
  // its TP all the same, and the unit is valued with land only.
  const MIXTO: Condominio = {
    modalidad: 'mixto',
    superficieTerrenoM2: '600.00',
    unidades: [
      {
        identificador: 'lote-sin-construir',
        parte: 'horizontal',
        areaPrivativaTerrenoM2: '100.00',
      },
      {
        identificador: 'casa',
        parte: 'horizontal',
        areaPrivativaTerrenoM2: '100.00',
        construccionesPrivativas: [construccion('80.00')],
      },
      {
        identificador: '101',
        parte: 'vertical',
        construccionesPrivativas: [construccion('100.00')],
      },
    ],
  };

  it('values the empty lot with land only, and gives it an indiviso all the same', () => {
    const resultado = valorCondominio(MIXTO, VUS);

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    const lote = resultado.valor.unidades[0];
    if (lote === undefined) return;

    // 100 / (100 + 100 + 100) = 33.33333 %, the same as the house: TP against ΣTP + ΣCP.
    expect(lote.identificador).toBe('lote-sin-construir');
    expect(toFixed(lote.indiviso.porcentaje, 5)).toBe('33.33333');
    expect(toFixed(lote.valorConstruccionPrivativa, 2)).toBe('0.00');
    expect(lote.construccionesPrivativas).toHaveLength(0);
    // TP 100.00 x 1,000 plus its third of the 400.00 m2 of common land.
    expect(toFixed(lote.valorTerrenoPrivativo, 2)).toBe('100000.00');
    expect(toFixed(lote.areaComunTerrenoM2, 2)).toBe('133.33');
    expect(toFixed(lote.valorCatastral, 2)).toBe('233330.00');
  });

  it('leaves that case alone even when asked for case III of the Manual', () => {
    const conManual = valorCondominio(MIXTO, VUS, { indivisoMixtoDelManual: true });

    expect(conManual.ok).toBe(true);
    if (!conManual.ok) return;
    // Not every unit has construction, so case III does not apply and the formula does not change.
    expect(toFixed(conManual.valor.unidades[0]?.indiviso.porcentaje ?? NADA, 5)).toBe('33.33333');
  });
});

describe('valorCondominio · the reading of CFEM art. 199 (pending num. 12)', () => {
  const MATRIZ = {
    superficieM2: '400.00',
    frenteM: '8.00',
    fondoM: '50.00',
    posicion: 'intermedio' as const,
    loteBase: { fondoBaseM: '25.00', areaBaseM2: '200.00' },
  };

  it('values the land with the bare VUS by default', () => {
    const resultado = valorCondominio({ ...HORIZONTAL, predioMatriz: MATRIZ }, VUS);

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(toFixed(resultado.valor.unidades[0]?.valorTerrenoPrivativo ?? NADA, 2)).toBe('100000.00');
    expect(resultado.valor.avisos).toHaveLength(0);
  });

  it('applies the factors of the matrix parcel when asked, and says so', () => {
    const resultado = valorCondominio({ ...HORIZONTAL, predioMatriz: MATRIZ }, VUS, {
      factoresDeTerreno: true,
    });

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    // The applicable factor of the matrix parcel is 0.68000, so the square metre of land is worth
    // $680.00 instead of the $1,000.00 of the bare VUS, and the 100.00 m2 of TP $68,000.00.
    expect(toFixed(resultado.valor.unidades[0]?.valorTerrenoPrivativo ?? NADA, 2)).toBe('68000.00');
    expect(resultado.valor.avisos.map((aviso) => aviso.codigo)).toContain(
      'factores-de-terreno-cfem-199',
    );
  });

  it('refuses that reading when no matrix parcel is declared', () => {
    const resultado = valorCondominio(HORIZONTAL, VUS, { factoresDeTerreno: true });

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('predio-matriz-no-declarado');
  });
});

describe('indivisosPorValor', () => {
  it('gives nothing when the units are worth nothing', () => {
    expect(indivisosPorValor([])).toEqual([]);
  });
});

describe('indivisosPorAutoridad · method c) on its own', () => {
  // The authority may want to see what it would have determined even when the memoria descriptiva
  // declares something else: the declared indiviso is the one that appraises, but the comparison is
  // what tells a lesson whether the declared one is far from the areas.
  it('computes method c) even when every unit declares an indiviso', () => {
    const resultado = indivisosPorAutoridad({
      ...HORIZONTAL,
      unidades: HORIZONTAL.unidades.map((unidad, i) => ({
        ...unidad,
        indivisoPorcentaje: i === 0 ? '50.00000' : '25.00000',
      })),
    });

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.indivisos.origen).toBe('autoridad-catastral');
    expect(resultado.indivisos.indivisos.map((i) => toFixed(i.porcentaje, 5))).toEqual([
      '33.33333',
      '33.33333',
      '33.33333',
    ]);
  });

  it('passes on the refusal of method c) when there is no area to divide', () => {
    const resultado = indivisosPorAutoridad({
      modalidad: 'horizontal',
      superficieTerrenoM2: '400.00',
      unidades: [{ identificador: 'A', indivisoPorcentaje: '100.00000' }],
    });

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('indiviso-sin-base');
  });

  it('refuses what the condominium does not allow, before computing anything', () => {
    const resultado = indivisosPorAutoridad({ ...HORIZONTAL, unidades: [] });

    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.error.codigo).toBe('sin-unidades');
  });
});

describe('measurements that cannot be a surface', () => {
  it('throws on a negative private land area, which is data in error and not a domain outcome', () => {
    expect(() =>
      indivisosDelCondominio({
        ...HORIZONTAL,
        unidades: [{ identificador: 'A', areaPrivativaTerrenoM2: '-1.00' }],
      }),
    ).toThrow(RangeError);
  });
});
