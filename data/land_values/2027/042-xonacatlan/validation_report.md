# Reporte de validación: XONACATLAN (págs. 211-214)

Decreto 386, sha256 del PDF `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292`. Versión del pipeline: `b5cef4d`. Fecha: 2026-12-08.

## V1: APROBADA

Detalle: areas = 37, bands = 33, source_exceptions = 0, errors = 0.

## V2: APROBADA

Detalle: areas_checked = 37, errors = 0.

## V3: APROBADA

Detalle: pages_checked = 4, errors = 0.

## V4: APROBADA

Detalle: errors = 0, warnings = 3.

Advertencias (3), tal como las emite la validación:
- XONACATLAN: multi-zone area COD 021 in zonas 02, 03 with identical attributes (p213 line 59 zona 02, p214 line 20 zona 03); criterio: pendiente de valuador certificado
- XONACATLAN: band COD 311 repeated (same street, same value) in p211 line 63 zona 01, p212 line 25 zona 01; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- XONACATLAN: area COD 034 p212 line 56 val_m2 1902.00 (mean 359.03, sd 462.04)

## V5: APROBADA

Verificación cruzada contra la imagen de la página: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Registros en cuarentena

- Ninguna.

## Registros fuera de alcance

16 registros de otros municipios en las mismas páginas (por ejemplo, de SAN MATEO ATENCO, pág. 211) no se incluyen.
