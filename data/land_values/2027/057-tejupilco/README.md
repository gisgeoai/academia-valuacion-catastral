# Valores de suelo 2027: TEJUPILCO (código catastral 057)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 279-286 (las págs. 279 y 286 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 108 |
| Bandas de valor | 19 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - TEJUPILCO: multi-zone area COD 005 in zonas 01, 04 with identical attributes (p279 line 52 zona 01, p283 line 17 zona 04); criterio: pendiente de valuador certificado
  - TEJUPILCO: multi-zone area COD 020 in zonas 01, 05 with identical attributes (p280 line 57 zona 01, p283 line 34 zona 05); criterio: pendiente de valuador certificado
  - TEJUPILCO: multi-zone area COD 054 in zonas 01, 04, 10, 11, 23, 31, 37, 38 with identical attributes (p281 line 11 zona 01, p283 line 20 zona 04, p284 line 17 zona 10, p284 line 32 zona 11, p285 line 26 zona 23, p285 line 56 zona 31, p285 line 65 zona 37, p286 line 14 zona 38); criterio: pendiente de valuador certificado
  - TEJUPILCO: multi-zone area COD 055 in zonas 01, 02, 03, 06 with identical attributes (p281 line 15 zona 01, p281 line 59 zona 02, p282 line 46 zona 03, p283 line 52 zona 06); criterio: pendiente de valuador certificado
  - TEJUPILCO: multi-zone area COD 071 in zonas 01, 05 with identical attributes (p281 line 29 zona 01, p283 line 46 zona 05); criterio: pendiente de valuador certificado
  - TEJUPILCO: multi-zone area COD 077 in zonas 01, 05 with identical attributes (p281 line 35 zona 01, p283 line 49 zona 05); criterio: pendiente de valuador certificado
  - TEJUPILCO: multi-zone area COD 021 in zonas 02, 03 with identical attributes (p281 line 49 zona 02, p282 line 28 zona 03); criterio: pendiente de valuador certificado
  - TEJUPILCO: multi-zone area COD 066 in zonas 02, 03 with identical attributes (p281 line 63 zona 02, p282 line 55 zona 03); criterio: pendiente de valuador certificado
  - TEJUPILCO: multi-zone area COD 042 in zonas 03, 21 with identical attributes (p282 line 43 zona 03, p285 line 11 zona 21); criterio: pendiente de valuador certificado
  - TEJUPILCO: multi-zone area COD 065 in zonas 03, 21 with identical attributes (p282 line 49 zona 03, p285 line 20 zona 21); criterio: pendiente de valuador certificado
  - TEJUPILCO: multi-zone area COD 074 in zonas 03, 04 with identical attributes (p283 line 11 zona 03, p283 line 31 zona 04); criterio: pendiente de valuador certificado
  - TEJUPILCO: multi-zone area COD 057 in zonas 05, 14, 15 with identical attributes (p283 line 43 zona 05, p284 line 42 zona 14, p284 line 51 zona 15); criterio: pendiente de valuador certificado
  - TEJUPILCO: multi-zone area COD 056 in zonas 08, 18, 21, 29, 30 with identical attributes (p283 line 63 zona 08, p284 line 63 zona 18, p285 line 17 zona 21, p285 line 44 zona 29, p285 line 50 zona 30); criterio: pendiente de valuador certificado
  - TEJUPILCO: multi-zone area COD 050 in zonas 11, 37 with identical attributes (p284 line 29 zona 11, p285 line 59 zona 37); criterio: pendiente de valuador certificado
  - TEJUPILCO: multi-zone area COD 052 in zonas 16, 27, 28 with identical attributes (p284 line 57 zona 16, p285 line 32 zona 27, p285 line 38 zona 28); criterio: pendiente de valuador certificado
  - TEJUPILCO: multi-zone area COD 058 in zonas 40, 74 with identical attributes (p286 line 17 zona 40, p286 line 36 zona 74); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. En este municipio no hay bandas con COD repetido.

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 057
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
