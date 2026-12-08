# Valores de suelo 2027: TENANCINGO (código catastral 058)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 286-293 (las págs. 286 y 293 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 104 |
| Bandas de valor | 25 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - TENANCINGO: multi-zone area COD 014 in zonas 01, 03 with identical attributes (p287 line 41 zona 01, p289 line 18 zona 03); criterio: pendiente de valuador certificado
  - TENANCINGO: multi-zone area COD 075 in zonas 01, 03 with identical attributes (p288 line 11 zona 01, p289 line 59 zona 03); criterio: pendiente de valuador certificado
  - TENANCINGO: multi-zone area COD 077 in zonas 01, 03 with identical attributes (p288 line 14 zona 01, p289 line 63 zona 03); criterio: pendiente de valuador certificado
  - TENANCINGO: multi-zone area COD 027 in zonas 02, 05 with identical attributes (p288 line 49 zona 02, p290 line 40 zona 05); criterio: pendiente de valuador certificado
  - TENANCINGO: multi-zone area COD 031 in zonas 02, 08 with identical attributes (p288 line 52 zona 02, p291 line 58 zona 08); criterio: pendiente de valuador certificado
  - TENANCINGO: multi-zone area COD 071 in zonas 02, 04 with identical attributes (p288 line 55 zona 02, p290 line 23 zona 04); criterio: pendiente de valuador certificado
  - TENANCINGO: multi-zone area COD 073 in zonas 02, 08 with identical attributes (p288 line 58 zona 02, p292 line 11 zona 08); criterio: pendiente de valuador certificado
  - TENANCINGO: multi-zone area COD 002 in zonas 03, 05 with identical attributes (p288 line 61 zona 03, p290 line 26 zona 05); criterio: pendiente de valuador certificado
  - TENANCINGO: multi-zone area COD 034 in zonas 03, 05 with identical attributes (p289 line 31 zona 03, p290 line 52 zona 05); criterio: pendiente de valuador certificado
  - TENANCINGO: multi-zone area COD 035 in zonas 03, 05 with identical attributes (p289 line 34 zona 03, p290 line 55 zona 05); criterio: pendiente de valuador certificado
  - TENANCINGO: multi-zone area COD 039 in zonas 03, 05 with identical attributes (p289 line 40 zona 03, p290 line 58 zona 05); criterio: pendiente de valuador certificado
  - TENANCINGO: multi-zone area COD 030 in zonas 05, 16 with identical attributes (p290 line 49 zona 05, p292 line 62 zona 16); criterio: pendiente de valuador certificado
  - TENANCINGO: multi-zone area COD 056 in zonas 05, 09 with identical attributes (p291 line 11 zona 05, p292 line 23 zona 09); criterio: pendiente de valuador certificado
  - TENANCINGO: multi-zone area COD 082 in zonas 05, 09 with identical attributes (p291 line 14 zona 05, p292 line 26 zona 09); criterio: pendiente de valuador certificado
  - TENANCINGO: multi-zone area COD 085 in zonas 05, 09 with identical attributes (p291 line 18 zona 05, p292 line 32 zona 09); criterio: pendiente de valuador certificado
  - TENANCINGO: multi-zone area COD 090 in zonas 05, 16 with identical attributes (p291 line 21 zona 05, p293 line 23 zona 16); criterio: pendiente de valuador certificado
  - TENANCINGO: multi-zone area COD 100 in zonas 05, 08 with identical attributes (p291 line 24 zona 05, p292 line 17 zona 08); criterio: pendiente de valuador certificado
  - TENANCINGO: multi-zone area COD 042 in zonas 07, 08 with identical attributes (p291 line 41 zona 07, p291 line 65 zona 08); criterio: pendiente de valuador certificado
  - TENANCINGO: multi-zone area COD 105 in zonas 08, 16 with identical attributes (p292 line 20 zona 08, p293 line 34 zona 16); criterio: pendiente de valuador certificado
  - TENANCINGO: multi-zone area COD 088 in zonas 09, 16 with identical attributes (p292 line 39 zona 09, p293 line 20 zona 16); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. En este municipio no hay bandas con COD repetido.

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 058
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
