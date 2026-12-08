# Valores de suelo 2027: ZINACANTEPEC (código catastral 106)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 626-637 (las págs. 626 y 637 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 165 |
| Bandas de valor | 30 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - ZINACANTEPEC: multi-zone area COD 051 in zonas 01, 08 with identical attributes (p626 line 55 zona 01, p633 line 11 zona 08); criterio: pendiente de valuador certificado
  - ZINACANTEPEC: multi-zone area COD 093 in zonas 01, 03 with identical attributes (p627 line 20 zona 01, p630 line 44 zona 03); criterio: pendiente de valuador certificado
  - ZINACANTEPEC: multi-zone area COD 120 in zonas 01, 08 with identical attributes (p627 line 36 zona 01, p633 line 41 zona 08); criterio: pendiente de valuador certificado
  - ZINACANTEPEC: multi-zone area COD 046 in zonas 02, 81 with identical attributes (p628 line 14 zona 02, p635 line 56 zona 81); criterio: pendiente de valuador certificado
  - ZINACANTEPEC: multi-zone area COD 108 in zonas 03, 08 with identical attributes (p630 line 64 zona 03, p633 line 38 zona 08); criterio: pendiente de valuador certificado
  - ZINACANTEPEC: multi-zone area COD 059 in zonas 05, 16 with identical attributes (p631 line 54 zona 05, p634 line 43 zona 16); criterio: pendiente de valuador certificado
  - ZINACANTEPEC: multi-zone area COD 063 in zonas 06, 11 with identical attributes (p632 line 14 zona 06, p634 line 17 zona 11); criterio: pendiente de valuador certificado
  - ZINACANTEPEC: multi-zone area COD 142 in zonas 06, 11 with identical attributes (p632 line 23 zona 06, p634 line 29 zona 11); criterio: pendiente de valuador certificado
  - ZINACANTEPEC: multi-zone area COD 156 in zonas 16, 18 with identical attributes (p634 line 51 zona 16, p634 line 57 zona 18); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. Repeticiones en este municipio:
  - ZINACANTEPEC: band COD 309 repeated (same street, same value) in p627 line 40 zona 01, p633 line 46 zona 08; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - ZINACANTEPEC: band COD 310 repeated (same street, same value) in p627 line 41 zona 01, p633 line 47 zona 08; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 106
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
