# Reporte de validación: TEXCALTITLAN (págs. 265-269)

Decreto 386, sha256 del PDF `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292`. Versión del pipeline: `b5cef4d`. Fecha: 2026-12-08.

## V1: APROBADA

Detalle: areas = 65, bands = 10, source_exceptions = 0, errors = 0.

## V2: APROBADA

Detalle: areas_checked = 65, errors = 0.

## V3: APROBADA

Detalle: pages_checked = 5, errors = 0.

## V4: APROBADA

Detalle: errors = 0, warnings = 15.

Advertencias (15), tal como las emite la validación:
- TEXCALTITLAN: multi-zone area COD 005 in zonas 01, 02, 03, 04 with identical attributes (p266 line 32 zona 01, p267 line 11 zona 02, p267 line 29 zona 03, p267 line 48 zona 04); criterio: pendiente de valuador certificado
- TEXCALTITLAN: multi-zone area COD 039 in zonas 01, 04 with identical attributes (p266 line 60 zona 01, p267 line 66 zona 04); criterio: pendiente de valuador certificado
- TEXCALTITLAN: multi-zone area COD 043 in zonas 01, 02, 09 with identical attributes (p266 line 63 zona 01, p267 line 23 zona 02, p269 line 23 zona 09); criterio: pendiente de valuador certificado
- TEXCALTITLAN: multi-zone area COD 046 in zonas 01, 02, 03 with identical attributes (p266 line 66 zona 01, p267 line 26 zona 02, p267 line 45 zona 03); criterio: pendiente de valuador certificado
- TEXCALTITLAN: multi-zone area COD 040 in zonas 02, 03 with identical attributes (p267 line 14 zona 02, p267 line 38 zona 03); criterio: pendiente de valuador certificado
- TEXCALTITLAN: multi-zone area COD 042 in zonas 02, 09 with identical attributes (p267 line 20 zona 02, p269 line 20 zona 09); criterio: pendiente de valuador certificado
- TEXCALTITLAN: multi-zone area COD 036 in zonas 03, 04 with identical attributes (p267 line 32 zona 03, p267 line 60 zona 04); criterio: pendiente de valuador certificado
- TEXCALTITLAN: multi-zone area COD 037 in zonas 03, 04 with identical attributes (p267 line 35 zona 03, p267 line 63 zona 04); criterio: pendiente de valuador certificado
- TEXCALTITLAN: multi-zone area COD 035 in zonas 04, 07 with identical attributes (p267 line 57 zona 04, p268 line 51 zona 07); criterio: pendiente de valuador certificado
- TEXCALTITLAN: multi-zone area COD 016 in zonas 06, 08 with identical attributes (p268 line 30 zona 06, p268 line 57 zona 08); criterio: pendiente de valuador certificado
- TEXCALTITLAN: multi-zone area COD 026 in zonas 06, 09 with identical attributes (p268 line 45 zona 06, p269 line 14 zona 09); criterio: pendiente de valuador certificado
- TEXCALTITLAN: multi-zone area COD 027 in zonas 06, 09, 10 with identical attributes (p268 line 48 zona 06, p269 line 17 zona 09, p269 line 29 zona 10); criterio: pendiente de valuador certificado
- TEXCALTITLAN: band COD 302 repeated (same street, same value) in p265 line 69 zona 01, p266 line 17 zona 01; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- TEXCALTITLAN: area COD 001 p265 line 63 val_m2 344.00 (mean 30.83, sd 58.60)
- TEXCALTITLAN: area COD 008 p266 line 41 val_m2 222.00 (mean 30.83, sd 58.60)

## V5: APROBADA

Verificación cruzada contra la imagen de la página: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Registros en cuarentena

- Ninguna.

## Registros fuera de alcance

22 registros de otros municipios en las mismas páginas (por ejemplo, de AMATEPEC, pág. 265) no se incluyen.
