/**
 * Wording of «Lee la clave por partes», in es-MX: the six parts of the cadastral key (CFEM art. 179,
 * fr. I). Only municipality, zone and block are filled in: the parcel is fictitious, so its part and
 * the condominium ones stay blank and never carry a digit (CLAUDE.md rule 1). Owners:
 * ines-instruccional (pedagogy) and tere-textos (wording).
 */

export const CLAVE = {
  titulo: 'Lee la clave por partes',
  intro: 'La clave catastral tiene 16 caracteres. Abre cada parte.',
  cita: 'CFEM art. 179, fr. I',
  sinLlenar: 'sin llenar',
  cambiaDeManzana: 'Cambia de manzana',
  laDelCaso: '(la del caso)',
  cambio: 'Cambió la manzana. El municipio y la zona son los mismos.',
} as const;

export interface ParteDeLaClave {
  readonly id: 'municipio' | 'zona' | 'manzana' | 'predio' | 'edificio' | 'departamento';
  readonly nombre: string;
  readonly caracteres: number;
  /** Null when the part stays blank. */
  readonly digitos: string | null;
  readonly texto: string;
}

interface Ubicacion {
  readonly municipality_code: string;
  readonly municipality_name: string;
  readonly zone: string;
  readonly block: string;
}

export function partesDeLaClave(u: Ubicacion): readonly ParteDeLaClave[] {
  return [
    {
      id: 'municipio',
      nombre: 'Municipio',
      caracteres: 3,
      digitos: u.municipality_code,
      texto: `Indica el municipio. ${u.municipality_code} es ${u.municipality_name}.`,
    },
    {
      id: 'zona',
      nombre: 'Zona',
      caracteres: 2,
      digitos: u.zone,
      texto: 'Parte del municipio que agrupa manzanas para organizar el catastro.',
    },
    {
      id: 'manzana',
      nombre: 'Manzana',
      caracteres: 3,
      digitos: u.block,
      texto:
        'Terreno delimitado por calles u otros límites físicos, donde se ubican los predios. ' +
        'Con la zona y la manzana se busca el valor en la tabla.',
    },
    {
      id: 'predio',
      nombre: 'Predio',
      caracteres: 2,
      digitos: null,
      texto: 'Identifica el terreno dentro de su manzana. Aquí va vacío porque el predio es ficticio.',
    },
    {
      id: 'edificio',
      nombre: 'Edificio',
      caracteres: 2,
      digitos: null,
      texto: 'En un condominio, distingue el edificio. Aquí va vacío.',
    },
    {
      id: 'departamento',
      nombre: 'Departamento',
      caracteres: 4,
      digitos: null,
      texto: 'En un condominio, distingue cada unidad. Aquí va vacío.',
    },
  ];
}
