# Valores de suelo 2027: ACAMBAY (código catastral 023)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 99-105 (la pág. 99 cambia de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 108 |
| Bandas de valor | 17 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - ACAMBAY: multi-zone area COD 002 in zonas 01, 02 with identical attributes (p99 line 50 zona 01, p100 line 37 zona 02); criterio: pendiente de valuador certificado
  - ACAMBAY: multi-zone area COD 008 in zonas 01, 03, 04 with identical attributes (p99 line 62 zona 01, p101 line 14 zona 03, p101 line 29 zona 04); criterio: pendiente de valuador certificado
  - ACAMBAY: multi-zone area COD 054 in zonas 01, 02, 07 with identical attributes (p100 line 17 zona 01, p100 line 61 zona 02, p102 line 26 zona 07); criterio: pendiente de valuador certificado
  - ACAMBAY: multi-zone area COD 055 in zonas 01, 02, 03, 07, 09, 10, 11 with identical attributes (p100 line 20 zona 01, p100 line 64 zona 02, p101 line 17 zona 03, p102 line 29 zona 07, p102 line 53 zona 09, p102 line 55 zona 10, p102 line 64 zona 11); criterio: pendiente de valuador certificado
  - ACAMBAY: multi-zone area COD 042 in zonas 02, 07 with identical attributes (p100 line 55 zona 02, p101 line 65 zona 07); criterio: pendiente de valuador certificado
  - ACAMBAY: multi-zone area COD 048 in zonas 02, 07 with identical attributes (p100 line 58 zona 02, p102 line 20 zona 07); criterio: pendiente de valuador certificado
  - ACAMBAY: multi-zone area COD 061 in zonas 04, 11, 12 with identical attributes (p101 line 32 zona 04, p103 line 22 zona 11, p103 line 28 zona 12); criterio: pendiente de valuador certificado
  - ACAMBAY: multi-zone area COD 036 in zonas 06, 17, 18, 19, 20 with identical attributes (p101 line 56 zona 06, p104 line 24 zona 17, p104 line 25 zona 18, p104 line 37 zona 19, p104 line 38 zona 20); criterio: pendiente de valuador certificado
  - ACAMBAY: multi-zone area COD 050 in zonas 07, 08, 25 with identical attributes (p102 line 23 zona 07, p102 line 35 zona 08, p105 line 53 zona 25); criterio: pendiente de valuador certificado
  - ACAMBAY: multi-zone area COD 080 in zonas 11, 12, 21 with identical attributes (p103 line 25 zona 11, p103 line 40 zona 12, p105 line 11 zona 21); criterio: pendiente de valuador certificado
  - ACAMBAY: multi-zone area COD 031 in zonas 16, 17 with identical attributes (p103 line 55 zona 16, p103 line 65 zona 17); criterio: pendiente de valuador certificado
  - ACAMBAY: multi-zone area COD 039 in zonas 18, 20 with identical attributes (p104 line 31 zona 18, p104 line 41 zona 20); criterio: pendiente de valuador certificado
  - ACAMBAY: multi-zone area COD 017 in zonas 21, 22 with identical attributes (p104 line 64 zona 21, p105 line 21 zona 22); criterio: pendiente de valuador certificado
  - ACAMBAY: multi-zone area COD 023 in zonas 21, 22 with identical attributes (p104 line 67 zona 21, p105 line 32 zona 22); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. Repeticiones en este municipio:
  - ACAMBAY: band COD 316 repeated (same street, same value) in p99 line 47 zona 01, p99 line 66 zona 01; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 023
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
