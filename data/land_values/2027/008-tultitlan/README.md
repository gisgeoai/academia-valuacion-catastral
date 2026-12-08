# Valores de suelo 2027: TULTITLAN (código catastral 008)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 29-40 (las págs. 29 y 40 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 77 |
| Bandas de valor | 64 |
| Filas en cuarentena | 1 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - TULTITLAN: multi-zone area COD 013 in zonas 01, 18 with identical attributes (p30 line 61 zona 01, p37 line 40 zona 18); criterio: pendiente de valuador certificado
  - TULTITLAN: multi-zone area COD 040 in zonas 01, 08 with identical attributes (p31 line 12 zona 01, p34 line 44 zona 08); criterio: pendiente de valuador certificado
  - TULTITLAN: multi-zone area COD 010 in zonas 05, 15 with identical attributes (p33 line 17 zona 05, p36 line 54 zona 15); criterio: pendiente de valuador certificado
  - TULTITLAN: multi-zone area COD 017 in zonas 05, 06, 13 with identical attributes (p33 line 41 zona 05, p33 line 57 zona 06, p36 line 8 zona 13); criterio: pendiente de valuador certificado
  - TULTITLAN: multi-zone area COD 035 in zonas 05, 13 with identical attributes (p33 line 44 zona 05, p36 line 28 zona 13); criterio: pendiente de valuador certificado
  - TULTITLAN: multi-zone area COD 057 in zonas 05, 08, 15 with identical attributes (p33 line 47 zona 05, p35 line 8 zona 08, p37 line 31 zona 15); criterio: pendiente de valuador certificado
  - TULTITLAN: multi-zone area COD 031 in zonas 06, 13 with identical attributes (p34 line 19 zona 06, p36 line 24 zona 13); criterio: pendiente de valuador certificado
  - TULTITLAN: multi-zone area COD 002 in zonas 11, 18 with identical attributes (p35 line 11 zona 11, p37 line 37 zona 18); criterio: pendiente de valuador certificado
  - TULTITLAN: multi-zone area COD 023 in zonas 12, 13, 18 with identical attributes (p35 line 32 zona 12, p36 line 11 zona 13, p37 line 63 zona 18); criterio: pendiente de valuador certificado
  - TULTITLAN: multi-zone area COD 027 in zonas 12, 13 with identical attributes (p35 line 61 zona 12, p36 line 14 zona 13); criterio: pendiente de valuador certificado
  - TULTITLAN: multi-zone area COD 015 in zonas 14, 15 with identical attributes (p36 line 31 zona 14, p36 line 62 zona 15); criterio: pendiente de valuador certificado
  - TULTITLAN: multi-zone area COD 034 in zonas 21, 22, 25 with identical attributes (p38 line 52 zona 21, p38 line 62 zona 22, p39 line 38 zona 25); criterio: pendiente de valuador certificado
  - TULTITLAN: multi-zone area COD 048 in zonas 21, 22 with identical attributes (p38 line 58 zona 21, p39 line 8 zona 22); criterio: pendiente de valuador certificado
  - TULTITLAN: multi-zone area COD 037 in zonas 22, 23, 25 with identical attributes (p38 line 65 zona 22, p39 line 12 zona 23, p39 line 51 zona 25); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. Repeticiones en este municipio:
  - TULTITLAN: band COD 302 repeated (same street, same value) in p31 line 9 zona 01, p37 line 45 zona 18; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TULTITLAN: band COD 303 repeated (same street, same value) in p31 line 26 zona 01, p34 line 48 zona 08; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TULTITLAN: band COD 316 repeated (same street, same value) in p35 line 46 zona 12, p38 line 12 zona 18; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - TULTITLAN: band COD 333 repeated (same street, same value) in p36 line 35 zona 14, p37 line 9 zona 15; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 008
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
