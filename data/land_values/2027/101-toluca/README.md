# Valores de suelo 2027: TOLUCA (código catastral 101)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 526-572 (las págs. 526 y 572 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 482 |
| Bandas de valor | 457 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - TOLUCA: multi-zone area COD 001 in zonas 01, 02, 04 with identical attributes (p526 line 27 zona 01, p530 line 33 zona 02, p539 line 30 zona 04); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 026 in zonas 01, 06 with identical attributes (p528 line 19 zona 01, p542 line 29 zona 06); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 301 in zonas 01, 06 with identical attributes (p530 line 11 zona 01, p543 line 64 zona 06); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 342 in zonas 01, 05 with identical attributes (p530 line 18 zona 01, p541 line 68 zona 05); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 006 in zonas 02, 03 with identical attributes (p531 line 22 zona 02, p536 line 41 zona 03); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 018 in zonas 02, 03 with identical attributes (p531 line 65 zona 02, p536 line 64 zona 03); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 189 in zonas 02, 03 with identical attributes (p536 line 29 zona 02, p538 line 52 zona 03); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 197 in zonas 05, 14 with identical attributes (p541 line 51 zona 05, p554 line 36 zona 14); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 030 in zonas 06, 07, 20 with identical attributes (p542 line 37 zona 06, p544 line 52 zona 07, p561 line 23 zona 20); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 048 in zonas 06, 17 with identical attributes (p542 line 40 zona 06, p556 line 54 zona 17); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 076 in zonas 06, 17 with identical attributes (p542 line 47 zona 06, p557 line 43 zona 17); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 093 in zonas 10, 11 with identical attributes (p549 line 47 zona 10, p551 line 14 zona 11); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 142 in zonas 10, 22 with identical attributes (p549 line 60 zona 10, p563 line 11 zona 22); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 336 in zonas 10, 35 with identical attributes (p550 line 24 zona 10, p569 line 58 zona 35); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 337 in zonas 10, 24 with identical attributes (p550 line 27 zona 10, p563 line 66 zona 24); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 255 in zonas 14, 27 with identical attributes (p554 line 39 zona 14, p566 line 20 zona 27); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 172 in zonas 15, 16, 18, 50 with identical attributes (p554 line 59 zona 15, p556 line 51 zona 16, p558 line 66 zona 18, p572 line 16 zona 50); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 118 in zonas 16, 50 with identical attributes (p556 line 38 zona 16, p571 line 53 zona 50); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 279 in zonas 19, 32 with identical attributes (p560 line 40 zona 19, p568 line 46 zona 32); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 139 in zonas 21, 22 with identical attributes (p562 line 39 zona 21, p562 line 66 zona 22); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 291 in zonas 21, 22, 35 with identical attributes (p562 line 45 zona 21, p563 line 17 zona 22, p569 line 41 zona 35); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 292 in zonas 21, 22 with identical attributes (p562 line 48 zona 21, p563 line 20 zona 22); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 136 in zonas 22, 35 with identical attributes (p562 line 61 zona 22, p569 line 29 zona 35); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 286 in zonas 22, 35 with identical attributes (p563 line 14 zona 22, p569 line 38 zona 35); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 314 in zonas 22, 35 with identical attributes (p563 line 23 zona 22, p569 line 52 zona 35); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 239 in zonas 28, 33 with identical attributes (p566 line 58 zona 28, p568 line 65 zona 33); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 240 in zonas 31, 33 with identical attributes (p568 line 24 zona 31, p569 line 11 zona 33); criterio: pendiente de valuador certificado
  - TOLUCA: multi-zone area COD 333 in zonas 39, 40 with identical attributes (p570 line 41 zona 39, p571 line 35 zona 40); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. Repeticiones en este municipio:
  - TOLUCA: band COD 318 repeated (same street, same value) in p526 line 32 zona 01, p539 line 34 zona 04; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TOLUCA: band COD 330 repeated (same street, same value) in p526 line 33 zona 01, p530 line 37 zona 02; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TOLUCA: band COD 331 repeated (same street, same value) in p526 line 34 zona 01, p539 line 35 zona 04; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TOLUCA: band COD 367 repeated (same street, same value) in p526 line 36 zona 01, p539 line 36 zona 04; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TOLUCA: band COD 373 repeated (same street, same value) in p526 line 38 zona 01, p530 line 38 zona 02; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TOLUCA: band COD 374 repeated (same street, same value) in p526 line 39 zona 01, p530 line 39 zona 02; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TOLUCA: band COD 460 repeated (same street, same value) in p526 line 45 zona 01, p539 line 37 zona 04; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TOLUCA: band COD 362 repeated (same street, same value) in p531 line 30 zona 02, p536 line 45 zona 03; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TOLUCA: band COD 351 repeated (same street, same value) in p532 line 12 zona 02, p536 line 69 zona 03; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TOLUCA: band COD 361 repeated (same street, same value) in p532 line 13 zona 02, p536 line 70 zona 03; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TOLUCA: band COD 360 repeated (same street, same value) in p536 line 34 zona 02, p538 line 56 zona 03; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 101
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
