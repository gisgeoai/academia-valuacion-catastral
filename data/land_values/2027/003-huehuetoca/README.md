# Valores de suelo 2027: HUEHUETOCA (código catastral 003)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 10-15 (las págs. 10 y 15 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 58 |
| Bandas de valor | 25 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - HUEHUETOCA: multi-zone area COD 001 in zonas 01, 02 with identical attributes (p10 line 17 zona 01, p11 line 21 zona 02); criterio: pendiente de valuador certificado
  - HUEHUETOCA: multi-zone area COD 004 in zonas 01, 07, 09 with identical attributes (p10 line 40 zona 01, p13 line 19 zona 07, p15 line 11 zona 09); criterio: pendiente de valuador certificado
  - HUEHUETOCA: multi-zone area COD 020 in zonas 01, 02, 03 with identical attributes (p10 line 59 zona 01, p11 line 36 zona 02, p12 line 12 zona 03); criterio: pendiente de valuador certificado
  - HUEHUETOCA: multi-zone area COD 038 in zonas 01, 02 with identical attributes (p11 line 12 zona 01, p11 line 53 zona 02); criterio: pendiente de valuador certificado
  - HUEHUETOCA: multi-zone area COD 008 in zonas 02, 03 with identical attributes (p11 line 24 zona 02, p11 line 63 zona 03); criterio: pendiente de valuador certificado
  - HUEHUETOCA: multi-zone area COD 045 in zonas 02, 03 with identical attributes (p11 line 56 zona 02, p12 line 27 zona 03); criterio: pendiente de valuador certificado
  - HUEHUETOCA: multi-zone area COD 036 in zonas 03, 09 with identical attributes (p12 line 18 zona 03, p15 line 29 zona 09); criterio: pendiente de valuador certificado
  - HUEHUETOCA: multi-zone area COD 046 in zonas 03, 08 with identical attributes (p12 line 30 zona 03, p14 line 36 zona 08); criterio: pendiente de valuador certificado
  - HUEHUETOCA: multi-zone area COD 039 in zonas 04, 07 with identical attributes (p12 line 59 zona 04, p13 line 31 zona 07); criterio: pendiente de valuador certificado
  - HUEHUETOCA: multi-zone area COD 057 in zonas 05, 06 with identical attributes (p13 line 11 zona 05, p13 line 12 zona 06); criterio: pendiente de valuador certificado
  - HUEHUETOCA: multi-zone area COD 041 in zonas 07, 08 with identical attributes (p13 line 34 zona 07, p14 line 30 zona 08); criterio: pendiente de valuador certificado
  - HUEHUETOCA: multi-zone area COD 009 in zonas 08, 09 with identical attributes (p13 line 59 zona 08, p15 line 18 zona 09); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. Repeticiones en este municipio:
  - HUEHUETOCA: band COD 302 repeated (same street, same value) in p10 line 49 zona 01, p13 line 23 zona 07, p15 line 15 zona 09; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - HUEHUETOCA: band COD 321 repeated (same street, same value) in p10 line 52 zona 01, p13 line 24 zona 07; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 4 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 003
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
