# Valores de suelo 2027: IXTLAHUACA (código catastral 026)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 118-123 (la pág. 123 cambia de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 75 |
| Bandas de valor | 13 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - IXTLAHUACA: multi-zone area COD 007 in zonas 01, 03 with identical attributes (p118 line 47 zona 01, p119 line 26 zona 03); criterio: pendiente de valuador certificado
  - IXTLAHUACA: multi-zone area COD 032 in zonas 02, 15, 16 with identical attributes (p119 line 16 zona 02, p123 line 14 zona 15, p123 line 29 zona 16); criterio: pendiente de valuador certificado
  - IXTLAHUACA: multi-zone area COD 034 in zonas 02, 15 with identical attributes (p119 line 19 zona 02, p123 line 18 zona 15); criterio: pendiente de valuador certificado
  - IXTLAHUACA: multi-zone area COD 036 in zonas 02, 03 with identical attributes (p119 line 23 zona 02, p119 line 33 zona 03); criterio: pendiente de valuador certificado
  - IXTLAHUACA: multi-zone area COD 041 in zonas 03, 04 with identical attributes (p119 line 46 zona 03, p119 line 47 zona 04); criterio: pendiente de valuador certificado
  - IXTLAHUACA: multi-zone area COD 043 in zonas 04, 05, 07 with identical attributes (p119 line 54 zona 04, p119 line 56 zona 05, p120 line 32 zona 07); criterio: pendiente de valuador certificado
  - IXTLAHUACA: multi-zone area COD 047 in zonas 05, 17 with identical attributes (p119 line 59 zona 05, p123 line 40 zona 17); criterio: pendiente de valuador certificado
  - IXTLAHUACA: multi-zone area COD 010 in zonas 06, 08, 09, 10 with identical attributes (p119 line 62 zona 06, p120 line 54 zona 08, p121 line 11 zona 09, p121 line 28 zona 10); criterio: pendiente de valuador certificado
  - IXTLAHUACA: multi-zone area COD 050 in zonas 06, 17 with identical attributes (p119 line 65 zona 06, p123 line 47 zona 17); criterio: pendiente de valuador certificado
  - IXTLAHUACA: multi-zone area COD 053 in zonas 06, 09 with identical attributes (p120 line 21 zona 06, p121 line 14 zona 09); criterio: pendiente de valuador certificado
  - IXTLAHUACA: multi-zone area COD 054 in zonas 06, 08 with identical attributes (p120 line 24 zona 06, p120 line 63 zona 08); criterio: pendiente de valuador certificado
  - IXTLAHUACA: multi-zone area COD 040 in zonas 07, 08 with identical attributes (p120 line 27 zona 07, p120 line 60 zona 08); criterio: pendiente de valuador certificado
  - IXTLAHUACA: multi-zone area COD 059 in zonas 09, 10, 11 with identical attributes (p121 line 23 zona 09, p121 line 49 zona 10, p122 line 11 zona 11); criterio: pendiente de valuador certificado
  - IXTLAHUACA: multi-zone area COD 056 in zonas 10, 11 with identical attributes (p121 line 46 zona 10, p121 line 59 zona 11); criterio: pendiente de valuador certificado
  - IXTLAHUACA: multi-zone area COD 025 in zonas 12, 13 with identical attributes (p122 line 32 zona 12, p122 line 48 zona 13); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. Repeticiones en este municipio:
  - IXTLAHUACA: band COD 303 repeated (same street, same value) in p118 line 27 zona 01, p119 line 12 zona 01; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - IXTLAHUACA: band COD 310 repeated (same street, same value) in p118 line 30 zona 01, p119 line 13 zona 01; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 026
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
