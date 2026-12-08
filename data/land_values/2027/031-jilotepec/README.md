# Valores de suelo 2027: JILOTEPEC (código catastral 031)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 144-154 (la pág. 154 cambia de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 153 |
| Bandas de valor | 32 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - JILOTEPEC: multi-zone area COD 089 in zonas 01, 07 with identical attributes (p145 line 40 zona 01, p148 line 48 zona 07); criterio: pendiente de valuador certificado
  - JILOTEPEC: multi-zone area COD 018 in zonas 02, 03 with identical attributes (p145 line 46 zona 02, p146 line 42 zona 03); criterio: pendiente de valuador certificado
  - JILOTEPEC: multi-zone area COD 069 in zonas 02, 09 with identical attributes (p145 line 53 zona 02, p149 line 14 zona 09); criterio: pendiente de valuador certificado
  - JILOTEPEC: multi-zone area COD 090 in zonas 02, 11 with identical attributes (p145 line 62 zona 02, p149 line 48 zona 11); criterio: pendiente de valuador certificado
  - JILOTEPEC: multi-zone area COD 014 in zonas 03, 04, 05 with identical attributes (p146 line 31 zona 03, p147 line 26 zona 04, p147 line 65 zona 05); criterio: pendiente de valuador certificado
  - JILOTEPEC: multi-zone area COD 103 in zonas 03, 13 with identical attributes (p147 line 11 zona 03, p150 line 39 zona 13); criterio: pendiente de valuador certificado
  - JILOTEPEC: multi-zone area COD 117 in zonas 03, 04 with identical attributes (p147 line 16 zona 03, p147 line 44 zona 04); criterio: pendiente de valuador certificado
  - JILOTEPEC: multi-zone area COD 013 in zonas 06, 07 with identical attributes (p148 line 28 zona 06, p148 line 41 zona 07); criterio: pendiente de valuador certificado
  - JILOTEPEC: multi-zone area COD 087 in zonas 06, 19 with identical attributes (p148 line 38 zona 06, p152 line 17 zona 19); criterio: pendiente de valuador certificado
  - JILOTEPEC: multi-zone area COD 040 in zonas 10, 21 with identical attributes (p149 line 32 zona 10, p152 line 32 zona 21); criterio: pendiente de valuador certificado
  - JILOTEPEC: multi-zone area COD 072 in zonas 10, 11 with identical attributes (p149 line 35 zona 10, p149 line 44 zona 11); criterio: pendiente de valuador certificado
  - JILOTEPEC: multi-zone area COD 108 in zonas 14, 15 with identical attributes (p150 line 50 zona 14, p151 line 14 zona 15); criterio: pendiente de valuador certificado
  - JILOTEPEC: multi-zone area COD 109 in zonas 14, 15 with identical attributes (p150 line 55 zona 14, p151 line 18 zona 15); criterio: pendiente de valuador certificado
  - JILOTEPEC: multi-zone area COD 110 in zonas 15, 25 with identical attributes (p151 line 21 zona 15, p153 line 38 zona 25); criterio: pendiente de valuador certificado
  - JILOTEPEC: multi-zone area COD 113 in zonas 15, 28 with identical attributes (p151 line 24 zona 15, p154 line 23 zona 28); criterio: pendiente de valuador certificado
  - JILOTEPEC: multi-zone area COD 105 in zonas 27, 28 with identical attributes (p153 line 59 zona 27, p154 line 14 zona 28); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. Repeticiones en este municipio:
  - JILOTEPEC: band COD 313 repeated (same street, same value) in p144 line 63 zona 01, p145 line 15 zona 01; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - JILOTEPEC: band COD 326 repeated (same street, same value) in p146 line 21 zona 03, p146 line 28 zona 03; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 031
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
