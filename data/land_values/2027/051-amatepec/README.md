# Valores de suelo 2027: AMATEPEC (código catastral 051)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 262-265 (las págs. 262 y 265 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 65 |
| Bandas de valor | 0 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan. Este municipio no tiene bandas de valor en el decreto: el archivo solo trae el encabezado.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - AMATEPEC: multi-zone area COD 037 in zonas 01, 02, 03, 04, 05, 06, 10 with identical attributes (p262 line 56 zona 01, p262 line 62 zona 02, p262 line 63 zona 03, p262 line 64 zona 04, p262 line 65 zona 05, p263 line 17 zona 06, p263 line 30 zona 10); criterio: pendiente de valuador certificado
  - AMATEPEC: multi-zone area COD 036 in zonas 07, 08 with identical attributes (p263 line 23 zona 07, p263 line 24 zona 08); criterio: pendiente de valuador certificado
  - AMATEPEC: multi-zone area COD 035 in zonas 09, 17 with identical attributes (p263 line 27 zona 09, p264 line 11 zona 17); criterio: pendiente de valuador certificado
  - AMATEPEC: multi-zone area COD 033 in zonas 11, 14, 15, 23, 24 with identical attributes (p263 line 42 zona 11, p263 line 57 zona 14, p263 line 63 zona 15, p264 line 41 zona 23, p264 line 42 zona 24); criterio: pendiente de valuador certificado
  - AMATEPEC: multi-zone area COD 032 in zonas 12, 13, 19, 21, 22 with identical attributes (p263 line 45 zona 12, p263 line 54 zona 13, p264 line 26 zona 19, p264 line 32 zona 21, p264 line 38 zona 22); criterio: pendiente de valuador certificado
  - AMATEPEC: multi-zone area COD 009 in zonas 18, 25, 26, 33, 44 with identical attributes (p264 line 17 zona 18, p264 line 45 zona 25, p264 line 46 zona 26, p265 line 24 zona 33, p265 line 55 zona 44); criterio: pendiente de valuador certificado
  - AMATEPEC: multi-zone area COD 029 in zonas 27, 35, 42 with identical attributes (p264 line 52 zona 27, p265 line 30 zona 35, p265 line 49 zona 42); criterio: pendiente de valuador certificado
  - AMATEPEC: multi-zone area COD 031 in zonas 30, 31, 38 with identical attributes (p265 line 17 zona 30, p265 line 18 zona 31, p265 line 39 zona 38); criterio: pendiente de valuador certificado
  - AMATEPEC: multi-zone area COD 030 in zonas 37, 40, 41, 43 with identical attributes (p265 line 36 zona 37, p265 line 45 zona 40, p265 line 46 zona 41, p265 line 52 zona 43); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. En este municipio no hay bandas con COD repetido.

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 051
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
