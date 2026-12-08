# Valores de suelo 2027: NICOLAS ROMERO (código catastral 099)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 509-518 (las págs. 509 y 518 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 61 |
| Bandas de valor | 61 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - NICOLAS ROMERO: multi-zone area COD 012 in zonas 01, 03, 04 with identical attributes (p510 line 17 zona 01, p512 line 19 zona 03, p513 line 44 zona 04); criterio: pendiente de valuador certificado
  - NICOLAS ROMERO: multi-zone area COD 001 in zonas 02, 16 with identical attributes (p510 line 45 zona 02, p517 line 11 zona 16); criterio: pendiente de valuador certificado
  - NICOLAS ROMERO: multi-zone area COD 008 in zonas 04, 05, 06, 08, 09 with identical attributes (p513 line 28 zona 04, p514 line 45 zona 05, p515 line 21 zona 06, p515 line 46 zona 08, p516 line 18 zona 09); criterio: pendiente de valuador certificado
  - NICOLAS ROMERO: multi-zone area COD 031 in zonas 04, 08 with identical attributes (p514 line 31 zona 04, p515 line 55 zona 08); criterio: pendiente de valuador certificado
  - NICOLAS ROMERO: multi-zone area COD 036 in zonas 08, 09, 12 with identical attributes (p515 line 58 zona 08, p516 line 21 zona 09, p516 line 54 zona 12); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. Repeticiones en este municipio:
  - NICOLAS ROMERO: band COD 322 repeated (same street, same value) in p510 line 30 zona 01, p513 line 63 zona 04; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - NICOLAS ROMERO: band COD 307 repeated (same street, same value) in p511 line 27 zona 02, p517 line 27 zona 16; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - NICOLAS ROMERO: band COD 309 repeated (same street, same value) in p511 line 31 zona 02, p517 line 30 zona 16; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - NICOLAS ROMERO: band COD 337 repeated (same street, same value) in p511 line 32 zona 02, p517 line 33 zona 16; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - NICOLAS ROMERO: band COD 310 repeated (same street, same value) in p512 line 36 zona 03, p513 line 59 zona 04; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - NICOLAS ROMERO: band COD 314 repeated (same street, same value) in p512 line 38 zona 03, p513 line 62 zona 04; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - NICOLAS ROMERO: band COD 323 repeated (same street, same value) in p512 line 39 zona 03, p513 line 64 zona 04; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - NICOLAS ROMERO: band COD 340 repeated (same street, same value) in p512 line 41 zona 03, p513 line 65 zona 04; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - NICOLAS ROMERO: band COD 326 repeated (same street, same value) in p513 line 40 zona 04, p514 line 58 zona 05; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 099
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
