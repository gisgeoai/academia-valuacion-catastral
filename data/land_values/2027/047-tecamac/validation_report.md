# Reporte de validación: TECAMAC (págs. 236-248)

Decreto 386, sha256 del PDF `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292`. Versión del pipeline: `b5cef4d`. Fecha: 2026-12-08.

## V1: APROBADA

Detalle: areas = 128, bands = 84, source_exceptions = 0, errors = 0.

## V2: APROBADA

Detalle: areas_checked = 128, errors = 0.

## V3: APROBADA

Detalle: pages_checked = 13, errors = 0.

## V4: APROBADA

Detalle: errors = 0, warnings = 7.

Advertencias (7), tal como las emite la validación:
- TECAMAC: multi-zone area COD 001 in zonas 01, 02, 26, 50 with identical attributes (p236 line 23 zona 01, p237 line 53 zona 02, p243 line 36 zona 26, p247 line 58 zona 50); criterio: pendiente de valuador certificado
- TECAMAC: multi-zone area COD 093 in zonas 03, 32 with identical attributes (p238 line 68 zona 03, p245 line 29 zona 32); criterio: pendiente de valuador certificado
- TECAMAC: multi-zone area COD 054 in zonas 08, 10 with identical attributes (p241 line 56 zona 08, p242 line 41 zona 10); criterio: pendiente de valuador certificado
- TECAMAC: multi-zone area COD 003 in zonas 26, 40 with identical attributes (p243 line 39 zona 26, p246 line 14 zona 40); criterio: pendiente de valuador certificado
- TECAMAC: multi-zone area COD 090 in zonas 32, 44 with identical attributes (p245 line 26 zona 32, p247 line 45 zona 44); criterio: pendiente de valuador certificado
- TECAMAC: multi-zone area COD 022 in zonas 40, 50 with identical attributes (p246 line 18 zona 40, p248 line 25 zona 50); criterio: pendiente de valuador certificado
- TECAMAC: band COD 354 repeated (same street, same value) in p245 line 19 zona 32, p245 line 53 zona 32; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## V5: APROBADA

Verificación cruzada contra la imagen de la página: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Registros en cuarentena

- Ninguna.

## Registros fuera de alcance

2 registros de otros municipios en las mismas páginas (por ejemplo, de SAN MARTIN DE LAS PIRAMIDES, pág. 236) no se incluyen.
