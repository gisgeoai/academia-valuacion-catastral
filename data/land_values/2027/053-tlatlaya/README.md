# Valores de suelo 2027: TLATLAYA (código catastral 053)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 269-273 (las págs. 269 y 273 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 77 |
| Bandas de valor | 0 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan. Este municipio no tiene bandas de valor en el decreto: el archivo solo trae el encabezado.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - TLATLAYA: multi-zone area COD 021 in zonas 01, 04, 05, 10, 11, 16, 17, 18, 23, 24, 25 with identical attributes (p269 line 61 zona 01, p270 line 14 zona 04, p270 line 15 zona 05, p270 line 36 zona 10, p270 line 45 zona 11, p271 line 11 zona 16, p271 line 12 zona 17, p271 line 13 zona 18, p271 line 42 zona 23, p271 line 43 zona 24, p271 line 44 zona 25); criterio: pendiente de valuador certificado
  - TLATLAYA: multi-zone area COD 022 in zonas 06, 12 with identical attributes (p270 line 24 zona 06, p270 line 48 zona 12); criterio: pendiente de valuador certificado
  - TLATLAYA: multi-zone area COD 041 in zonas 09, 15 with identical attributes (p270 line 33 zona 09, p270 line 66 zona 15); criterio: pendiente de valuador certificado
  - TLATLAYA: multi-zone area COD 024 in zonas 14, 21 with identical attributes (p270 line 54 zona 14, p271 line 36 zona 21); criterio: pendiente de valuador certificado
  - TLATLAYA: multi-zone area COD 020 in zonas 19, 26, 27, 35, 36 with identical attributes (p271 line 16 zona 19, p271 line 47 zona 26, p271 line 48 zona 27, p272 line 11 zona 35, p272 line 12 zona 36); criterio: pendiente de valuador certificado
  - TLATLAYA: multi-zone area COD 017 in zonas 29, 30, 37, 38, 39, 40, 50 with identical attributes (p271 line 54 zona 29, p271 line 55 zona 30, p272 line 15 zona 37, p272 line 16 zona 38, p272 line 17 zona 39, p272 line 18 zona 40, p272 line 54 zona 50); criterio: pendiente de valuador certificado
  - TLATLAYA: multi-zone area COD 019 in zonas 31, 32, 41, 42 with identical attributes (p271 line 58 zona 31, p271 line 59 zona 32, p272 line 21 zona 41, p272 line 22 zona 42); criterio: pendiente de valuador certificado
  - TLATLAYA: multi-zone area COD 029 in zonas 33, 34, 44 with identical attributes (p271 line 62 zona 33, p271 line 63 zona 34, p272 line 32 zona 44); criterio: pendiente de valuador certificado
  - TLATLAYA: multi-zone area COD 038 in zonas 43, 51, 52, 53 with identical attributes (p272 line 25 zona 43, p272 line 57 zona 51, p272 line 58 zona 52, p272 line 59 zona 53); criterio: pendiente de valuador certificado
  - TLATLAYA: multi-zone area COD 014 in zonas 47, 48, 55 with identical attributes (p272 line 44 zona 47, p272 line 45 zona 48, p272 line 62 zona 55); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. En este municipio no hay bandas con COD repetido.

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 053
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
