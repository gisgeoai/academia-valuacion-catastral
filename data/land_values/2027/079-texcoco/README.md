# Valores de suelo 2027: TEXCOCO (código catastral 079)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 357-369 (las págs. 357 y 369 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 173 |
| Bandas de valor | 33 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - TEXCOCO: multi-zone area COD 001 in zonas 01, 02 with identical attributes (p357 line 44 zona 01, p358 line 33 zona 02); criterio: pendiente de valuador certificado
  - TEXCOCO: multi-zone area COD 002 in zonas 01, 02, 03, 49 with identical attributes (p357 line 60 zona 01, p358 line 54 zona 02, p359 line 51 zona 03, p367 line 20 zona 49); criterio: pendiente de valuador certificado
  - TEXCOCO: multi-zone area COD 132 in zonas 01, 49 with identical attributes (p358 line 27 zona 01, p367 line 46 zona 49); criterio: pendiente de valuador certificado
  - TEXCOCO: multi-zone area COD 009 in zonas 02, 49 with identical attributes (p359 line 14 zona 02, p367 line 23 zona 49); criterio: pendiente de valuador certificado
  - TEXCOCO: multi-zone area COD 017 in zonas 02, 52 with identical attributes (p359 line 32 zona 02, p367 line 61 zona 52); criterio: pendiente de valuador certificado
  - TEXCOCO: multi-zone area COD 052 in zonas 03, 14, 15 with identical attributes (p360 line 23 zona 03, p362 line 47 zona 14, p363 line 11 zona 15); criterio: pendiente de valuador certificado
  - TEXCOCO: multi-zone area COD 053 in zonas 03, 15 with identical attributes (p360 line 26 zona 03, p363 line 14 zona 15); criterio: pendiente de valuador certificado
  - TEXCOCO: multi-zone area COD 181 in zonas 06, 07, 09, 11, 12, 13, 17, 18, 19 with identical attributes (p360 line 62 zona 06, p361 line 11 zona 07, p361 line 37 zona 09, p362 line 18 zona 11, p362 line 24 zona 12, p362 line 30 zona 13, p363 line 52 zona 17, p364 line 24 zona 18, p364 line 44 zona 19); criterio: pendiente de valuador certificado
  - TEXCOCO: multi-zone area COD 187 in zonas 06, 07, 08, 09, 11, 12, 13, 16, 17, 18, 19, 38 with identical attributes (p360 line 65 zona 06, p361 line 14 zona 07, p361 line 34 zona 08, p361 line 40 zona 09, p362 line 21 zona 11, p362 line 27 zona 12, p362 line 39 zona 13, p363 line 49 zona 16, p364 line 11 zona 17, p364 line 27 zona 18, p364 line 50 zona 19, p365 line 14 zona 38); criterio: pendiente de valuador certificado
  - TEXCOCO: multi-zone area COD 055 in zonas 08, 14, 16, 52 with identical attributes (p361 line 17 zona 08, p362 line 50 zona 14, p363 line 39 zona 16, p368 line 22 zona 52); criterio: pendiente de valuador certificado
  - TEXCOCO: multi-zone area COD 060 in zonas 08, 57 with identical attributes (p361 line 20 zona 08, p368 line 34 zona 57); criterio: pendiente de valuador certificado
  - TEXCOCO: multi-zone area COD 184 in zonas 13, 19 with identical attributes (p362 line 33 zona 13, p364 line 47 zona 19); criterio: pendiente de valuador certificado
  - TEXCOCO: multi-zone area COD 050 in zonas 14, 15, 16 with identical attributes (p362 line 42 zona 14, p362 line 65 zona 15, p363 line 32 zona 16); criterio: pendiente de valuador certificado
  - TEXCOCO: multi-zone area COD 128 in zonas 14, 52 with identical attributes (p362 line 58 zona 14, p368 line 28 zona 52); criterio: pendiente de valuador certificado
  - TEXCOCO: multi-zone area COD 180 in zonas 16, 18, 19 with identical attributes (p363 line 46 zona 16, p364 line 21 zona 18, p364 line 41 zona 19); criterio: pendiente de valuador certificado
  - TEXCOCO: multi-zone area COD 159 in zonas 18, 19 with identical attributes (p364 line 14 zona 18, p364 line 33 zona 19); criterio: pendiente de valuador certificado
  - TEXCOCO: multi-zone area COD 121 in zonas 38, 40 with identical attributes (p364 line 60 zona 38, p365 line 32 zona 40); criterio: pendiente de valuador certificado
  - TEXCOCO: multi-zone area COD 201 in zonas 38, 57 with identical attributes (p365 line 17 zona 38, p369 line 52 zona 57); criterio: pendiente de valuador certificado
  - TEXCOCO: multi-zone area COD 167 in zonas 40, 42 with identical attributes (p365 line 44 zona 40, p366 line 50 zona 42); criterio: pendiente de valuador certificado
  - TEXCOCO: multi-zone area COD 086 in zonas 42, 45 with identical attributes (p365 line 50 zona 42, p366 line 65 zona 45); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. Repeticiones en este municipio:
  - TEXCOCO: band COD 304 repeated (same street, same value) in p357 line 52 zona 01, p358 line 43 zona 02; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TEXCOCO: band COD 305 repeated (same street, same value) in p357 line 53 zona 01, p358 line 44 zona 02; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TEXCOCO: band COD 307 repeated (same street, same value) in p357 line 54 zona 01, p358 line 46 zona 02; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TEXCOCO: band COD 310 repeated (same street, same value) in p357 line 55 zona 01, p358 line 49 zona 02; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 079
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
