# Valores de suelo 2027: VILLA DEL CARBON (código catastral 037)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 176-180 (las págs. 176 y 180 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 52 |
| Bandas de valor | 20 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - VILLA DEL CARBON: multi-zone area COD 008 in zonas 01, 03, 07 with identical attributes (p177 line 11 zona 01, p177 line 47 zona 03, p178 line 40 zona 07); criterio: pendiente de valuador certificado
  - VILLA DEL CARBON: multi-zone area COD 010 in zonas 01, 02 with identical attributes (p177 line 19 zona 01, p177 line 41 zona 02); criterio: pendiente de valuador certificado
  - VILLA DEL CARBON: multi-zone area COD 003 in zonas 02, 57 with identical attributes (p177 line 35 zona 02, p180 line 22 zona 57); criterio: pendiente de valuador certificado
  - VILLA DEL CARBON: multi-zone area COD 020 in zonas 02, 03 with identical attributes (p177 line 44 zona 02, p177 line 50 zona 03); criterio: pendiente de valuador certificado
  - VILLA DEL CARBON: multi-zone area COD 015 in zonas 11, 14 with identical attributes (p179 line 14 zona 11, p179 line 40 zona 14); criterio: pendiente de valuador certificado
  - VILLA DEL CARBON: multi-zone area COD 018 in zonas 11, 21 with identical attributes (p179 line 17 zona 11, p180 line 11 zona 21); criterio: pendiente de valuador certificado
  - VILLA DEL CARBON: multi-zone area COD 034 in zonas 11, 21 with identical attributes (p179 line 28 zona 11, p180 line 18 zona 21); criterio: pendiente de valuador certificado
  - VILLA DEL CARBON: multi-zone area COD 026 in zonas 13, 15, 16, 17 with identical attributes (p179 line 37 zona 13, p179 line 46 zona 15, p179 line 52 zona 16, p179 line 53 zona 17); criterio: pendiente de valuador certificado
  - VILLA DEL CARBON: multi-zone area COD 035 in zonas 19, 20 with identical attributes (p179 line 65 zona 19, p179 line 66 zona 20); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. Repeticiones en este municipio:
  - VILLA DEL CARBON: band COD 300 repeated (same street, same value) in p177 line 15 zona 01, p178 line 45 zona 07; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - VILLA DEL CARBON: band COD 301 repeated (same street, same value) in p177 line 16 zona 01, p178 line 46 zona 07; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 037
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
