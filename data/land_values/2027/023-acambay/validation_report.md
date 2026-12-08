# Reporte de validación: ACAMBAY (págs. 99-105)

Decreto 386, sha256 del PDF `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292`. Versión del pipeline: `b5cef4d`. Fecha: 2026-12-08.

## V1: APROBADA

Detalle: areas = 108, bands = 17, source_exceptions = 0, errors = 0.

## V2: APROBADA

Detalle: areas_checked = 108, errors = 0.

## V3: APROBADA

Detalle: pages_checked = 7, errors = 0.

## V4: APROBADA

Detalle: errors = 0, warnings = 19.

Advertencias (19), tal como las emite la validación:
- ACAMBAY: multi-zone area COD 002 in zonas 01, 02 with identical attributes (p99 line 50 zona 01, p100 line 37 zona 02); criterio: pendiente de valuador certificado
- ACAMBAY: multi-zone area COD 008 in zonas 01, 03, 04 with identical attributes (p99 line 62 zona 01, p101 line 14 zona 03, p101 line 29 zona 04); criterio: pendiente de valuador certificado
- ACAMBAY: multi-zone area COD 054 in zonas 01, 02, 07 with identical attributes (p100 line 17 zona 01, p100 line 61 zona 02, p102 line 26 zona 07); criterio: pendiente de valuador certificado
- ACAMBAY: multi-zone area COD 055 in zonas 01, 02, 03, 07, 09, 10, 11 with identical attributes (p100 line 20 zona 01, p100 line 64 zona 02, p101 line 17 zona 03, p102 line 29 zona 07, p102 line 53 zona 09, p102 line 55 zona 10, p102 line 64 zona 11); criterio: pendiente de valuador certificado
- ACAMBAY: multi-zone area COD 042 in zonas 02, 07 with identical attributes (p100 line 55 zona 02, p101 line 65 zona 07); criterio: pendiente de valuador certificado
- ACAMBAY: multi-zone area COD 048 in zonas 02, 07 with identical attributes (p100 line 58 zona 02, p102 line 20 zona 07); criterio: pendiente de valuador certificado
- ACAMBAY: multi-zone area COD 061 in zonas 04, 11, 12 with identical attributes (p101 line 32 zona 04, p103 line 22 zona 11, p103 line 28 zona 12); criterio: pendiente de valuador certificado
- ACAMBAY: multi-zone area COD 036 in zonas 06, 17, 18, 19, 20 with identical attributes (p101 line 56 zona 06, p104 line 24 zona 17, p104 line 25 zona 18, p104 line 37 zona 19, p104 line 38 zona 20); criterio: pendiente de valuador certificado
- ACAMBAY: multi-zone area COD 050 in zonas 07, 08, 25 with identical attributes (p102 line 23 zona 07, p102 line 35 zona 08, p105 line 53 zona 25); criterio: pendiente de valuador certificado
- ACAMBAY: multi-zone area COD 080 in zonas 11, 12, 21 with identical attributes (p103 line 25 zona 11, p103 line 40 zona 12, p105 line 11 zona 21); criterio: pendiente de valuador certificado
- ACAMBAY: multi-zone area COD 031 in zonas 16, 17 with identical attributes (p103 line 55 zona 16, p103 line 65 zona 17); criterio: pendiente de valuador certificado
- ACAMBAY: multi-zone area COD 039 in zonas 18, 20 with identical attributes (p104 line 31 zona 18, p104 line 41 zona 20); criterio: pendiente de valuador certificado
- ACAMBAY: multi-zone area COD 017 in zonas 21, 22 with identical attributes (p104 line 64 zona 21, p105 line 21 zona 22); criterio: pendiente de valuador certificado
- ACAMBAY: multi-zone area COD 023 in zonas 21, 22 with identical attributes (p104 line 67 zona 21, p105 line 32 zona 22); criterio: pendiente de valuador certificado
- ACAMBAY: band COD 316 repeated (same street, same value) in p99 line 47 zona 01, p99 line 66 zona 01; criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado
- ACAMBAY: area COD 001 p99 line 30 val_m2 689.85 (mean 54.15, sd 126.67)
- ACAMBAY: area COD 072 p100 line 23 val_m2 607.95 (mean 54.15, sd 126.67)
- ACAMBAY: area COD 073 p100 line 26 val_m2 653.10 (mean 54.15, sd 126.67)
- ACAMBAY: area COD 074 p100 line 29 val_m2 674.10 (mean 54.15, sd 126.67)

## V5: APROBADA

Verificación cruzada contra la imagen de la página: 3 registros de la muestra, 0 diferencias (semilla 20261208). Lectura visual de los recortes de la página hecha por un modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. Detalle en `data/land_values/2027/v5/README.md`.

## Registros en cuarentena

- Ninguna.

## Registros fuera de alcance

4 registros de otros municipios en las mismas páginas (por ejemplo, de EL ORO, pág. 99) no se incluyen.
