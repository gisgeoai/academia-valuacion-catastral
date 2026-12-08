# Valores de suelo 2027: VALLE DE BRAVO (código catastral 107)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 637-647 (las págs. 637 y 647 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 162 |
| Bandas de valor | 27 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - VALLE DE BRAVO: multi-zone area COD 060 in zonas 01, 04 with identical attributes (p639 line 55 zona 01, p641 line 55 zona 04); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 100 in zonas 01, 08 with identical attributes (p639 line 61 zona 01, p643 line 39 zona 08); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 214 in zonas 01, 08 with identical attributes (p640 line 14 zona 01, p643 line 54 zona 08); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 192 in zonas 02, 14 with identical attributes (p640 line 17 zona 02, p644 line 41 zona 14); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 034 in zonas 03, 05 with identical attributes (p640 line 23 zona 03, p642 line 26 zona 05); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 065 in zonas 03, 16, 21 with identical attributes (p640 line 32 zona 03, p644 line 50 zona 16, p645 line 20 zona 21); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 072 in zonas 04, 12 with identical attributes (p641 line 67 zona 04, p644 line 26 zona 12); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 081 in zonas 04, 08 with identical attributes (p642 line 11 zona 04, p643 line 29 zona 08); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 077 in zonas 05, 06 with identical attributes (p642 line 35 zona 05, p642 line 54 zona 06); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 080 in zonas 05, 06 with identical attributes (p642 line 38 zona 05, p642 line 57 zona 06); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 103 in zonas 05, 16 with identical attributes (p642 line 44 zona 05, p644 line 56 zona 16); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 094 in zonas 08, 09 with identical attributes (p643 line 36 zona 08, p643 line 57 zona 09); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 119 in zonas 08, 10 with identical attributes (p643 line 42 zona 08, p644 line 11 zona 10); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 124 in zonas 08, 09 with identical attributes (p643 line 45 zona 08, p643 line 62 zona 09); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 175 in zonas 13, 18, 19, 20 with identical attributes (p644 line 35 zona 13, p644 line 63 zona 18, p644 line 64 zona 19, p645 line 14 zona 20); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 085 in zonas 14, 52 with identical attributes (p644 line 38 zona 14, p647 line 14 zona 52); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 108 in zonas 23, 27, 28 with identical attributes (p645 line 38 zona 23, p646 line 14 zona 27, p646 line 29 zona 28); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 090 in zonas 24, 29 with identical attributes (p645 line 47 zona 24, p646 line 38 zona 29); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 102 in zonas 24, 28, 29 with identical attributes (p645 line 50 zona 24, p646 line 23 zona 28, p646 line 45 zona 29); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 170 in zonas 25, 26 with identical attributes (p645 line 56 zona 25, p645 line 62 zona 26); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 107 in zonas 27, 28 with identical attributes (p646 line 11 zona 27, p646 line 26 zona 28); criterio: pendiente de valuador certificado
  - VALLE DE BRAVO: multi-zone area COD 088 in zonas 28, 29 with identical attributes (p646 line 20 zona 28, p646 line 35 zona 29); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. En este municipio no hay bandas con COD repetido.

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 107
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
