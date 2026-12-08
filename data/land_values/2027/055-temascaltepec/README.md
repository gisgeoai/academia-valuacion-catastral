# Valores de suelo 2027: TEMASCALTEPEC (código catastral 055)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 275-278 (la pág. 278 cambia de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 69 |
| Bandas de valor | 1 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - TEMASCALTEPEC: multi-zone area COD 004 in zonas 01, 02, 06 with identical attributes (p275 line 21 zona 01, p275 line 37 zona 02, p275 line 55 zona 06); criterio: pendiente de valuador certificado
  - TEMASCALTEPEC: multi-zone area COD 007 in zonas 01, 02 with identical attributes (p275 line 24 zona 01, p275 line 40 zona 02); criterio: pendiente de valuador certificado
  - TEMASCALTEPEC: multi-zone area COD 022 in zonas 01, 07, 11, 12 with identical attributes (p275 line 34 zona 01, p275 line 64 zona 07, p276 line 29 zona 11, p276 line 30 zona 12); criterio: pendiente de valuador certificado
  - TEMASCALTEPEC: multi-zone area COD 012 in zonas 03, 13, 19, 20, 23 with identical attributes (p275 line 46 zona 03, p276 line 33 zona 13, p277 line 23 zona 19, p277 line 24 zona 20, p277 line 34 zona 23); criterio: pendiente de valuador certificado
  - TEMASCALTEPEC: multi-zone area COD 015 in zonas 04, 14 with identical attributes (p275 line 49 zona 04, p276 line 36 zona 14); criterio: pendiente de valuador certificado
  - TEMASCALTEPEC: multi-zone area COD 017 in zonas 05, 08 with identical attributes (p275 line 52 zona 05, p276 line 11 zona 08); criterio: pendiente de valuador certificado
  - TEMASCALTEPEC: multi-zone area COD 019 in zonas 10, 16 with identical attributes (p276 line 20 zona 10, p276 line 58 zona 16); criterio: pendiente de valuador certificado
  - TEMASCALTEPEC: multi-zone area COD 023 in zonas 10, 16, 21, 22 with identical attributes (p276 line 23 zona 10, p276 line 61 zona 16, p277 line 27 zona 21, p277 line 28 zona 22); criterio: pendiente de valuador certificado
  - TEMASCALTEPEC: multi-zone area COD 036 in zonas 10, 16 with identical attributes (p276 line 26 zona 10, p277 line 11 zona 16); criterio: pendiente de valuador certificado
  - TEMASCALTEPEC: multi-zone area COD 025 in zonas 15, 27, 28, 29, 30, 31 with identical attributes (p276 line 39 zona 15, p277 line 53 zona 27, p277 line 54 zona 28, p277 line 55 zona 29, p277 line 56 zona 30, p277 line 57 zona 31); criterio: pendiente de valuador certificado
  - TEMASCALTEPEC: multi-zone area COD 034 in zonas 15, 16 with identical attributes (p276 line 45 zona 15, p276 line 64 zona 16); criterio: pendiente de valuador certificado
  - TEMASCALTEPEC: multi-zone area COD 011 in zonas 23, 33, 34 with identical attributes (p277 line 31 zona 23, p277 line 63 zona 33, p277 line 64 zona 34); criterio: pendiente de valuador certificado
  - TEMASCALTEPEC: multi-zone area COD 013 in zonas 24, 34, 36 with identical attributes (p277 line 37 zona 24, p278 line 11 zona 34, p278 line 18 zona 36); criterio: pendiente de valuador certificado
  - TEMASCALTEPEC: multi-zone area COD 014 in zonas 24, 36 with identical attributes (p277 line 40 zona 24, p278 line 21 zona 36); criterio: pendiente de valuador certificado
  - TEMASCALTEPEC: multi-zone area COD 024 in zonas 25, 26, 38 with identical attributes (p277 line 43 zona 25, p277 line 44 zona 26, p278 line 27 zona 38); criterio: pendiente de valuador certificado
  - TEMASCALTEPEC: multi-zone area COD 031 in zonas 26, 39 with identical attributes (p277 line 47 zona 26, p278 line 36 zona 39); criterio: pendiente de valuador certificado
  - TEMASCALTEPEC: multi-zone area COD 010 in zonas 35, 36, 37 with identical attributes (p278 line 14 zona 35, p278 line 15 zona 36, p278 line 24 zona 37); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. En este municipio no hay bandas con COD repetido.

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 055
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
