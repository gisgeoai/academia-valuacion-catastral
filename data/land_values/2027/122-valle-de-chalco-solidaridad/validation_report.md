# Reporte de validación: VALLE DE CHALCO SOLIDARIDAD (págs. 706-715)

Decreto 386, sha256 del PDF `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292`. Versión del pipeline: `b5cef4d`. Fecha: 2026-12-08.

## V1: APROBADA

Detalle: areas = 41, bands = 60, source_exceptions = 0, errors = 0.

## V2: APROBADA

Detalle: areas_checked = 41, errors = 0.

## V3: APROBADA

Detalle: pages_checked = 10, errors = 0.

## V4: APROBADA

Detalle: errors = 0, warnings = 3.

Advertencias (3), tal como las emite la validación:
- VALLE DE CHALCO SOLIDARIDAD: multi-zone area COD 010 in zonas 07, 10 with identical attributes (p711 line 21 zona 07, p714 line 17 zona 10); criterio: pendiente de valuador certificado
- VALLE DE CHALCO SOLIDARIDAD: band COD 351 repeated (same street, same value) in p712 line 37 zona 07, p714 line 21 zona 10; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- VALLE DE CHALCO SOLIDARIDAD: band COD 359 p707 line 25 val_m2 3308.00 (mean 2121.12, sd 266.62)

## V5: APROBADA

Verificación cruzada contra la imagen de la página: 4 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Registros en cuarentena

- Ninguna.

## Registros fuera de alcance

13 registros de otros municipios en las mismas páginas (por ejemplo, de CUAUTITLAN IZCALLI, pág. 706) no se incluyen.
