# Valores de suelo 2027: COATEPEC HARINAS (código catastral 059)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 293-297 (las págs. 293 y 297 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 68 |
| Bandas de valor | 7 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - COATEPEC HARINAS: multi-zone area COD 037 in zonas 01, 02, 03 with identical attributes (p294 line 14 zona 01, p294 line 15 zona 02, p294 line 34 zona 03); criterio: pendiente de valuador certificado
  - COATEPEC HARINAS: multi-zone area COD 031 in zonas 03, 07 with identical attributes (p294 line 25 zona 03, p295 line 29 zona 07); criterio: pendiente de valuador certificado
  - COATEPEC HARINAS: multi-zone area COD 032 in zonas 03, 07 with identical attributes (p294 line 28 zona 03, p295 line 32 zona 07); criterio: pendiente de valuador certificado
  - COATEPEC HARINAS: multi-zone area COD 033 in zonas 03, 04 with identical attributes (p294 line 31 zona 03, p294 line 50 zona 04); criterio: pendiente de valuador certificado
  - COATEPEC HARINAS: multi-zone area COD 041 in zonas 05, 08 with identical attributes (p295 line 14 zona 05, p295 line 38 zona 08); criterio: pendiente de valuador certificado
  - COATEPEC HARINAS: multi-zone area COD 053 in zonas 05, 09, 10, 14, 15 with identical attributes (p295 line 17 zona 05, p295 line 48 zona 09, p295 line 49 zona 10, p296 line 36 zona 14, p296 line 46 zona 15); criterio: pendiente de valuador certificado
  - COATEPEC HARINAS: multi-zone area COD 034 in zonas 06, 12, 13, 18, 19, 20 with identical attributes (p295 line 20 zona 06, p295 line 65 zona 12, p296 line 15 zona 13, p297 line 14 zona 18, p297 line 15 zona 19, p297 line 24 zona 20); criterio: pendiente de valuador certificado
  - COATEPEC HARINAS: multi-zone area COD 051 in zonas 09, 14 with identical attributes (p295 line 45 zona 09, p296 line 27 zona 14); criterio: pendiente de valuador certificado
  - COATEPEC HARINAS: multi-zone area COD 066 in zonas 10, 11 with identical attributes (p295 line 52 zona 10, p295 line 62 zona 11); criterio: pendiente de valuador certificado
  - COATEPEC HARINAS: multi-zone area COD 061 in zonas 11, 17 with identical attributes (p295 line 58 zona 11, p296 line 64 zona 17); criterio: pendiente de valuador certificado
  - COATEPEC HARINAS: multi-zone area COD 020 in zonas 20, 21, 22, 23 with identical attributes (p297 line 18 zona 20, p297 line 27 zona 21, p297 line 33 zona 22, p297 line 39 zona 23); criterio: pendiente de valuador certificado
  - COATEPEC HARINAS: multi-zone area COD 022 in zonas 20, 21, 22, 23 with identical attributes (p297 line 21 zona 20, p297 line 30 zona 21, p297 line 36 zona 22, p297 line 42 zona 23); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. En este municipio no hay bandas con COD repetido.

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 059
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
