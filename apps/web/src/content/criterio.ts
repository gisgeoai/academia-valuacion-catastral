/**
 * Who confirms a "criterio" (a point the regulation does not settle), in words any reader follows.
 * The engine cites its open questions by their internal reference; the site never shows that
 * reference, only who to ask (docs/reglas-valuacion.md section 10, column «Ante quién»).
 * Owners: vale-valuadora (who) and tere-textos (wording).
 */

export const QUIEN_CONFIRMA_EN_GENERAL =
  'Para confirmarlo, acude a un valuador certificado o a la autoridad catastral de tu municipio. La interpretación oficial la da el IGECEM (Instituto de Información e Investigación Geográfica, Estadística y Catastral del Estado de México), por conducto del catastro municipal y del Delegado Regional del IGECEM.';

/** By the engine's internal reference: who confirms that open question, in short. */
const POR_PENDIENTE: Readonly<Record<string, string>> = {
  'docs/reglas-valuacion.md §10 núm. 2': 'lo confirma un valuador certificado o el IGECEM',
  'docs/reglas-valuacion.md §10 núm. 4': 'lo confirma un valuador certificado o el catastro de tu municipio',
};

/** The short line shown next to a criterio; an unknown reference falls back to the general one, never to the reference. */
export function quienConfirma(referencia: string): string {
  return POR_PENDIENTE[referencia] ?? 'lo confirma un valuador certificado o el catastro de tu municipio';
}
