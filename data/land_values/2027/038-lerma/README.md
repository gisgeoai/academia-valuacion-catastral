# Valores de suelo 2027: LERMA (código catastral 038)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 180-194 (las págs. 180 y 194 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 207 |
| Bandas de valor | 52 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - LERMA: multi-zone area COD 079 in zonas 01, 03 with identical attributes (p181 line 30 zona 01, p184 line 22 zona 03); criterio: pendiente de valuador certificado
  - LERMA: multi-zone area COD 090 in zonas 01, 15 with identical attributes (p182 line 17 zona 01, p187 line 48 zona 15); criterio: pendiente de valuador certificado
  - LERMA: multi-zone area COD 093 in zonas 04, 07 with identical attributes (p184 line 58 zona 04, p184 line 65 zona 07); criterio: pendiente de valuador certificado
  - LERMA: multi-zone area COD 006 in zonas 08, 09 with identical attributes (p185 line 23 zona 08, p185 line 44 zona 09); criterio: pendiente de valuador certificado
  - LERMA: multi-zone area COD 008 in zonas 14, 47 with identical attributes (p186 line 44 zona 14, p192 line 22 zona 47); criterio: pendiente de valuador certificado
  - LERMA: multi-zone area COD 067 in zonas 14, 47 with identical attributes (p187 line 30 zona 14, p193 line 37 zona 47); criterio: pendiente de valuador certificado
  - LERMA: multi-zone area COD 112 in zonas 14, 16, 17, 21, 22, 48 with identical attributes (p187 line 36 zona 14, p188 line 14 zona 16, p188 line 25 zona 17, p189 line 64 zona 21, p190 line 23 zona 22, p194 line 11 zona 48); criterio: pendiente de valuador certificado
  - LERMA: multi-zone area COD 114 in zonas 14, 16, 17, 19, 20, 21, 24, 25, 48 with identical attributes (p187 line 39 zona 14, p188 line 17 zona 16, p188 line 28 zona 17, p188 line 57 zona 19, p189 line 42 zona 20, p190 line 11 zona 21, p191 line 32 zona 24, p192 line 11 zona 25, p194 line 14 zona 48); criterio: pendiente de valuador certificado
  - LERMA: multi-zone area COD 049 in zonas 16, 47 with identical attributes (p187 line 64 zona 16, p192 line 44 zona 47); criterio: pendiente de valuador certificado
  - LERMA: multi-zone area COD 109 in zonas 16, 18, 19 with identical attributes (p188 line 11 zona 16, p188 line 38 zona 18, p188 line 54 zona 19); criterio: pendiente de valuador certificado
  - LERMA: multi-zone area COD 160 in zonas 17, 22 with identical attributes (p188 line 31 zona 17, p190 line 32 zona 22); criterio: pendiente de valuador certificado
  - LERMA: multi-zone area COD 044 in zonas 19, 20 with identical attributes (p188 line 48 zona 19, p189 line 39 zona 20); criterio: pendiente de valuador certificado
  - LERMA: multi-zone area COD 017 in zonas 20, 24 with identical attributes (p189 line 11 zona 20, p190 line 60 zona 24); criterio: pendiente de valuador certificado
  - LERMA: multi-zone area COD 021 in zonas 20, 23 with identical attributes (p189 line 14 zona 20, p190 line 44 zona 23); criterio: pendiente de valuador certificado
  - LERMA: multi-zone area COD 028 in zonas 20, 24 with identical attributes (p189 line 21 zona 20, p190 line 63 zona 24); criterio: pendiente de valuador certificado
  - LERMA: multi-zone area COD 031 in zonas 20, 24 with identical attributes (p189 line 24 zona 20, p191 line 14 zona 24); criterio: pendiente de valuador certificado
  - LERMA: multi-zone area COD 036 in zonas 20, 24 with identical attributes (p189 line 33 zona 20, p191 line 17 zona 24); criterio: pendiente de valuador certificado
  - LERMA: multi-zone area COD 037 in zonas 24, 25 with identical attributes (p191 line 22 zona 24, p191 line 47 zona 25); criterio: pendiente de valuador certificado
  - LERMA: multi-zone area COD 111 in zonas 24, 25, 26 with identical attributes (p191 line 29 zona 24, p191 line 59 zona 25, p192 line 19 zona 26); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. Repeticiones en este municipio:
  - LERMA: band COD 345 repeated (same street, same value) in p185 line 28 zona 08, p185 line 48 zona 09; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 038
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
