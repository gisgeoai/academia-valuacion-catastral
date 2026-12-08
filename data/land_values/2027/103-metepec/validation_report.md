# Reporte de validación: METEPEC (págs. 583-615)

Decreto 386, sha256 del PDF `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292`. Versión del pipeline: `b5cef4d`. Fecha: 2026-12-08.

## V1: APROBADA

Detalle: areas = 506, bands = 78, source_exceptions = 0, errors = 0.

## V2: APROBADA

Detalle: areas_checked = 506, errors = 0.

## V3: APROBADA

Detalle: pages_checked = 33, errors = 0.

## V4: APROBADA

Detalle: errors = 0, warnings = 19.

Advertencias (19), tal como las emite la validación:
- METEPEC: multi-zone area COD 005 in zonas 01, 06 with identical attributes (p584 line 15 zona 01, p598 line 47 zona 06); criterio: pendiente de valuador certificado
- METEPEC: multi-zone area COD 022 in zonas 01, 06 with identical attributes (p584 line 63 zona 01, p598 line 65 zona 06); criterio: pendiente de valuador certificado
- METEPEC: multi-zone area COD 026 in zonas 01, 04 with identical attributes (p585 line 14 zona 01, p595 line 35 zona 04); criterio: pendiente de valuador certificado
- METEPEC: multi-zone area COD 027 in zonas 01, 04, 05 with identical attributes (p585 line 17 zona 01, p595 line 42 zona 04, p597 line 29 zona 05); criterio: pendiente de valuador certificado
- METEPEC: multi-zone area COD 089 in zonas 01, 04 with identical attributes (p585 line 67 zona 01, p596 line 37 zona 04); criterio: pendiente de valuador certificado
- METEPEC: multi-zone area COD 394 in zonas 01, 05 with identical attributes (p589 line 50 zona 01, p598 line 41 zona 05); criterio: pendiente de valuador certificado
- METEPEC: multi-zone area COD 116 in zonas 02, 03, 10 with identical attributes (p591 line 14 zona 02, p593 line 52 zona 03, p610 line 48 zona 10); criterio: pendiente de valuador certificado
- METEPEC: multi-zone area COD 182 in zonas 02, 14 with identical attributes (p591 line 41 zona 02, p612 line 31 zona 14); criterio: pendiente de valuador certificado
- METEPEC: multi-zone area COD 294 in zonas 02, 08 with identical attributes (p592 line 14 zona 02, p607 line 44 zona 08); criterio: pendiente de valuador certificado
- METEPEC: multi-zone area COD 168 in zonas 07, 08 with identical attributes (p603 line 65 zona 07, p607 line 14 zona 08); criterio: pendiente de valuador certificado
- METEPEC: multi-zone area COD 091 in zonas 08, 14 with identical attributes (p606 line 56 zona 08, p612 line 22 zona 14); criterio: pendiente de valuador certificado
- METEPEC: multi-zone area COD 332 in zonas 08, 14 with identical attributes (p608 line 26 zona 08, p612 line 46 zona 14); criterio: pendiente de valuador certificado
- METEPEC: multi-zone area COD 333 in zonas 08, 14 with identical attributes (p608 line 29 zona 08, p612 line 50 zona 14); criterio: pendiente de valuador certificado
- METEPEC: band COD 325 repeated (same street, same value) in p586 line 12 zona 01, p596 line 41 zona 04; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- METEPEC: band COD 352 repeated (same street, same value) in p606 line 44 zona 08, p608 line 54 zona 08; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- METEPEC: band COD 338 repeated (same street, same value) in p606 line 63 zona 08, p609 line 39 zona 08; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- METEPEC: area and band COD numbers overlap on 75 codes; separate series by kind
- METEPEC: area COD 394 p589 line 50 val_m2 5790.00 (mean 2349.74, sd 1136.87)
- METEPEC: area COD 394 p598 line 41 val_m2 5790.00 (mean 2349.74, sd 1136.87)

## V5: APROBADA

Verificación cruzada contra la imagen de la página: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Registros en cuarentena

- Ninguna.

## Registros fuera de alcance

32 registros de otros municipios en las mismas páginas (por ejemplo, de ALMOLOYA DE JUAREZ, pág. 583) no se incluyen.
