# Valores de suelo 2027: VILLA GUERRERO (código catastral 064)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 316-321 (la pág. 316 cambia de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 75 |
| Bandas de valor | 8 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - VILLA GUERRERO: multi-zone area COD 005 in zonas 01, 02 with identical attributes (p317 line 23 zona 01, p317 line 38 zona 02); criterio: pendiente de valuador certificado
  - VILLA GUERRERO: multi-zone area COD 012 in zonas 01, 02 with identical attributes (p317 line 26 zona 01, p317 line 48 zona 02); criterio: pendiente de valuador certificado
  - VILLA GUERRERO: multi-zone area COD 052 in zonas 01, 02, 04 with identical attributes (p317 line 29 zona 01, p317 line 62 zona 02, p318 line 28 zona 04); criterio: pendiente de valuador certificado
  - VILLA GUERRERO: multi-zone area COD 054 in zonas 01, 02 with identical attributes (p317 line 32 zona 01, p317 line 65 zona 02); criterio: pendiente de valuador certificado
  - VILLA GUERRERO: multi-zone area COD 028 in zonas 02, 07 with identical attributes (p317 line 51 zona 02, p319 line 16 zona 07); criterio: pendiente de valuador certificado
  - VILLA GUERRERO: multi-zone area COD 043 in zonas 03, 07, 18 with identical attributes (p318 line 11 zona 03, p319 line 19 zona 07, p321 line 43 zona 18); criterio: pendiente de valuador certificado
  - VILLA GUERRERO: multi-zone area COD 046 in zonas 03, 07, 18 with identical attributes (p318 line 14 zona 03, p319 line 32 zona 07, p321 line 46 zona 18); criterio: pendiente de valuador certificado
  - VILLA GUERRERO: multi-zone area COD 050 in zonas 03, 04, 06 with identical attributes (p318 line 24 zona 03, p318 line 25 zona 04, p318 line 59 zona 06); criterio: pendiente de valuador certificado
  - VILLA GUERRERO: multi-zone area COD 082 in zonas 04, 05, 14 with identical attributes (p318 line 33 zona 04, p318 line 44 zona 05, p321 line 11 zona 14); criterio: pendiente de valuador certificado
  - VILLA GUERRERO: multi-zone area COD 088 in zonas 05, 14 with identical attributes (p318 line 51 zona 05, p321 line 18 zona 14); criterio: pendiente de valuador certificado
  - VILLA GUERRERO: multi-zone area COD 078 in zonas 06, 08, 10, 11, 13, 14, 16, 17, 19 with identical attributes (p318 line 62 zona 06, p319 line 41 zona 08, p320 line 25 zona 10, p320 line 40 zona 11, p320 line 54 zona 13, p320 line 63 zona 14, p321 line 31 zona 16, p321 line 32 zona 17, p321 line 49 zona 19); criterio: pendiente de valuador certificado
  - VILLA GUERRERO: multi-zone area COD 060 in zonas 08, 09, 11, 12 with identical attributes (p319 line 38 zona 08, p320 line 11 zona 09, p320 line 28 zona 11, p320 line 43 zona 12); criterio: pendiente de valuador certificado
  - VILLA GUERRERO: multi-zone area COD 070 in zonas 10, 12, 15 with identical attributes (p320 line 17 zona 10, p320 line 51 zona 12, p321 line 28 zona 15); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. En este municipio no hay bandas con COD repetido.

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 064
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
