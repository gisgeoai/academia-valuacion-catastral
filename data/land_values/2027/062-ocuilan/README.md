# Valores de suelo 2027: OCUILAN (código catastral 062)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 307-313 (las págs. 307 y 313 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 94 |
| Bandas de valor | 12 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - OCUILAN: multi-zone area COD 004 in zonas 01, 06 with identical attributes (p307 line 66 zona 01, p309 line 47 zona 06); criterio: pendiente de valuador certificado
  - OCUILAN: multi-zone area COD 012 in zonas 01, 06 with identical attributes (p308 line 11 zona 01, p309 line 50 zona 06); criterio: pendiente de valuador certificado
  - OCUILAN: multi-zone area COD 054 in zonas 01, 05, 06 with identical attributes (p308 line 26 zona 01, p309 line 31 zona 05, p309 line 56 zona 06); criterio: pendiente de valuador certificado
  - OCUILAN: multi-zone area COD 013 in zonas 02, 06 with identical attributes (p308 line 35 zona 02, p309 line 53 zona 06); criterio: pendiente de valuador certificado
  - OCUILAN: multi-zone area COD 031 in zonas 02, 15 with identical attributes (p308 line 41 zona 02, p311 line 46 zona 15); criterio: pendiente de valuador certificado
  - OCUILAN: multi-zone area COD 033 in zonas 02, 14 with identical attributes (p308 line 44 zona 02, p311 line 26 zona 14); criterio: pendiente de valuador certificado
  - OCUILAN: multi-zone area COD 034 in zonas 02, 03 with identical attributes (p308 line 47 zona 02, p308 line 48 zona 03); criterio: pendiente de valuador certificado
  - OCUILAN: multi-zone area COD 039 in zonas 03, 04, 09 with identical attributes (p308 line 54 zona 03, p309 line 11 zona 04, p310 line 44 zona 09); criterio: pendiente de valuador certificado
  - OCUILAN: multi-zone area COD 049 in zonas 03, 04 with identical attributes (p308 line 57 zona 03, p309 line 20 zona 04); criterio: pendiente de valuador certificado
  - OCUILAN: multi-zone area COD 040 in zonas 04, 09, 10 with identical attributes (p309 line 14 zona 04, p310 line 47 zona 09, p310 line 53 zona 10); criterio: pendiente de valuador certificado
  - OCUILAN: multi-zone area COD 048 in zonas 04, 10 with identical attributes (p309 line 17 zona 04, p311 line 11 zona 10); criterio: pendiente de valuador certificado
  - OCUILAN: multi-zone area COD 052 in zonas 05, 11 with identical attributes (p309 line 24 zona 05, p311 line 14 zona 11); criterio: pendiente de valuador certificado
  - OCUILAN: multi-zone area COD 064 in zonas 05, 12, 36 with identical attributes (p309 line 34 zona 05, p311 line 17 zona 12, p313 line 20 zona 36); criterio: pendiente de valuador certificado
  - OCUILAN: multi-zone area COD 055 in zonas 06, 13 with identical attributes (p309 line 59 zona 06, p311 line 20 zona 13); criterio: pendiente de valuador certificado
  - OCUILAN: multi-zone area COD 057 in zonas 06, 14 with identical attributes (p309 line 62 zona 06, p311 line 29 zona 14); criterio: pendiente de valuador certificado
  - OCUILAN: multi-zone area COD 020 in zonas 07, 08 with identical attributes (p310 line 11 zona 07, p310 line 25 zona 08); criterio: pendiente de valuador certificado
  - OCUILAN: multi-zone area COD 024 in zonas 07, 08, 16 with identical attributes (p310 line 14 zona 07, p310 line 38 zona 08, p311 line 53 zona 16); criterio: pendiente de valuador certificado
  - OCUILAN: multi-zone area COD 041 in zonas 09, 17 with identical attributes (p310 line 50 zona 09, p311 line 62 zona 17); criterio: pendiente de valuador certificado
  - OCUILAN: multi-zone area COD 066 in zonas 22, 36 with identical attributes (p312 line 35 zona 22, p313 line 26 zona 36); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. En este municipio no hay bandas con COD repetido.

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 062
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
