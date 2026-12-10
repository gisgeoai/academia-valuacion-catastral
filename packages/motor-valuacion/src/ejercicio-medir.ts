/**
 * Step 2 of the parcel simulator, «medir»: does each measure of the parcel lower its value?
 *
 * Three comparisons, each with its own reference:
 *  - the frontage with the fixed minimum of 3.50 m (Manual IV.4.1.1 num. 1);
 *  - the depth with the base depth of the homogeneous area (num. 2); a manzanero, cabecero or
 *    frentes-no-contiguos parcel compares half of its depth;
 *  - the surface with the base area (num. 4).
 * A measure equal to its reference lowers nothing. An interior parcel excludes the three (num. 6,
 * final paragraph). docs/reglas-valuacion.md sections 3.3 and 3.4.
 *
 * No factor is computed here: that is step 3. `medidasEsperadas` runs when the cases are written;
 * `evaluarMedidas` compares the student's answers with it and names the rule each wrong one broke.
 */

import { compare, numeric, round, type Decimal, type Numeric } from './decimal.ts';
import type { Cita } from './ejercicio-ubicar.ts';
import { fondoParaFactor, FRENTE_MINIMO, usaMitadDelFondo, type LoteBase, type PosicionEnManzana } from './terreno.ts';

export const MEDIDAS = ['frente', 'fondo', 'superficie'] as const;
export type Medida = (typeof MEDIDAS)[number];

/** What a comparison concludes: the measure leaves the value as it is, lowers it, or is not used. */
export type Comparacion = 'sin-demerito' | 'con-demerito' | 'no-se-compara';

export type RespuestaMedidas = Readonly<Record<Medida, Comparacion>>;

export interface MedidasEsperadas extends RespuestaMedidas {
  /** True when the position compares half of the depth. */
  readonly fondoAl50: boolean;
}

export interface MedidasAComparar {
  readonly posicion: PosicionEnManzana;
  readonly frenteM: Numeric;
  readonly fondoM: Numeric;
  readonly superficieM2: Numeric;
  readonly loteBase: LoteBase;
}

export type CodigoErrorMedida =
  | 'frente-bajo-el-minimo'
  | 'frente-alcanza-el-minimo'
  | 'fondo-excede'
  | 'fondo-no-excede'
  | 'mitad-del-fondo-excede'
  | 'mitad-del-fondo-no-excede'
  | 'superficie-excede'
  | 'superficie-no-excede'
  | 'interior-no-se-compara'
  | 'si-se-compara';

export interface ErrorMedida {
  readonly medida: Medida;
  readonly codigo: CodigoErrorMedida;
  readonly citas: readonly Cita[];
}

const manual = (referencia: string): Cita => ({ fuente: 'Manual', referencia: `IV.4.1.1 ${referencia}` });
const CITA: Readonly<Record<Medida, Cita>> = {
  frente: manual('núm. 1'),
  fondo: manual('núm. 2'),
  superficie: manual('núm. 4'),
};
const POSICION_INTERIOR = manual('núm. 6, párrafo final');

/** Measurements are compared at two decimals, as the factors take them (section 5). */
const aDosDecimales = (valor: Numeric): Decimal => round(numeric(valor), 2);

/** The engine's answer for a parcel, and the depth that is compared with the base depth. */
export function medidasEsperadas(predio: MedidasAComparar): {
  readonly esperadas: MedidasEsperadas;
  readonly fondoComparadoM: Decimal;
} {
  const fondoComparadoM = fondoParaFactor(predio.fondoM, predio.posicion);
  const fondoAl50 = usaMitadDelFondo(predio.posicion);
  if (predio.posicion === 'interior') {
    return {
      esperadas: { frente: 'no-se-compara', fondo: 'no-se-compara', superficie: 'no-se-compara', fondoAl50 },
      fondoComparadoM,
    };
  }
  const demerita = (si: boolean): Comparacion => (si ? 'con-demerito' : 'sin-demerito');
  return {
    esperadas: {
      frente: demerita(compare(aDosDecimales(predio.frenteM), FRENTE_MINIMO) < 0),
      fondo: demerita(compare(fondoComparadoM, aDosDecimales(predio.loteBase.fondoBaseM)) > 0),
      superficie: demerita(compare(aDosDecimales(predio.superficieM2), aDosDecimales(predio.loteBase.areaBaseM2)) > 0),
      fondoAl50,
    },
    fondoComparadoM,
  };
}

/** The wrong answers, in the order of the questions; empty when the three are right. */
export function evaluarMedidas(respuesta: RespuestaMedidas, esperadas: MedidasEsperadas): readonly ErrorMedida[] {
  return MEDIDAS.filter((medida) => respuesta[medida] !== esperadas[medida]).map((medida) => {
    if (esperadas[medida] === 'no-se-compara') return { medida, codigo: 'interior-no-se-compara', citas: [POSICION_INTERIOR] };
    if (respuesta[medida] === 'no-se-compara') return { medida, codigo: 'si-se-compara', citas: [POSICION_INTERIOR] };
    return { medida, codigo: codigoDe(medida, esperadas[medida] === 'con-demerito', esperadas.fondoAl50), citas: [CITA[medida]] };
  });
}

function codigoDe(medida: Medida, demerita: boolean, fondoAl50: boolean): CodigoErrorMedida {
  switch (medida) {
    case 'frente':
      return demerita ? 'frente-bajo-el-minimo' : 'frente-alcanza-el-minimo';
    case 'fondo':
      if (fondoAl50) return demerita ? 'mitad-del-fondo-excede' : 'mitad-del-fondo-no-excede';
      return demerita ? 'fondo-excede' : 'fondo-no-excede';
    case 'superficie':
      return demerita ? 'superficie-excede' : 'superficie-no-excede';
  }
}
