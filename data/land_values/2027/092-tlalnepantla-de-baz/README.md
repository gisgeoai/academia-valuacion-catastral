# Valores de suelo 2027: TLALNEPANTLA DE BAZ (código catastral 092)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 429-448 (las págs. 429 y 448 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 197 |
| Bandas de valor | 103 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - TLALNEPANTLA DE BAZ: multi-zone area COD 004 in zonas 01, 04 with identical attributes (p429 line 51 zona 01, p433 line 21 zona 04); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 006 in zonas 01, 07 with identical attributes (p430 line 11 zona 01, p437 line 23 zona 07); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 033 in zonas 01, 06 with identical attributes (p430 line 18 zona 01, p435 line 44 zona 06); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 014 in zonas 02, 10 with identical attributes (p430 line 69 zona 02, p439 line 26 zona 10); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 019 in zonas 02, 04 with identical attributes (p431 line 14 zona 02, p433 line 24 zona 04); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 098 in zonas 02, 10 with identical attributes (p431 line 20 zona 02, p439 line 42 zona 10); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 114 in zonas 02, 07, 09 with identical attributes (p431 line 31 zona 02, p437 line 52 zona 07, p439 line 14 zona 09); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 136 in zonas 02, 11 with identical attributes (p431 line 46 zona 02, p440 line 37 zona 11); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 048 in zonas 03, 04 with identical attributes (p432 line 51 zona 03, p433 line 45 zona 04); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 052 in zonas 03, 04, 05 with identical attributes (p432 line 54 zona 03, p433 line 51 zona 04, p434 line 34 zona 05); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 024 in zonas 04, 05, 06 with identical attributes (p433 line 42 zona 04, p433 line 66 zona 05, p435 line 17 zona 06); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 034 in zonas 05, 06 with identical attributes (p434 line 27 zona 05, p435 line 47 zona 06); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 141 in zonas 06, 07 with identical attributes (p436 line 53 zona 06, p437 line 55 zona 07); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 007 in zonas 07, 14 with identical attributes (p437 line 34 zona 07, p443 line 65 zona 14); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 032 in zonas 07, 08, 09 with identical attributes (p437 line 49 zona 07, p437 line 67 zona 08, p438 line 42 zona 09); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 070 in zonas 08, 15 with identical attributes (p438 line 20 zona 08, p444 line 37 zona 15); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 071 in zonas 08, 09 with identical attributes (p438 line 23 zona 08, p438 line 51 zona 09); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 039 in zonas 09, 10 with identical attributes (p438 line 48 zona 09, p439 line 29 zona 10); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 055 in zonas 12, 16 with identical attributes (p441 line 18 zona 12, p444 line 46 zona 16); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 059 in zonas 12, 13 with identical attributes (p441 line 56 zona 12, p442 line 30 zona 13); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 074 in zonas 12, 16 with identical attributes (p441 line 66 zona 12, p444 line 58 zona 16); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 230 in zonas 12, 13 with identical attributes (p442 line 17 zona 12, p443 line 51 zona 13); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 062 in zonas 13, 14 with identical attributes (p442 line 58 zona 13, p444 line 11 zona 14); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 067 in zonas 14, 15 with identical attributes (p444 line 22 zona 14, p444 line 34 zona 15); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 078 in zonas 17, 19, 20 with identical attributes (p445 line 14 zona 17, p446 line 33 zona 19, p447 line 24 zona 20); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 080 in zonas 17, 20 with identical attributes (p445 line 17 zona 17, p447 line 31 zona 20); criterio: pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: multi-zone area COD 084 in zonas 17, 18 with identical attributes (p445 line 20 zona 17, p445 line 63 zona 18); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. Repeticiones en este municipio:
  - TLALNEPANTLA DE BAZ: band COD 323 repeated (same street, same value) in p434 line 13 zona 05, p435 line 21 zona 06; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: band COD 341 repeated (same street, same value) in p434 line 31 zona 05, p435 line 54 zona 06; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: band COD 302 repeated (same street, same value) in p436 line 57 zona 06, p437 line 59 zona 07; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: band COD 318 repeated (same street, same value) in p436 line 58 zona 06, p437 line 60 zona 07; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: band COD 382 repeated (same street, same value) in p436 line 59 zona 06, p437 line 61 zona 07; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: band COD 304 repeated (same street, same value) in p441 line 61 zona 12, p442 line 39 zona 13; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: band COD 391 repeated (same street, same value) in p441 line 63 zona 12, p442 line 44 zona 13; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TLALNEPANTLA DE BAZ: band COD 329 repeated (same street, same value) in p446 line 37 zona 19, p447 line 28 zona 20; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 092
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
