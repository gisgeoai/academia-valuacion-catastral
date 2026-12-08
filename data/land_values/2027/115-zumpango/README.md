# Valores de suelo 2027: ZUMPANGO (código catastral 115)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 667-679 (las págs. 667 y 679 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 127 |
| Bandas de valor | 74 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - ZUMPANGO: multi-zone area COD 001 in zonas 01, 02 with identical attributes (p667 line 52 zona 01, p668 line 37 zona 02); criterio: pendiente de valuador certificado
  - ZUMPANGO: multi-zone area COD 112 in zonas 01, 22 with identical attributes (p668 line 21 zona 01, p670 line 23 zona 22); criterio: pendiente de valuador certificado
  - ZUMPANGO: multi-zone area COD 120 in zonas 01, 28 with identical attributes (p668 line 34 zona 01, p674 line 64 zona 28); criterio: pendiente de valuador certificado
  - ZUMPANGO: multi-zone area COD 173 in zonas 08, 24 with identical attributes (p669 line 56 zona 08, p673 line 63 zona 24); criterio: pendiente de valuador certificado
  - ZUMPANGO: multi-zone area COD 166 in zonas 23, 58 with identical attributes (p672 line 37 zona 23, p678 line 60 zona 58); criterio: pendiente de valuador certificado
  - ZUMPANGO: multi-zone area COD 191 in zonas 23, 46 with identical attributes (p673 line 14 zona 23, p675 line 30 zona 46); criterio: pendiente de valuador certificado
  - ZUMPANGO: multi-zone area COD 192 in zonas 23, 58 with identical attributes (p673 line 17 zona 23, p679 line 35 zona 58); criterio: pendiente de valuador certificado
  - ZUMPANGO: multi-zone area COD 126 in zonas 27, 28 with identical attributes (p674 line 52 zona 27, p675 line 11 zona 28); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. En este municipio no hay bandas con COD repetido.

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 115
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
