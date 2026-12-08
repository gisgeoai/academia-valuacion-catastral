# Valores de suelo 2027: HUIXQUILUCAN (código catastral 095)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 479-489 (las págs. 479 y 489 cambian de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 114 |
| Bandas de valor | 44 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - HUIXQUILUCAN: multi-zone area COD 036 in zonas 01, 02 with identical attributes (p479 line 65 zona 01, p480 line 40 zona 02); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 037 in zonas 01, 02 with identical attributes (p479 line 68 zona 01, p480 line 43 zona 02); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 042 in zonas 01, 03, 04, 05 with identical attributes (p480 line 23 zona 01, p480 line 56 zona 03, p481 line 11 zona 04, p481 line 26 zona 05); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 067 in zonas 02, 03 with identical attributes (p480 line 50 zona 02, p480 line 59 zona 03); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 044 in zonas 04, 05, 09, 11 with identical attributes (p481 line 16 zona 04, p481 line 30 zona 05, p483 line 61 zona 09, p487 line 47 zona 11); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 065 in zonas 04, 05 with identical attributes (p481 line 19 zona 04, p481 line 44 zona 05); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 047 in zonas 05, 06 with identical attributes (p481 line 35 zona 05, p482 line 11 zona 06); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 062 in zonas 05, 06, 11 with identical attributes (p481 line 41 zona 05, p482 line 18 zona 06, p487 line 55 zona 11); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 024 in zonas 06, 12 with identical attributes (p481 line 47 zona 06, p487 line 65 zona 12); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 031 in zonas 06, 11, 12 with identical attributes (p481 line 50 zona 06, p487 line 29 zona 11, p488 line 24 zona 12); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 040 in zonas 06, 09, 11 with identical attributes (p481 line 53 zona 06, p483 line 55 zona 09, p487 line 38 zona 11); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 063 in zonas 06, 07 with identical attributes (p482 line 21 zona 06, p483 line 11 zona 07); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 001 in zonas 07, 08, 10 with identical attributes (p482 line 24 zona 07, p483 line 21 zona 08, p484 line 11 zona 10); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 017 in zonas 07, 10, 14 with identical attributes (p482 line 49 zona 07, p485 line 43 zona 10, p488 line 47 zona 14); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 023 in zonas 07, 10 with identical attributes (p482 line 57 zona 07, p486 line 11 zona 10); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 059 in zonas 07, 10 with identical attributes (p482 line 67 zona 07, p486 line 42 zona 10); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 035 in zonas 09, 11 with identical attributes (p483 line 46 zona 09, p487 line 32 zona 11); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 043 in zonas 09, 11 with identical attributes (p483 line 58 zona 09, p487 line 44 zona 11); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 061 in zonas 09, 11 with identical attributes (p483 line 64 zona 09, p487 line 50 zona 11); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 029 in zonas 11, 12, 13 with identical attributes (p487 line 23 zona 11, p488 line 18 zona 12, p488 line 36 zona 13); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 030 in zonas 11, 12 with identical attributes (p487 line 26 zona 11, p488 line 21 zona 12); criterio: pendiente de valuador certificado
  - HUIXQUILUCAN: multi-zone area COD 002 in zonas 12, 13 with identical attributes (p487 line 58 zona 12, p488 line 33 zona 13); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. En este municipio no hay bandas con COD repetido.

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 095
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
