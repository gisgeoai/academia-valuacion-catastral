# Reporte de validación: LA PAZ (págs. 397-403)

Decreto 386, sha256 del PDF `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292`. Versión del pipeline: `b5cef4d`. Fecha: 2026-12-08.

## V1: APROBADA

Detalle: areas = 34, bands = 45, source_exceptions = 0, errors = 0.

## V2: APROBADA

Detalle: areas_checked = 34, errors = 0.

## V3: APROBADA

Detalle: pages_checked = 7, errors = 0.

## V4: APROBADA

Detalle: errors = 0, warnings = 7.

Advertencias (7), tal como las emite la validación:
- LA PAZ: multi-zone area COD 004 in zonas 01, 03, 04 with identical attributes (p397 line 43 zona 01, p399 line 34 zona 03, p401 line 15 zona 04); criterio: pendiente de valuador certificado
- LA PAZ: multi-zone area COD 017 in zonas 01, 03 with identical attributes (p397 line 56 zona 01, p399 line 42 zona 03); criterio: pendiente de valuador certificado
- LA PAZ: multi-zone area COD 027 in zonas 01, 03 with identical attributes (p397 line 59 zona 01, p400 line 21 zona 03); criterio: pendiente de valuador certificado
- LA PAZ: multi-zone area COD 034 in zonas 03, 04 with identical attributes (p400 line 31 zona 03, p402 line 58 zona 04); criterio: pendiente de valuador certificado
- LA PAZ: multi-zone area COD 035 in zonas 03, 04 with identical attributes (p400 line 34 zona 03, p402 line 61 zona 04); criterio: pendiente de valuador certificado
- LA PAZ: band COD 306 repeated (same street, same value) in p397 line 48 zona 01, p399 line 39 zona 03; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- LA PAZ: band COD 323 repeated (same street, same value) in p398 line 49 zona 02, p399 line 28 zona 02; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## V5: APROBADA

Verificación cruzada contra la imagen de la página: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Registros en cuarentena

- Ninguna.

## Registros fuera de alcance

8 registros de otros municipios en las mismas páginas (por ejemplo, de CHIMALHUACAN, pág. 397) no se incluyen.
