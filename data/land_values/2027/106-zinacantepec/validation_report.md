# Reporte de validación: ZINACANTEPEC (págs. 626-637)

Decreto 386, sha256 del PDF `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292`. Versión del pipeline: `b5cef4d`. Fecha: 2026-12-08.

## V1: APROBADA

Detalle: areas = 165, bands = 30, source_exceptions = 0, errors = 0.

## V2: APROBADA

Detalle: areas_checked = 165, errors = 0.

## V3: APROBADA

Detalle: pages_checked = 12, errors = 0.

## V4: APROBADA

Detalle: errors = 0, warnings = 17.

Advertencias (17), tal como las emite la validación:
- ZINACANTEPEC: multi-zone area COD 051 in zonas 01, 08 with identical attributes (p626 line 55 zona 01, p633 line 11 zona 08); criterio: pendiente de valuador certificado
- ZINACANTEPEC: multi-zone area COD 093 in zonas 01, 03 with identical attributes (p627 line 20 zona 01, p630 line 44 zona 03); criterio: pendiente de valuador certificado
- ZINACANTEPEC: multi-zone area COD 120 in zonas 01, 08 with identical attributes (p627 line 36 zona 01, p633 line 41 zona 08); criterio: pendiente de valuador certificado
- ZINACANTEPEC: multi-zone area COD 046 in zonas 02, 81 with identical attributes (p628 line 14 zona 02, p635 line 56 zona 81); criterio: pendiente de valuador certificado
- ZINACANTEPEC: multi-zone area COD 108 in zonas 03, 08 with identical attributes (p630 line 64 zona 03, p633 line 38 zona 08); criterio: pendiente de valuador certificado
- ZINACANTEPEC: multi-zone area COD 059 in zonas 05, 16 with identical attributes (p631 line 54 zona 05, p634 line 43 zona 16); criterio: pendiente de valuador certificado
- ZINACANTEPEC: multi-zone area COD 063 in zonas 06, 11 with identical attributes (p632 line 14 zona 06, p634 line 17 zona 11); criterio: pendiente de valuador certificado
- ZINACANTEPEC: multi-zone area COD 142 in zonas 06, 11 with identical attributes (p632 line 23 zona 06, p634 line 29 zona 11); criterio: pendiente de valuador certificado
- ZINACANTEPEC: multi-zone area COD 156 in zonas 16, 18 with identical attributes (p634 line 51 zona 16, p634 line 57 zona 18); criterio: pendiente de valuador certificado
- ZINACANTEPEC: band COD 309 repeated (same street, same value) in p627 line 40 zona 01, p633 line 46 zona 08; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- ZINACANTEPEC: band COD 310 repeated (same street, same value) in p627 line 41 zona 01, p633 line 47 zona 08; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- ZINACANTEPEC: area COD 002 p626 line 36 val_m2 2867.00 (mean 597.76, sd 687.33)
- ZINACANTEPEC: area COD 096 p627 line 23 val_m2 3811.00 (mean 597.76, sd 687.33)
- ZINACANTEPEC: area COD 018 p629 line 11 val_m2 3758.00 (mean 597.76, sd 687.33)
- ZINACANTEPEC: area COD 019 p629 line 14 val_m2 3062.00 (mean 597.76, sd 687.33)
- ZINACANTEPEC: area COD 082 p630 line 34 val_m2 4164.00 (mean 597.76, sd 687.33)
- ZINACANTEPEC: area COD 103 p635 line 17 val_m2 3202.00 (mean 597.76, sd 687.33)

## V5: APROBADA

Verificación cruzada contra la imagen de la página: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Registros en cuarentena

- Ninguna.

## Registros fuera de alcance

14 registros de otros municipios en las mismas páginas (por ejemplo, de VILLA VICTORIA, pág. 626) no se incluyen.
