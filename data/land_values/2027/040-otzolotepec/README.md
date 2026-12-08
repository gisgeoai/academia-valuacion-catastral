# Valores de suelo 2027: OTZOLOTEPEC (código catastral 040)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 199-204 (la pág. 199 cambia de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 79 |
| Bandas de valor | 30 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - OTZOLOTEPEC: multi-zone area COD 008 in zonas 01, 02 with identical attributes (p200 line 11 zona 01, p200 line 61 zona 02); criterio: pendiente de valuador certificado
  - OTZOLOTEPEC: multi-zone area COD 051 in zonas 01, 02 with identical attributes (p200 line 29 zona 01, p201 line 40 zona 02); criterio: pendiente de valuador certificado
  - OTZOLOTEPEC: multi-zone area COD 056 in zonas 01, 03 with identical attributes (p200 line 41 zona 01, p202 line 17 zona 03); criterio: pendiente de valuador certificado
  - OTZOLOTEPEC: multi-zone area COD 011 in zonas 02, 03 with identical attributes (p201 line 18 zona 02, p201 line 43 zona 03); criterio: pendiente de valuador certificado
  - OTZOLOTEPEC: multi-zone area COD 026 in zonas 03, 05 with identical attributes (p201 line 63 zona 03, p203 line 46 zona 05); criterio: pendiente de valuador certificado
  - OTZOLOTEPEC: multi-zone area COD 047 in zonas 03, 05, 06, 07 with identical attributes (p202 line 11 zona 03, p204 line 11 zona 05, p204 line 39 zona 06, p204 line 49 zona 07); criterio: pendiente de valuador certificado
  - OTZOLOTEPEC: multi-zone area COD 046 in zonas 05, 07 with identical attributes (p203 line 64 zona 05, p204 line 46 zona 07); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. En este municipio no hay bandas con COD repetido.

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 040
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
