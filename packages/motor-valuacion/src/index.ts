export { leerAreasPublicadas, leerBandasPublicadas } from './adaptadores/csv-tablas.ts';
export { tablasEnMemoria, type DatosTablas } from './adaptadores/tablas-en-memoria.ts';
export { areaRectangular } from './area.ts';
export { valorCatastral, type ValorCatastral } from './catastral.ts';
export {
  coeficienteDemeritoAnual,
  factorAplicableConstruccion,
  factorConservacion,
  factorEdad,
  factorNiveles,
  factoresConstruccion,
  PISO_FACTOR_CONSTRUCCION,
  PISO_FACTOR_EDAD,
  UNIDADES_DE_MEDIDA,
  valorConstruccion,
  valorUnidadConstructiva,
  VIDAS_UTILES,
  type FactorAplicableConstruccion,
  type FactoresConstruccion,
  type GradoConservacion,
  type UnidadConstructiva,
  type UnidadDeMedida,
  type ValorConstruccion,
  type ValorUnidadConstructiva,
} from './construccion.ts';
export {
  add,
  compare,
  decimal,
  div,
  isPositive,
  max,
  min,
  mul,
  numeric,
  ONE,
  product,
  round,
  sub,
  toFixed,
  toText,
  ZERO,
  type Decimal,
  type Numeric,
} from './decimal.ts';
export {
  factorArea,
  factorFondo,
  factorFrente,
  factorIrregularidad,
  factorPosicion,
  factorRestriccion,
  factorTopografia,
  factoresTerreno,
  PISO_FACTOR_TERRENO,
  valorTerreno,
  type FactoresTerreno,
  type FormaDelPredio,
  type LoteBase,
  type PosicionEnManzana,
  type Predio,
  type ValorTerreno,
} from './terreno.ts';
export {
  type EdicionesPublicadas,
  type EdicionTablas,
  type EstadoEdicion,
  type FuenteRegistro,
} from './puertos/publicacion.ts';
export {
  type ClaveTipologia,
  type TablasConstruccion,
  type TablasDeValores,
  type ValorUnitarioConstruccion,
} from './puertos/tablas-construccion.ts';
export {
  type AreaHomogenea,
  type BandaValor,
  type ClaveArea,
  type ClaveManzana,
  type TablasSuelo,
} from './puertos/tablas-suelo.ts';
export {
  TIPOLOGIAS_POR_VIDA_UTIL,
  vidaUtilDeTipologia,
  type ErrorVidaUtil,
  type ResultadoVidaUtil,
} from './vida-util.ts';
export {
  normalizaTipologia,
  ubicarVuc,
  type AvisoVuc,
  type ConsultaVuc,
  type ErrorVuc,
  type ResultadoVuc,
  type UbicacionVuc,
} from './vuc.ts';
export {
  edicionAplicable,
  type AvisoEdicionEnPractica,
  type EdicionAplicable,
  type ErrorEdicion,
  type OpcionesEdicion,
} from './edicion.ts';
export {
  normalizaCalle,
  ubicarVus,
  type AreaDelPredio,
  type AvisoVus,
  type BandaDelPredio,
  type ConsultaVus,
  type ErrorVus,
  type LoteBaseUbicado,
  type OpcionesUbicacion,
  type ResultadoVus,
  type UbicacionVus,
} from './vus.ts';
