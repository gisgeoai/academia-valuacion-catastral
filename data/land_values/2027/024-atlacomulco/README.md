# Valores de suelo 2027: ATLACOMULCO (código catastral 024)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 106-114 (la pág. 114 cambia de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 130 |
| Bandas de valor | 25 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - ATLACOMULCO: multi-zone area COD 010 in zonas 01, 02 with identical attributes (p107 line 23 zona 01, p109 line 11 zona 02); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 016 in zonas 01, 02 with identical attributes (p107 line 53 zona 01, p109 line 15 zona 02); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 027 in zonas 01, 07 with identical attributes (p108 line 25 zona 01, p111 line 24 zona 07); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 108 in zonas 01, 15 with identical attributes (p108 line 53 zona 01, p114 line 38 zona 15); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 039 in zonas 02, 15 with identical attributes (p109 line 27 zona 02, p114 line 11 zona 15); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 040 in zonas 02, 15 with identical attributes (p109 line 30 zona 02, p114 line 14 zona 15); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 109 in zonas 02, 15 with identical attributes (p109 line 53 zona 02, p114 line 42 zona 15); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 026 in zonas 03, 07 with identical attributes (p110 line 11 zona 03, p111 line 20 zona 07); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 063 in zonas 03, 04, 06 with identical attributes (p110 line 20 zona 03, p110 line 34 zona 04, p110 line 46 zona 06); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 065 in zonas 05, 06 with identical attributes (p110 line 40 zona 05, p110 line 49 zona 06); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 069 in zonas 06, 08 with identical attributes (p110 line 55 zona 06, p111 line 44 zona 08); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 080 in zonas 07, 08 with identical attributes (p111 line 27 zona 07, p111 line 59 zona 08); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 082 in zonas 07, 09 with identical attributes (p111 line 34 zona 07, p111 line 63 zona 09); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 084 in zonas 09, 15 with identical attributes (p112 line 14 zona 09, p114 line 17 zona 15); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 087 in zonas 10, 11 with identical attributes (p112 line 26 zona 10, p112 line 49 zona 11); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 093 in zonas 10, 11, 14 with identical attributes (p112 line 29 zona 10, p113 line 11 zona 11, p113 line 49 zona 14); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 094 in zonas 10, 15 with identical attributes (p112 line 32 zona 10, p114 line 23 zona 15); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 090 in zonas 11, 12 with identical attributes (p112 line 58 zona 11, p113 line 18 zona 12); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 095 in zonas 12, 13, 14 with identical attributes (p113 line 21 zona 12, p113 line 35 zona 13, p113 line 52 zona 14); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 099 in zonas 12, 13, 14, 15 with identical attributes (p113 line 29 zona 12, p113 line 43 zona 13, p113 line 59 zona 14, p114 line 29 zona 15); criterio: pendiente de valuador certificado
  - ATLACOMULCO: multi-zone area COD 096 in zonas 14, 15 with identical attributes (p113 line 55 zona 14, p114 line 26 zona 15); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. En este municipio no hay bandas con COD repetido.

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 024
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
