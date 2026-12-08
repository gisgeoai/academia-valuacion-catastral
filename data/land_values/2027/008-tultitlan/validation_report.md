# Reporte de validación: TULTITLAN (págs. 29-40)

Decreto 386, sha256 del PDF `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292`. Versión del pipeline: `b5cef4d`. Fecha: 2026-12-08.

## V1: APROBADA

Detalle: areas = 78, bands = 64, source_exceptions = 1, errors = 0.

Excepciones de fuente documentadas (`source_exceptions.csv`):
- p31 line 52 area COD 060: documented source exception, val_m2 0.0 (quarantine; verified 2026-12-04)

## V2: APROBADA

Detalle: areas_checked = 77, errors = 0.

## V3: APROBADA

Detalle: pages_checked = 12, errors = 0.

## V4: APROBADA

Detalle: errors = 0, warnings = 21.

Advertencias (21), tal como las emite la validación:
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
- TULTITLAN: band COD 302 repeated (same street, same value) in p31 line 9 zona 01, p37 line 45 zona 18; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- TULTITLAN: band COD 303 repeated (same street, same value) in p31 line 26 zona 01, p34 line 48 zona 08; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- TULTITLAN: band COD 316 repeated (same street, same value) in p35 line 46 zona 12, p38 line 12 zona 18; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- TULTITLAN: band COD 333 repeated (same street, same value) in p36 line 35 zona 14, p37 line 9 zona 15; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- TULTITLAN: area COD 057 p33 line 47 val_m2 29.00 (mean 2005.69, sd 577.48)
- TULTITLAN: area COD 057 p35 line 8 val_m2 29.00 (mean 2005.69, sd 577.48)
- TULTITLAN: area COD 057 p37 line 31 val_m2 29.00 (mean 2005.69, sd 577.48)

## V5: APROBADA

Verificación cruzada contra la imagen de la página: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Registros en cuarentena

- pág. 31, línea 52: área zona 01 COD 060, val_m2 0.0

## Registros fuera de alcance

37 registros de otros municipios en las mismas páginas (por ejemplo, de TULTEPEC, pág. 29) no se incluyen.
