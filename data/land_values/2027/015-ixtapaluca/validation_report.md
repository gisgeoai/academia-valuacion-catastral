# Reporte de validación: IXTAPALUCA (págs. 68-80)

Decreto 386, sha256 del PDF `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292`. Versión del pipeline: `b5cef4d`. Fecha: 2026-12-08.

## V1: APROBADA

Detalle: areas = 111, bands = 60, source_exceptions = 0, errors = 0.

## V2: APROBADA

Detalle: areas_checked = 111, errors = 0.

## V3: APROBADA

Detalle: pages_checked = 13, errors = 0.

## V4: APROBADA

Detalle: errors = 0, warnings = 9.

Advertencias (9), tal como las emite la validación:
- IXTAPALUCA: multi-zone area COD 021 in zonas 01, 05 with identical attributes (p68 line 35 zona 01, p73 line 44 zona 05); criterio: pendiente de valuador certificado
- IXTAPALUCA: multi-zone area COD 053 in zonas 03, 67 with identical attributes (p71 line 14 zona 03, p80 line 11 zona 67); criterio: pendiente de valuador certificado
- IXTAPALUCA: multi-zone area COD 015 in zonas 06, 07 with identical attributes (p74 line 57 zona 06, p76 line 30 zona 07); criterio: pendiente de valuador certificado
- IXTAPALUCA: multi-zone area COD 039 in zonas 13, 67 with identical attributes (p78 line 19 zona 13, p79 line 39 zona 67); criterio: pendiente de valuador certificado
- IXTAPALUCA: band COD 304 repeated (same street, same value) in p74 line 61 zona 06, p76 line 35 zona 07; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- IXTAPALUCA: band COD 308 repeated (same street, same value) in p75 line 44 zona 07, p75 line 55 zona 07; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- IXTAPALUCA: area COD 031 p68 line 62 val_m2 2246.00 (mean 518.13, sd 468.66)
- IXTAPALUCA: area COD 121 p70 line 47 val_m2 2245.00 (mean 518.13, sd 468.66)
- IXTAPALUCA: area COD 011 p72 line 15 val_m2 2245.00 (mean 518.13, sd 468.66)

## V5: APROBADA

Verificación cruzada contra la imagen de la página: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Registros en cuarentena

- Ninguna.

## Registros fuera de alcance

12 registros de otros municipios en las mismas páginas (por ejemplo, de ECATZINGO, pág. 68) no se incluyen.
