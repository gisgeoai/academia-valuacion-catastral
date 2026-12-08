# Valores de suelo 2027: METEPEC (código catastral 103)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 583-615 (las págs. 583 y 615 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 506 |
| Bandas de valor | 78 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - METEPEC: multi-zone area COD 005 in zonas 01, 06 with identical attributes (p584 line 15 zona 01, p598 line 47 zona 06); criterio: pendiente de valuador certificado
  - METEPEC: multi-zone area COD 022 in zonas 01, 06 with identical attributes (p584 line 63 zona 01, p598 line 65 zona 06); criterio: pendiente de valuador certificado
  - METEPEC: multi-zone area COD 026 in zonas 01, 04 with identical attributes (p585 line 14 zona 01, p595 line 35 zona 04); criterio: pendiente de valuador certificado
  - METEPEC: multi-zone area COD 027 in zonas 01, 04, 05 with identical attributes (p585 line 17 zona 01, p595 line 42 zona 04, p597 line 29 zona 05); criterio: pendiente de valuador certificado
  - METEPEC: multi-zone area COD 089 in zonas 01, 04 with identical attributes (p585 line 67 zona 01, p596 line 37 zona 04); criterio: pendiente de valuador certificado
  - METEPEC: multi-zone area COD 394 in zonas 01, 05 with identical attributes (p589 line 50 zona 01, p598 line 41 zona 05); criterio: pendiente de valuador certificado
  - METEPEC: multi-zone area COD 116 in zonas 02, 03, 10 with identical attributes (p591 line 14 zona 02, p593 line 52 zona 03, p610 line 48 zona 10); criterio: pendiente de valuador certificado
  - METEPEC: multi-zone area COD 182 in zonas 02, 14 with identical attributes (p591 line 41 zona 02, p612 line 31 zona 14); criterio: pendiente de valuador certificado
  - METEPEC: multi-zone area COD 294 in zonas 02, 08 with identical attributes (p592 line 14 zona 02, p607 line 44 zona 08); criterio: pendiente de valuador certificado
  - METEPEC: multi-zone area COD 168 in zonas 07, 08 with identical attributes (p603 line 65 zona 07, p607 line 14 zona 08); criterio: pendiente de valuador certificado
  - METEPEC: multi-zone area COD 091 in zonas 08, 14 with identical attributes (p606 line 56 zona 08, p612 line 22 zona 14); criterio: pendiente de valuador certificado
  - METEPEC: multi-zone area COD 332 in zonas 08, 14 with identical attributes (p608 line 26 zona 08, p612 line 46 zona 14); criterio: pendiente de valuador certificado
  - METEPEC: multi-zone area COD 333 in zonas 08, 14 with identical attributes (p608 line 29 zona 08, p612 line 50 zona 14); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. Repeticiones en este municipio:
  - METEPEC: band COD 325 repeated (same street, same value) in p586 line 12 zona 01, p596 line 41 zona 04; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - METEPEC: band COD 352 repeated (same street, same value) in p606 line 44 zona 08, p608 line 54 zona 08; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - METEPEC: band COD 338 repeated (same street, same value) in p606 line 63 zona 08, p609 line 39 zona 08; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 103
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
