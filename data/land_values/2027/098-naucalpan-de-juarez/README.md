# Valores de suelo 2027: NAUCALPAN DE JUAREZ (código catastral 098)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 493-509 (las págs. 493 y 509 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 157 |
| Bandas de valor | 82 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - NAUCALPAN DE JUAREZ: multi-zone area COD 004 in zonas 01, 03, 05 with identical attributes (p493 line 43 zona 01, p495 line 53 zona 03, p498 line 43 zona 05); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 009 in zonas 01, 05 with identical attributes (p494 line 11 zona 01, p498 line 46 zona 05); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 011 in zonas 01, 07 with identical attributes (p494 line 14 zona 01, p502 line 11 zona 07); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 014 in zonas 01, 07 with identical attributes (p494 line 29 zona 01, p502 line 24 zona 07); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 019 in zonas 01, 08 with identical attributes (p494 line 38 zona 01, p504 line 55 zona 08); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 003 in zonas 03, 04 with identical attributes (p495 line 50 zona 03, p497 line 17 zona 04); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 005 in zonas 03, 04 with identical attributes (p495 line 56 zona 03, p497 line 26 zona 04); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 015 in zonas 03, 04, 09 with identical attributes (p496 line 11 zona 03, p497 line 54 zona 04, p506 line 22 zona 09); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 008 in zonas 04, 09, 18 with identical attributes (p497 line 44 zona 04, p506 line 15 zona 09, p509 line 28 zona 18); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 026 in zonas 04, 09, 10 with identical attributes (p497 line 57 zona 04, p507 line 11 zona 09, p507 line 20 zona 10); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 028 in zonas 04, 18 with identical attributes (p497 line 61 zona 04, p509 line 34 zona 18); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 097 in zonas 04, 05, 10, 18 with identical attributes (p498 line 14 zona 04, p500 line 22 zona 05, p507 line 34 zona 10, p509 line 38 zona 18); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 080 in zonas 05, 07 with identical attributes (p499 line 42 zona 05, p503 line 39 zona 07); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 086 in zonas 05, 07 with identical attributes (p499 line 49 zona 05, p503 line 65 zona 07); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 106 in zonas 05, 06 with identical attributes (p500 line 29 zona 05, p501 line 17 zona 06); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 045 in zonas 06, 07 with identical attributes (p500 line 44 zona 06, p502 line 56 zona 07); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 124 in zonas 06, 13 with identical attributes (p501 line 30 zona 06, p508 line 58 zona 13); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 125 in zonas 06, 13 with identical attributes (p501 line 33 zona 06, p508 line 61 zona 13); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 126 in zonas 06, 13 with identical attributes (p501 line 36 zona 06, p508 line 64 zona 13); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 127 in zonas 06, 13 with identical attributes (p501 line 39 zona 06, p509 line 11 zona 13); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 132 in zonas 06, 13 with identical attributes (p501 line 56 zona 06, p509 line 14 zona 13); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 012 in zonas 07, 13 with identical attributes (p502 line 14 zona 07, p508 line 39 zona 13); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 048 in zonas 07, 08 with identical attributes (p502 line 67 zona 07, p504 line 58 zona 08); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 065 in zonas 10, 11, 13 with identical attributes (p507 line 31 zona 10, p508 line 18 zona 11, p508 line 42 zona 13); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 122 in zonas 10, 12, 13 with identical attributes (p507 line 56 zona 10, p508 line 28 zona 12, p508 line 51 zona 13); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 117 in zonas 11, 12, 13 with identical attributes (p508 line 23 zona 11, p508 line 24 zona 12, p508 line 48 zona 13); criterio: pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: multi-zone area COD 123 in zonas 12, 13 with identical attributes (p508 line 31 zona 12, p508 line 54 zona 13); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. Repeticiones en este municipio:
  - NAUCALPAN DE JUAREZ: band COD 302 repeated (same street, same value) in p494 line 33 zona 01, p502 line 28 zona 07; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: band COD 311 repeated (same street, same value) in p494 line 34 zona 01, p502 line 29 zona 07; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - NAUCALPAN DE JUAREZ: band COD 338 repeated (same street, same value) in p495 line 67 zona 03, p497 line 33 zona 04; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 098
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
