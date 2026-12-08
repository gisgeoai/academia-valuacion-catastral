# Valores de suelo 2027: NEZAHUALCOYOTL (código catastral 087)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 404-418 (la pág. 418 cambia de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 59 |
| Bandas de valor | 124 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - NEZAHUALCOYOTL: multi-zone area COD 002 in zonas 01, 02, 07 with identical attributes (p404 line 16 zona 01, p405 line 47 zona 02, p414 line 53 zona 07); criterio: pendiente de valuador certificado
  - NEZAHUALCOYOTL: multi-zone area COD 009 in zonas 01, 04 with identical attributes (p405 line 23 zona 01, p408 line 54 zona 04); criterio: pendiente de valuador certificado
  - NEZAHUALCOYOTL: multi-zone area COD 031 in zonas 02, 04 with identical attributes (p406 line 11 zona 02, p409 line 23 zona 04); criterio: pendiente de valuador certificado
  - NEZAHUALCOYOTL: multi-zone area COD 075 in zonas 02, 04, 05 with identical attributes (p406 line 54 zona 02, p409 line 33 zona 04, p412 line 27 zona 05); criterio: pendiente de valuador certificado
  - NEZAHUALCOYOTL: multi-zone area COD 082 in zonas 03, 08 with identical attributes (p408 line 11 zona 03, p417 line 48 zona 08); criterio: pendiente de valuador certificado
  - NEZAHUALCOYOTL: multi-zone area COD 001 in zonas 04, 05, 07 with identical attributes (p408 line 22 zona 04, p409 line 51 zona 05, p414 line 26 zona 07); criterio: pendiente de valuador certificado
  - NEZAHUALCOYOTL: multi-zone area COD 003 in zonas 05, 06 with identical attributes (p410 line 20 zona 05, p412 line 47 zona 06); criterio: pendiente de valuador certificado
  - NEZAHUALCOYOTL: multi-zone area COD 051 in zonas 05, 06 with identical attributes (p412 line 15 zona 05, p413 line 61 zona 06); criterio: pendiente de valuador certificado
  - NEZAHUALCOYOTL: multi-zone area COD 015 in zonas 06, 07 with identical attributes (p412 line 65 zona 06, p414 line 64 zona 07); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. Repeticiones en este municipio:
  - NEZAHUALCOYOTL: band COD 392 repeated (same street, same value) in p405 line 15 zona 01, p405 line 60 zona 02; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - NEZAHUALCOYOTL: band COD 394 repeated (same street, same value) in p405 line 16 zona 01, p414 line 61 zona 07; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - NEZAHUALCOYOTL: band COD 320 repeated (same street, same value) in p406 line 27 zona 02, p409 line 30 zona 04; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - NEZAHUALCOYOTL: band COD 402 repeated (same street, same value) in p408 line 37 zona 04, p409 line 66 zona 05, p414 line 48 zona 07; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - NEZAHUALCOYOTL: band COD 419 repeated (same street, same value) in p408 line 48 zona 04, p410 line 12 zona 05; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - NEZAHUALCOYOTL: band COD 412 repeated (same street, same value) in p411 line 41 zona 05, p412 line 62 zona 06; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 4 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 087
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
