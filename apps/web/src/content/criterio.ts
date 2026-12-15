/**
 * Who confirms a "criterio" (a point the regulation does not settle), in words any reader follows.
 * The engine cites a criterio by a public key (`seccion-N`, `pendiente-N`, see `Cita` in the engine);
 * the site never shows it, only who to ask (docs/reglas-valuacion.md section 10, column «Ante quién»).
 * Owners: vale-valuadora (who) and tere-textos (wording).
 */

export const QUIEN_CONFIRMA_EN_GENERAL =
  'Para confirmarlo, acude a un valuador certificado o a la autoridad catastral de tu municipio. La interpretación oficial la da el IGECEM (Instituto de Información e Investigación Geográfica, Estadística y Catastral del Estado de México), por conducto del catastro municipal y del Delegado Regional del IGECEM.';

/** By the public key of an open question: who confirms it, in short. */
const POR_PENDIENTE: Readonly<Record<string, string>> = {
  'pendiente-2': 'lo confirma un valuador certificado o el IGECEM',
  'pendiente-4': 'lo confirma un valuador certificado o el catastro de tu municipio',
};

/** What a criterio of a section decides, said in its label when the key has one: «criterio (2 decimales)». */
const QUE_DECIDE: Readonly<Record<string, string>> = {
  'seccion-5-decimales': '2 decimales',
  'seccion-5-desempate': 'desempate del 5',
};

/** The label of a criterio: what it decides, if known, and who confirms it. Never the key. */
export function etiquetaCriterio(clave: string): string {
  const que = QUE_DECIDE[clave];
  return `criterio${que === undefined ? '' : ` (${que})`}: ${quienConfirma(clave)}`;
}

/** The short line shown next to a criterio; an unknown key falls back to the general one, never to the key. */
export function quienConfirma(clave: string): string {
  return POR_PENDIENTE[clave] ?? 'lo confirma un valuador certificado o el catastro de tu municipio';
}
