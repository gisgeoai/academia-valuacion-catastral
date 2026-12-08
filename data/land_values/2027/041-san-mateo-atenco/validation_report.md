# Reporte de validación: SAN MATEO ATENCO (págs. 205-211)

Decreto 386, sha256 del PDF `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292`. Versión del pipeline: `b5cef4d`. Fecha: 2026-12-08.

## V1: APROBADA

Detalle: areas = 76, bands = 44, source_exceptions = 0, errors = 0.

## V2: APROBADA

Detalle: areas_checked = 76, errors = 0.

## V3: APROBADA

Detalle: pages_checked = 7, errors = 0.

## V4: APROBADA

Detalle: errors = 0, warnings = 7.

Advertencias (7), tal como las emite la validación:
- SAN MATEO ATENCO: multi-zone area COD 006 in zonas 01, 02 with identical attributes (p205 line 49 zona 01, p206 line 44 zona 02); criterio: pendiente de valuador certificado
- SAN MATEO ATENCO: multi-zone area COD 020 in zonas 01, 02 with identical attributes (p206 line 11 zona 01, p206 line 56 zona 02); criterio: pendiente de valuador certificado
- SAN MATEO ATENCO: multi-zone area COD 080 in zonas 01, 04 with identical attributes (p206 line 41 zona 01, p209 line 47 zona 04); criterio: pendiente de valuador certificado
- SAN MATEO ATENCO: multi-zone area COD 010 in zonas 05, 13 with identical attributes (p210 line 29 zona 05, p210 line 58 zona 13); criterio: pendiente de valuador certificado
- SAN MATEO ATENCO: band COD 339 repeated (same street, same value) in p208 line 28 zona 04, p208 line 56 zona 04; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- SAN MATEO ATENCO: band COD 302 repeated (same street, same value) in p210 line 34 zona 05, p210 line 63 zona 13; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- SAN MATEO ATENCO: band COD 318 repeated (same street, same value) in p210 line 35 zona 05, p210 line 65 zona 13; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado

## V5: APROBADA

Verificación cruzada contra la imagen de la página: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Registros en cuarentena

- Ninguna.

## Registros fuera de alcance

26 registros de otros municipios en las mismas páginas (por ejemplo, de XONACATLAN, pág. 211) no se incluyen.
