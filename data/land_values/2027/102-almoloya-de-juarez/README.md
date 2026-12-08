# Valores de suelo 2027: ALMOLOYA DE JUAREZ (código catastral 102)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 572-583 (las págs. 572 y 583 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 185 |
| Bandas de valor | 3 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - ALMOLOYA DE JUAREZ: multi-zone area COD 002 in zonas 01, 04 with identical attributes (p573 line 11 zona 01, p574 line 43 zona 04); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 012 in zonas 01, 04 with identical attributes (p573 line 28 zona 01, p574 line 56 zona 04); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 014 in zonas 01, 04 with identical attributes (p573 line 34 zona 01, p574 line 59 zona 04); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 030 in zonas 01, 04 with identical attributes (p573 line 53 zona 01, p575 line 11 zona 04); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 076 in zonas 02, 07, 08 with identical attributes (p574 line 25 zona 02, p576 line 17 zona 07, p576 line 27 zona 08); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 200 in zonas 03, 09 with identical attributes (p574 line 31 zona 03, p576 line 45 zona 09); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 009 in zonas 04, 05 with identical attributes (p574 line 49 zona 04, p575 line 35 zona 05); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 103 in zonas 04, 12 with identical attributes (p575 line 25 zona 04, p577 line 56 zona 12); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 104 in zonas 04, 12 with identical attributes (p575 line 28 zona 04, p577 line 59 zona 12); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 206 in zonas 05, 06 with identical attributes (p575 line 56 zona 05, p575 line 62 zona 06); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 207 in zonas 06, 67 with identical attributes (p576 line 11 zona 06, p583 line 39 zona 67); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 077 in zonas 07, 08 with identical attributes (p576 line 20 zona 07, p576 line 30 zona 08); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 192 in zonas 08, 17, 18 with identical attributes (p576 line 33 zona 08, p578 line 62 zona 17, p579 line 23 zona 18); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 105 in zonas 10, 11 with identical attributes (p576 line 55 zona 10, p577 line 29 zona 11); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 160 in zonas 10, 21 with identical attributes (p576 line 64 zona 10, p579 line 65 zona 21); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 043 in zonas 12, 13 with identical attributes (p577 line 47 zona 12, p578 line 23 zona 13); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 177 in zonas 12, 25 with identical attributes (p577 line 65 zona 12, p581 line 31 zona 25); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 036 in zonas 13, 25 with identical attributes (p578 line 17 zona 13, p581 line 11 zona 25); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 079 in zonas 17, 18 with identical attributes (p578 line 56 zona 17, p579 line 14 zona 18); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 156 in zonas 21, 29 with identical attributes (p579 line 53 zona 21, p581 line 58 zona 29); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 165 in zonas 22, 31 with identical attributes (p580 line 23 zona 22, p582 line 14 zona 31); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 154 in zonas 29, 32 with identical attributes (p581 line 52 zona 29, p582 line 24 zona 32); criterio: pendiente de valuador certificado
  - ALMOLOYA DE JUAREZ: multi-zone area COD 057 in zonas 30, 33 with identical attributes (p581 line 64 zona 30, p582 line 27 zona 33); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. En este municipio no hay bandas con COD repetido.

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 102
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
