# Valores de suelo 2027: SULTEPEC (código catastral 049)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 256-259 (las págs. 256 y 259 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 54 |
| Bandas de valor | 0 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan. Este municipio no tiene bandas de valor en el decreto: el archivo solo trae el encabezado.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - SULTEPEC: multi-zone area COD 009 in zonas 01, 02, 05 with identical attributes (p257 line 20 zona 01, p257 line 26 zona 02, p257 line 35 zona 05); criterio: pendiente de valuador certificado
  - SULTEPEC: multi-zone area COD 021 in zonas 01, 04 with identical attributes (p257 line 23 zona 01, p257 line 32 zona 04); criterio: pendiente de valuador certificado
  - SULTEPEC: multi-zone area COD 010 in zonas 07, 14 with identical attributes (p257 line 41 zona 07, p257 line 58 zona 14); criterio: pendiente de valuador certificado
  - SULTEPEC: multi-zone area COD 025 in zonas 08, 09, 15, 20, 21 with identical attributes (p257 line 44 zona 08, p257 line 45 zona 09, p257 line 61 zona 15, p258 line 20 zona 20, p258 line 21 zona 21); criterio: pendiente de valuador certificado
  - SULTEPEC: multi-zone area COD 023 in zonas 10, 11 with identical attributes (p257 line 48 zona 10, p257 line 49 zona 11); criterio: pendiente de valuador certificado
  - SULTEPEC: multi-zone area COD 011 in zonas 13, 19, 25 with identical attributes (p257 line 55 zona 13, p258 line 17 zona 19, p258 line 31 zona 25); criterio: pendiente de valuador certificado
  - SULTEPEC: multi-zone area COD 017 in zonas 18, 23, 24, 35 with identical attributes (p258 line 14 zona 18, p258 line 27 zona 23, p258 line 28 zona 24, p258 line 60 zona 35); criterio: pendiente de valuador certificado
  - SULTEPEC: multi-zone area COD 016 in zonas 22, 29, 30, 34 with identical attributes (p258 line 24 zona 22, p258 line 44 zona 29, p258 line 45 zona 30, p258 line 57 zona 34); criterio: pendiente de valuador certificado
  - SULTEPEC: multi-zone area COD 012 in zonas 26, 27, 31, 36, 37 with identical attributes (p258 line 34 zona 26, p258 line 35 zona 27, p258 line 48 zona 31, p258 line 63 zona 36, p258 line 64 zona 37); criterio: pendiente de valuador certificado
  - SULTEPEC: multi-zone area COD 014 in zonas 28, 32, 38 with identical attributes (p258 line 38 zona 28, p258 line 51 zona 32, p259 line 11 zona 38); criterio: pendiente de valuador certificado
  - SULTEPEC: multi-zone area COD 013 in zonas 39, 40, 41, 42, 43 with identical attributes (p259 line 14 zona 39, p259 line 15 zona 40, p259 line 21 zona 41, p259 line 22 zona 42, p259 line 23 zona 43); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. En este municipio no hay bandas con COD repetido.

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 049
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
