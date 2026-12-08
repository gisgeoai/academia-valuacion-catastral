# Valores de suelo 2027: CHALCO (código catastral 009)

Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Sin datos institucionales ni personales.

## Procedencia

| Dato | Valor |
| --- | --- |
| Páginas del PDF | 40-56 (la pág. 40 cambia de municipio a mitad de página; solo se toman las filas de este municipio) |
| sha256 del PDF | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Versión del pipeline | `b5cef4d` |
| Fecha de extracción | 2026-12-08 |
| Áreas homogéneas | 145 |
| Bandas de valor | 142 |
| Filas en cuarentena | 0 |

## Archivos

- `homogeneous_areas.csv`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra página (vacío si no hay).
- `value_bands.csv`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle (`street_key`): no se inventan.
- `validation_report.md`: resultados de V1-V5 y advertencias exactas.
- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador (`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.

## Notas de criterio

- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). criterio: pendiente de valuador certificado.
  - CHALCO: multi-zone area COD 002 in zonas 01, 02, 03 with identical attributes (p40 line 24 zona 01, p42 line 41 zona 02, p43 line 36 zona 03); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 003 in zonas 01, 02 with identical attributes (p40 line 59 zona 01, p42 line 53 zona 02); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 009 in zonas 01, 06 with identical attributes (p41 line 17 zona 01, p45 line 46 zona 06); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 125 in zonas 01, 08 with identical attributes (p41 line 62 zona 01, p47 line 49 zona 08); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 133 in zonas 01, 04 with identical attributes (p41 line 65 zona 01, p45 line 20 zona 04); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 137 in zonas 01, 02 with identical attributes (p42 line 11 zona 01, p43 line 30 zona 02); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 221 in zonas 01, 08 with identical attributes (p42 line 34 zona 01, p47 line 62 zona 08); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 105 in zonas 04, 05 with identical attributes (p44 line 31 zona 04, p45 line 26 zona 05); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 140 in zonas 04, 05 with identical attributes (p45 line 23 zona 04, p45 line 37 zona 05); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 123 in zonas 06, 12 with identical attributes (p45 line 63 zona 06, p49 line 15 zona 12); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 014 in zonas 08, 12 with identical attributes (p47 line 28 zona 08, p48 line 48 zona 12); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 144 in zonas 08, 12 with identical attributes (p47 line 59 zona 08, p49 line 40 zona 12); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 158 in zonas 12, 14 with identical attributes (p49 line 43 zona 12, p50 line 11 zona 14); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 180 in zonas 12, 14 with identical attributes (p49 line 46 zona 12, p50 line 14 zona 14); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 163 in zonas 38, 40 with identical attributes (p50 line 48 zona 38, p51 line 31 zona 40); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 151 in zonas 40, 67 with identical attributes (p51 line 28 zona 40, p52 line 57 zona 67); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 200 in zonas 40, 77, 78 with identical attributes (p52 line 17 zona 40, p55 line 28 zona 77, p56 line 53 zona 78); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 201 in zonas 40, 78 with identical attributes (p52 line 20 zona 40, p56 line 56 zona 78); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 149 in zonas 41, 42, 43, 70 with identical attributes (p52 line 32 zona 41, p52 line 33 zona 42, p52 line 39 zona 43, p53 line 31 zona 70); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 029 in zonas 43, 67 with identical attributes (p52 line 36 zona 43, p52 line 42 zona 67); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 152 in zonas 67, 70 with identical attributes (p52 line 60 zona 67, p53 line 34 zona 70); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 153 in zonas 67, 73 with identical attributes (p52 line 63 zona 67, p53 line 61 zona 73); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 189 in zonas 73, 78 with identical attributes (p54 line 16 zona 73, p56 line 50 zona 78); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 217 in zonas 73, 78 with identical attributes (p54 line 25 zona 73, p56 line 62 zona 78); criterio: pendiente de valuador certificado
  - CHALCO: multi-zone area COD 020 in zonas 77, 78 with identical attributes (p54 line 57 zona 77, p55 line 60 zona 78); criterio: pendiente de valuador certificado
- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). criterio: pendiente de valuador certificado. Repeticiones en este municipio:
  - CHALCO: band COD 371 repeated (same street, same value) in p40 line 49 zona 01, p41 line 24 zona 01; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - CHALCO: band COD 437 repeated (same street, same value) in p43 line 45 zona 03, p44 line 25 zona 03; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
  - CHALCO: band COD 316 repeated (same street, same value) in p44 line 56 zona 04, p45 line 32 zona 05; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## Validación

**V1-V5 aprobadas** (ver `validation_report.md`). V5: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Cómo se regeneró

```
python3 -I data-pipeline/build_land_values.py --municipality 009
```
Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline de este archivo y del reporte.
