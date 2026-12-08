# Reporte de validación: OTUMBA (págs. 214-219)

Decreto 386, sha256 del PDF `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292`. Versión del pipeline: `b5cef4d`. Fecha: 2026-12-08.

## V1: APROBADA

Detalle: areas = 78, bands = 14, source_exceptions = 0, errors = 0.

## V2: APROBADA

Detalle: areas_checked = 78, errors = 0.

## V3: APROBADA

Detalle: pages_checked = 6, errors = 0.

## V4: APROBADA

Detalle: errors = 0, warnings = 4.

Advertencias (4), tal como las emite la validación:
- OTUMBA: band COD 300 repeated (same street, same value) in p214 line 49 zona 01, p215 line 24 zona 01, p215 line 54 zona 01; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- OTUMBA: area COD 003 p215 line 11 val_m2 803.00 (mean 124.48, sd 194.49)
- OTUMBA: area COD 025 p215 line 46 val_m2 803.00 (mean 124.48, sd 194.49)
- OTUMBA: band COD 301 p214 line 50 val_m2 757.00 (mean 735.64, sd 5.92)

## V5: APROBADA

Verificación cruzada contra la imagen de la página: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Registros en cuarentena

- Ninguna.

## Registros fuera de alcance

8 registros de otros municipios en las mismas páginas (por ejemplo, de XONACATLAN, pág. 214) no se incluyen.
