# Valores de suelo 2027: COACALCO DE BERRIOZABAL (código catastral 093)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 448-454 (las págs. 448 y 454 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 63 |
| Bandas de valor | 56 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - COACALCO DE BERRIOZABAL: multi-zone area COD 023 in zonas 01, 02, 05 with identical attributes (p448 line 66 zona 01, p449 line 40 zona 02, p452 line 37 zona 05); criterio: pendiente de valuador certificado
  - COACALCO DE BERRIOZABAL: multi-zone area COD 035 in zonas 03, 04 with identical attributes (p450 line 52 zona 03, p451 line 26 zona 04); criterio: pendiente de valuador certificado
  - COACALCO DE BERRIOZABAL: multi-zone area COD 003 in zonas 05, 06 with identical attributes (p452 line 19 zona 05, p452 line 62 zona 06); criterio: pendiente de valuador certificado
  - COACALCO DE BERRIOZABAL: multi-zone area COD 038 in zonas 05, 06 with identical attributes (p452 line 48 zona 05, p453 line 32 zona 06); criterio: pendiente de valuador certificado
  - COACALCO DE BERRIOZABAL: multi-zone area COD 007 in zonas 06, 09 with identical attributes (p453 line 23 zona 06, p454 line 32 zona 09); criterio: pendiente de valuador certificado
  - COACALCO DE BERRIOZABAL: multi-zone area COD 071 in zonas 07, 08, 09 with identical attributes (p453 line 72 zona 07, p454 line 29 zona 08, p454 line 56 zona 09); criterio: pendiente de valuador certificado
  - COACALCO DE BERRIOZABAL: multi-zone area COD 008 in zonas 08, 09 with identical attributes (p454 line 11 zona 08, p454 line 43 zona 09); criterio: pendiente de valuador certificado
  - COACALCO DE BERRIOZABAL: multi-zone area COD 070 in zonas 08, 09 with identical attributes (p454 line 26 zona 08, p454 line 53 zona 09); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. Repeticiones en este municipio:
  - COACALCO DE BERRIOZABAL: band COD 309 repeated (same street, same value) in p448 line 70 zona 01, p449 line 44 zona 02, p452 line 41 zona 05; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - COACALCO DE BERRIOZABAL: band COD 337 repeated (same street, same value) in p448 line 71 zona 01, p452 line 45 zona 05; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - COACALCO DE BERRIOZABAL: band COD 313 repeated (same street, same value) in p449 line 45 zona 02, p452 line 43 zona 05; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - COACALCO DE BERRIOZABAL: band COD 322 repeated (same street, same value) in p453 line 28 zona 06, p454 line 39 zona 09; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - COACALCO DE BERRIOZABAL: band COD 323 repeated (same street, same value) in p453 line 29 zona 06, p454 line 40 zona 09; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 093
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
