# Valores de suelo 2027: CUAUTITLAN IZCALLI (código catastral 121)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 694-706 (las págs. 694 y 706 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 107 |
| Bandas de valor | 40 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - CUAUTITLAN IZCALLI: multi-zone area COD 001 in zonas 01, 03 with identical attributes (p694 line 43 zona 01, p695 line 52 zona 03); criterio: pendiente de valuador certificado
  - CUAUTITLAN IZCALLI: multi-zone area COD 004 in zonas 01, 08 with identical attributes (p694 line 61 zona 01, p698 line 55 zona 08); criterio: pendiente de valuador certificado
  - CUAUTITLAN IZCALLI: multi-zone area COD 011 in zonas 03, 12 with identical attributes (p696 line 30 zona 03, p702 line 23 zona 12); criterio: pendiente de valuador certificado
  - CUAUTITLAN IZCALLI: multi-zone area COD 018 in zonas 03, 04, 06 with identical attributes (p696 line 62 zona 03, p697 line 14 zona 04, p697 line 61 zona 06); criterio: pendiente de valuador certificado
  - CUAUTITLAN IZCALLI: multi-zone area COD 135 in zonas 03, 04 with identical attributes (p696 line 65 zona 03, p697 line 26 zona 04); criterio: pendiente de valuador certificado
  - CUAUTITLAN IZCALLI: multi-zone area COD 044 in zonas 04, 10 with identical attributes (p697 line 23 zona 04, p700 line 64 zona 10); criterio: pendiente de valuador certificado
  - CUAUTITLAN IZCALLI: multi-zone area COD 143 in zonas 05, 08 with identical attributes (p697 line 43 zona 05, p700 line 11 zona 08); criterio: pendiente de valuador certificado
  - CUAUTITLAN IZCALLI: multi-zone area COD 040 in zonas 06, 07, 09, 14 with identical attributes (p698 line 29 zona 06, p698 line 43 zona 07, p700 line 40 zona 09, p704 line 42 zona 14); criterio: pendiente de valuador certificado
  - CUAUTITLAN IZCALLI: multi-zone area COD 024 in zonas 08, 10 with identical attributes (p699 line 35 zona 08, p700 line 61 zona 10); criterio: pendiente de valuador certificado
  - CUAUTITLAN IZCALLI: multi-zone area COD 147 in zonas 08, 11 with identical attributes (p700 line 18 zona 08, p702 line 14 zona 11); criterio: pendiente de valuador certificado
  - CUAUTITLAN IZCALLI: multi-zone area COD 065 in zonas 10, 11 with identical attributes (p701 line 11 zona 10, p702 line 11 zona 11); criterio: pendiente de valuador certificado
  - CUAUTITLAN IZCALLI: multi-zone area COD 148 in zonas 10, 11 with identical attributes (p701 line 25 zona 10, p702 line 17 zona 11); criterio: pendiente de valuador certificado
  - CUAUTITLAN IZCALLI: multi-zone area COD 029 in zonas 12, 19 with identical attributes (p702 line 46 zona 12, p705 line 35 zona 19); criterio: pendiente de valuador certificado
  - CUAUTITLAN IZCALLI: multi-zone area COD 052 in zonas 12, 13 with identical attributes (p702 line 50 zona 12, p703 line 36 zona 13); criterio: pendiente de valuador certificado
  - CUAUTITLAN IZCALLI: multi-zone area COD 137 in zonas 12, 19 with identical attributes (p702 line 58 zona 12, p705 line 64 zona 19); criterio: pendiente de valuador certificado
  - CUAUTITLAN IZCALLI: multi-zone area COD 049 in zonas 13, 14, 19 with identical attributes (p703 line 11 zona 13, p704 line 45 zona 14, p705 line 53 zona 19); criterio: pendiente de valuador certificado
  - CUAUTITLAN IZCALLI: multi-zone area COD 112 in zonas 14, 19 with identical attributes (p705 line 15 zona 14, p705 line 56 zona 19); criterio: pendiente de valuador certificado
  - CUAUTITLAN IZCALLI: multi-zone area COD 028 in zonas 19, 20 with identical attributes (p705 line 32 zona 19, p706 line 14 zona 20); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. En este municipio no hay bandas con COD repetido.

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 121
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
