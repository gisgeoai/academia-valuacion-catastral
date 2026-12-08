import { describe, expect, it } from 'vitest';

import {
  leerAreasPublicadas,
  leerBandasPublicadas,
  leerValoresConstruccion,
} from '../src/adaptadores/csv-tablas.ts';

// Public figures of the Decreto 386 (Gaceta del Gobierno, 2-dic-2026), page 3, as the pipeline
// writes them in data/land_values/2027/001-cuautitlan/. The first area is the control record of the
// validation protocol (section 5): Cuautitlán, zone 01, COD 004, H 3, 7 × 15 = 105, $3,263.00/m².
const SHA = '98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292';

const CABECERA_AREAS =
  'municipality_code,zone,cod,area_type,blocks,frontage_m,depth_m,lot_area_m2,value_per_m2,source_page,source_line,spill,pdf_sha256';
const AREA_004 =
  '001,01,004,H3,019|022|023|024|025|026|029|030|032|033|350|351|352|353|355|356|357|358|359|360|361|362|363|364|365|366|367|368|369|370|371|372|373|374|375,7,15,105,3263.00,3,8,,' +
  SHA;
const AREA_005 = `001,01,005,H4,020|034|341|342|343|344,10,25,250,3010.00,3,12,,${SHA}`;

const CABECERA_BANDAS =
  'municipality_code,zone,street_name,cod,blocks,value_per_m2,source_page,source_line,spill,pdf_sha256';
const BANDA_306 = `001,01,AVENIDA DE LOS FRESNOS,306,028|037|040|054|056|057|062|065,3411.00,3,21,,${SHA}`;

function csv(cabecera: string, ...filas: readonly string[]): string {
  return [cabecera, ...filas].join('\n') + '\n';
}

describe('leerAreasPublicadas', () => {
  it('reads the control record of the protocol', () => {
    const areas = leerAreasPublicadas(csv(CABECERA_AREAS, AREA_004, AREA_005), 2027);

    expect(areas).toHaveLength(2);
    expect(areas[0]).toMatchObject({
      municipio: '001',
      ejercicio: 2027,
      zona: '01',
      codigo: '004',
      tipo: 'H3',
      frenteBaseM: '7',
      fondoBaseM: '15',
      areaBaseM2: '105',
      valorUnitarioM2: '3263.00',
      fuente: { pagina: 3, linea: 8, pdfSha256: SHA },
    });
    expect(areas[0]?.manzanas).toHaveLength(35);
    expect(areas[0]?.manzanas.at(0)).toBe('019');
    expect(areas[0]?.manzanas.at(-1)).toBe('375');
    expect(areas[1]?.codigo).toBe('005');
  });

  it('takes the fiscal year from the caller, because the file does not carry it', () => {
    expect(leerAreasPublicadas(csv(CABECERA_AREAS, AREA_004), 2028)[0]?.ejercicio).toBe(2028);
  });

  it('reads a file with only its header', () => {
    expect(leerAreasPublicadas(`${CABECERA_AREAS}\n`, 2027)).toEqual([]);
  });

  it('accepts CRLF line endings and no trailing newline', () => {
    const texto = `${CABECERA_AREAS}\r\n${AREA_004}`;

    expect(leerAreasPublicadas(texto, 2027)[0]?.codigo).toBe('004');
  });

  it('does not care about the order of the columns, or about columns it does not use', () => {
    const texto = csv('cod,zone,municipality_code,area_type,blocks,frontage_m,depth_m,lot_area_m2,value_per_m2,source_page', '004,01,001,H3,019|022,7,15,105,3263.00,3');

    expect(leerAreasPublicadas(texto, 2027)[0]).toMatchObject({
      codigo: '004',
      municipio: '001',
      fuente: { pagina: 3 },
    });
  });

  it('reads a quoted field with a comma and an escaped quote', () => {
    const texto = csv(
      'municipality_code,zone,cod,area_type,blocks,frontage_m,depth_m,lot_area_m2,value_per_m2,source_page',
      '001,01,004,"H3, ""alta""",019,7,15,105,3263.00,3',
    );

    expect(leerAreasPublicadas(texto, 2027)[0]?.tipo).toBe('H3, "alta"');
  });

  it('skips a blank row inside the file', () => {
    const texto = `${CABECERA_AREAS}\n\n${AREA_004}\n\n`;

    expect(leerAreasPublicadas(texto, 2027)).toHaveLength(1);
  });

  it('refuses an empty file', () => {
    expect(() => leerAreasPublicadas('', 2027)).toThrow(/header/);
  });

  it('refuses a list of blocks that is only separators', () => {
    const roto = `001,01,004,H3,| |,7,15,105,3263.00,3,8,,${SHA}`;

    expect(() => leerAreasPublicadas(csv(CABECERA_AREAS, roto), 2027)).toThrow(/blocks/);
  });

  it('refuses a file without one of the columns it needs', () => {
    const texto = csv(
      'municipality_code,zone,cod,area_type,blocks,frontage_m,depth_m,lot_area_m2,source_page',
      '001,01,004,H3,019,7,15,105,3',
    );

    expect(() => leerAreasPublicadas(texto, 2027)).toThrow(/value_per_m2/);
  });

  it('refuses a row with a different number of fields than the header', () => {
    expect(() => leerAreasPublicadas(csv(CABECERA_AREAS, '001,01,004'), 2027)).toThrow(/row 2/);
  });

  it('refuses a figure that is not a plain decimal, and says where it is', () => {
    const roto = AREA_005.replace('3010.00', '3.010.00');

    expect(() => leerAreasPublicadas(csv(CABECERA_AREAS, roto), 2027)).toThrow(/row 2/);
  });

  it('refuses a row with no blocks: a published area always lists one', () => {
    const roto = `001,01,004,H3,,7,15,105,3263.00,3,8,,${SHA}`;

    expect(() => leerAreasPublicadas(csv(CABECERA_AREAS, roto), 2027)).toThrow(/blocks/);
  });

  it('refuses a page that is not a positive whole number', () => {
    const roto = AREA_005.replace(',3,12,', ',0,12,');

    expect(() => leerAreasPublicadas(csv(CABECERA_AREAS, roto), 2027)).toThrow(/source_page/);
  });
});

describe('leerBandasPublicadas', () => {
  it('reads a band with its street as published', () => {
    const bandas = leerBandasPublicadas(csv(CABECERA_BANDAS, BANDA_306), 2027);

    expect(bandas).toHaveLength(1);
    expect(bandas[0]).toMatchObject({
      municipio: '001',
      ejercicio: 2027,
      zona: '01',
      codigo: '306',
      calle: 'AVENIDA DE LOS FRESNOS',
      valorUnitarioM2: '3411.00',
      fuente: { pagina: 3, linea: 21, pdfSha256: SHA },
    });
    expect(bandas[0]?.manzanas).toEqual(['028', '037', '040', '054', '056', '057', '062', '065']);
  });

  it('reads the header-only file of a municipality with no bands', () => {
    expect(leerBandasPublicadas(`${CABECERA_BANDAS}\n`, 2027)).toEqual([]);
  });

  it('keeps a street name the decree printed truncated or with a broken letter', () => {
    const texto = csv(
      CABECERA_BANDAS,
      `085,05,AVENIDA FERROCARRIL CANAL DE LA COMPAÃ,361,172,2000.00,615,4,,${SHA}`,
    );

    expect(leerBandasPublicadas(texto, 2027)[0]?.calle).toBe(
      'AVENIDA FERROCARRIL CANAL DE LA COMPAÃ',
    );
  });

  it('refuses a band with no street', () => {
    const texto = csv(CABECERA_BANDAS, `001,01,,306,028,3411.00,3,21,,${SHA}`);

    expect(() => leerBandasPublicadas(texto, 2027)).toThrow(/street_name/);
  });
});

// Public figures of the Decreto 386, págs. 722–724, as data/catalogs/2027/ holds them.
const CABECERA_CONSTRUCCION = 'code,category,unit,value_2027,source_page';

describe('leerValoresConstruccion', () => {
  it('reads a typology with its category, its unit and its page', () => {
    const valores = leerValoresConstruccion(
      csv(CABECERA_CONSTRUCCION, 'HA1,BAJA,M2,1475.00,722', 'IK3,ALTA (Elevado concreto),M3,16789.00,723'),
      2027,
    );

    expect(valores).toHaveLength(2);
    expect(valores[0]).toEqual({
      ejercicio: 2027,
      tipologia: 'HA1',
      categoria: 'BAJA',
      unidad: 'M2',
      valorUnitario: '1475.00',
      fuente: { pagina: 722 },
    });
    expect(valores[1]?.categoria).toBe('ALTA (Elevado concreto)');
    expect(valores[1]?.unidad).toBe('M3');
  });

  it('reads the value from the column that carries the fiscal year', () => {
    const texto = csv('code,category,unit,value_2028,source_page', 'HA1,BAJA,M2,1600.00,722');

    expect(leerValoresConstruccion(texto, 2028)[0]?.valorUnitario).toBe('1600.00');
    expect(() => leerValoresConstruccion(texto, 2027)).toThrow(/value_2027/);
  });

  it('refuses a unit of measurement the table does not publish', () => {
    const texto = csv(CABECERA_CONSTRUCCION, 'HA1,BAJA,HA,1475.00,722');

    expect(() => leerValoresConstruccion(texto, 2027)).toThrow(/M2, ML, M3, KG, TON/);
  });

  it('refuses a typology with no code or no category', () => {
    expect(() =>
      leerValoresConstruccion(csv(CABECERA_CONSTRUCCION, ',BAJA,M2,1475.00,722'), 2027),
    ).toThrow(/code/);
    expect(() =>
      leerValoresConstruccion(csv(CABECERA_CONSTRUCCION, 'HA1,,M2,1475.00,722'), 2027),
    ).toThrow(/category/);
  });
});
