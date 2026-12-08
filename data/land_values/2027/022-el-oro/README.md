# Valores de suelo 2027: EL ORO (código catastral 022)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 94-99 (las págs. 94 y 99 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 68 |
| Bandas de valor | 11 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - EL ORO: multi-zone area COD 002 in zonas 01, 02 with identical attributes (p94 line 63 zona 01, p95 line 29 zona 02); criterio: pendiente de valuador certificado
  - EL ORO: multi-zone area COD 004 in zonas 01, 02 with identical attributes (p95 line 16 zona 01, p95 line 32 zona 02); criterio: pendiente de valuador certificado
  - EL ORO: multi-zone area COD 005 in zonas 01, 05, 08 with identical attributes (p95 line 19 zona 01, p96 line 30 zona 05, p98 line 11 zona 08); criterio: pendiente de valuador certificado
  - EL ORO: multi-zone area COD 014 in zonas 01, 03 with identical attributes (p95 line 23 zona 01, p95 line 53 zona 03); criterio: pendiente de valuador certificado
  - EL ORO: multi-zone area COD 020 in zonas 01, 03, 05 with identical attributes (p95 line 26 zona 01, p96 line 11 zona 03, p96 line 42 zona 05); criterio: pendiente de valuador certificado
  - EL ORO: multi-zone area COD 015 in zonas 03, 05 with identical attributes (p95 line 56 zona 03, p96 line 33 zona 05); criterio: pendiente de valuador certificado
  - EL ORO: multi-zone area COD 018 in zonas 03, 05 with identical attributes (p95 line 62 zona 03, p96 line 39 zona 05); criterio: pendiente de valuador certificado
  - EL ORO: multi-zone area COD 007 in zonas 04, 08 with identical attributes (p96 line 14 zona 04, p98 line 15 zona 08); criterio: pendiente de valuador certificado
  - EL ORO: multi-zone area COD 024 in zonas 06, 09 with identical attributes (p96 line 46 zona 06, p98 line 59 zona 09); criterio: pendiente de valuador certificado
  - EL ORO: multi-zone area COD 042 in zonas 08, 09 with identical attributes (p98 line 25 zona 08, p99 line 11 zona 09); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. En este municipio no hay bandas con COD repetido.

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 022
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
