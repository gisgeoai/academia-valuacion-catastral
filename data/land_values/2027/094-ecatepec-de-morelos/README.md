# Valores de suelo 2027: ECATEPEC DE MORELOS (código catastral 094)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 454-479 (las págs. 454 y 479 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 204 |
| Bandas de valor | 53 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - ECATEPEC DE MORELOS: multi-zone area COD 033 in zonas 01, 05, 10 with identical attributes (p455 line 11 zona 01, p458 line 62 zona 05, p462 line 11 zona 10); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 127 in zonas 01, 04, 05 with identical attributes (p455 line 48 zona 01, p458 line 31 zona 04, p459 line 34 zona 05); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 139 in zonas 01, 07 with identical attributes (p456 line 14 zona 01, p460 line 39 zona 07); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 077 in zonas 02, 12 with identical attributes (p456 line 46 zona 02, p463 line 17 zona 12); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 038 in zonas 03, 04, 18 with identical attributes (p456 line 60 zona 03, p458 line 18 zona 04, p467 line 53 zona 18); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 079 in zonas 03, 16 with identical attributes (p457 line 21 zona 03, p466 line 38 zona 16); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 012 in zonas 05, 20, 21, 24, 25, 26, 32, 35 with identical attributes (p458 line 38 zona 05, p469 line 20 zona 20, p469 line 64 zona 21, p472 line 47 zona 24, p472 line 48 zona 25, p473 line 25 zona 26, p475 line 62 zona 32, p477 line 15 zona 35); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 015 in zonas 05, 20 with identical attributes (p458 line 41 zona 05, p469 line 30 zona 20); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 020 in zonas 05, 06, 21 with identical attributes (p458 line 53 zona 05, p459 line 37 zona 06, p469 line 67 zona 21); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 050 in zonas 05, 20 with identical attributes (p458 line 65 zona 05, p469 line 37 zona 20); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 061 in zonas 05, 20 with identical attributes (p459 line 15 zona 05, p469 line 44 zona 20); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 192 in zonas 06, 07, 08, 21, 26, 28 with identical attributes (p459 line 50 zona 06, p460 line 48 zona 07, p461 line 17 zona 08, p470 line 50 zona 21, p473 line 52 zona 26, p474 line 37 zona 28); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 035 in zonas 08, 09 with identical attributes (p460 line 51 zona 08, p461 line 26 zona 09); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 046 in zonas 12, 13, 16 with identical attributes (p462 line 66 zona 12, p464 line 11 zona 13, p466 line 35 zona 16); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 094 in zonas 12, 13 with identical attributes (p463 line 31 zona 12, p464 line 47 zona 13); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 093 in zonas 13, 16 with identical attributes (p464 line 27 zona 13, p467 line 20 zona 16); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 011 in zonas 18, 19 with identical attributes (p467 line 33 zona 18, p468 line 54 zona 19); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 016 in zonas 19, 20 with identical attributes (p468 line 57 zona 19, p469 line 33 zona 20); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 004 in zonas 23, 30, 31, 34 with identical attributes (p471 line 29 zona 23, p474 line 40 zona 30, p475 line 35 zona 31, p476 line 30 zona 34); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 014 in zonas 25, 26 with identical attributes (p472 line 51 zona 25, p473 line 28 zona 26); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 044 in zonas 25, 28 with identical attributes (p472 line 56 zona 25, p473 line 55 zona 28); criterio: pendiente de valuador certificado
  - ECATEPEC DE MORELOS: multi-zone area COD 142 in zonas 25, 32 with identical attributes (p472 line 59 zona 25, p476 line 19 zona 32); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. Repeticiones en este municipio:
  - ECATEPEC DE MORELOS: band COD 338 repeated (same street, same value) in p457 line 36 zona 03, p467 line 12 zona 16; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - ECATEPEC DE MORELOS: band COD 313 repeated (same street, same value) in p459 line 12 zona 05, p469 line 41 zona 20; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - ECATEPEC DE MORELOS: band COD 312 repeated (same street, same value) in p459 line 24 zona 05, p469 line 48 zona 20; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - ECATEPEC DE MORELOS: band COD 305 repeated (same street, same value) in p469 line 26 zona 20, p476 line 13 zona 32; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - ECATEPEC DE MORELOS: band COD 327 repeated (same street, same value) in p471 line 50 zona 23, p474 line 47 zona 30; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - ECATEPEC DE MORELOS: band COD 304 repeated (same street, same value) in p476 line 12 zona 32, p477 line 19 zona 35; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 094
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
