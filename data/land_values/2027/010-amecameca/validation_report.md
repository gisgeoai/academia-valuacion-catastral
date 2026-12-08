# Reporte de validación: AMECAMECA (págs. 57-62)

Decreto 386, sha256 del PDF `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292`. Versión del pipeline: `b5cef4d`. Fecha: 2026-12-08.

## V1: APROBADA

Detalle: areas = 53, bands = 67, source_exceptions = 0, errors = 0.

## V2: APROBADA

Detalle: areas_checked = 53, errors = 0.

## V3: APROBADA

Detalle: pages_checked = 6, errors = 0.

## V4: APROBADA

Detalle: errors = 0, warnings = 7.

Advertencias (7), tal como las emite la validación:
- AMECAMECA: multi-zone area COD 053 in zonas 01, 04 with identical attributes (p58 line 61 zona 01, p59 line 46 zona 04); criterio: pendiente de valuador certificado
- AMECAMECA: multi-zone area COD 061 in zonas 01, 08 with identical attributes (p58 line 64 zona 01, p60 line 36 zona 08); criterio: pendiente de valuador certificado
- AMECAMECA: multi-zone area COD 059 in zonas 03, 06, 07 with identical attributes (p59 line 26 zona 03, p60 line 17 zona 06, p60 line 18 zona 07); criterio: pendiente de valuador certificado
- AMECAMECA: multi-zone area COD 062 in zonas 04, 08 with identical attributes (p59 line 50 zona 04, p60 line 39 zona 08); criterio: pendiente de valuador certificado
- AMECAMECA: multi-zone area COD 056 in zonas 06, 10 with identical attributes (p60 line 14 zona 06, p60 line 57 zona 10); criterio: pendiente de valuador certificado
- AMECAMECA: band COD 371 repeated (same street, same value) in p57 line 67 zona 01, p58 line 52 zona 01; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- AMECAMECA: area COD 004 p57 line 43 val_m2 920.00 (mean 155.56, sd 221.11)

## V5: APROBADA

Verificación cruzada contra la imagen de la página: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Registros en cuarentena

- Ninguna.

## Registros fuera de alcance

11 registros de otros municipios en las mismas páginas (por ejemplo, de ATLAUTLA, pág. 62) no se incluyen.
