/** Text alternative of the block sketch (WCAG 1.1.1), one per state: the first gives no answer away. */

import type { Calle } from '../../components/simulador/calles.ts';
import type { CasoSimulador } from '../../lib/casos.ts';
import { CROQUIS, DESCRIPCION_POSICION } from './croquis.ts';

const lista = new Intl.ListFormat('es-MX', { type: 'conjunction' });

export function descripcionAntes({ location: u, sketch }: CasoSimulador): string {
  const acceso = u.main_access_street === null ? '' : ` El acceso principal da a ${u.main_access_street}.`;
  return `${DESCRIPCION_POSICION[sketch.position]} La manzana del caso es ${u.municipality_code} ${u.zone} ${u.block}.${acceso}`;
}

export function descripcionDespues(caso: CasoSimulador, calles: readonly Calle[]): string {
  const { area } = caso.locate;
  const antes = descripcionAntes(caso);
  if (area === null) return `${antes} ${CROQUIS.fueraDeTabla}`;
  const otras = caso.sketch.surrounding_blocks;
  return [
    antes,
    `Está en el área homogénea ${area.code}, tipo ${area.kind}.`,
    ...calles
      .filter((c) => c.bandas.length > 0)
      .map((c) => `En ${c.nombre} hay banda de valor: ${lista.format(c.bandas.map((b) => b.code))}.`),
    otras.length === 0 ? CROQUIS.areaDeUnaManzana : `Otras manzanas de la misma área: ${lista.format(otras)}.`,
  ].join(' ');
}
