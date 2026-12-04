# P0 · Extracción validada de las Tablas de valores 2027
**Fuente:** Decreto 386, Gaceta del Gobierno del Estado de México, 2 dic 2026, Sección Segunda, Tomo CCXXII No. 101 (PDF oficial: https://legislacion.edomex.gob.mx/sites/legislacion.edomex.gob.mx/files/files/pdf/gct/2026/dic022.pdf, 747 págs.; no se versiona en el repo) · **Protocolo v0.1 · 3 dic 2026**

## 1. Lo que contiene el PDF (diagnóstico de la sesión 1)

- Tiene capa de texto (generado con JasperReports): no requiere OCR. `pdftotext -layout` conserva las columnas.
- Págs. 1–2: decreto. Págs. 3–~745: tablas por municipio (125, en orden por región: Cuautitlán, Coyotepec, Huehuetoca…). Final: artículos segundo y tercero (municipios que ratifican los valores de suelo 2026) y transitorios (entra en vigor el 1 ene 2027).
- Dos tipos de registro:
  - **Área homogénea:** `municipio, zona, manzanas[], cod, tipo (H/I/E/C…), frente, fondo, area, val_m2`.
  - **Banda de valor:** `municipio, vialidad, zona, manzanas[], cod, val_m2`.
- Las manzanas pueden continuar en 2–3 renglones; el nombre del municipio se repite en el encabezado de cada página.

## 2. Principio

Las cifras se extraen **solo con Python determinista** (regla 2 de `CLAUDE.md`). NotebookLM **no** genera números para la base: sirve para navegar el decreto, contestar preguntas sobre su texto y como **verificador independiente** por muestreo. La fuente de verdad es siempre la página del PDF.

## 3. Protocolo de validación (5 capas)

| # | Capa | Qué se comprueba | Falla si… |
| --- | --- | --- | --- |
| V1 | Estructura | Cada registro tiene todos sus campos y tipos (Pydantic): `cod` de 3 dígitos, `zona` de 2, `val_m2` > 0 | falta un campo o no se puede convertir |
| V2 | Aritmética interna | `area == frente × fondo` en cada área homogénea | difiere (señala error de lectura de columnas) |
| V3 | Completitud | 125 municipios detectados (y los que ratifican 2026 según el art. tercero); ninguna página de tablas sin registros; ninguna manzana huérfana sin registro padre | conteos no cuadran |
| V4 | Coherencia | `cod` único por municipio y tipo de registro; valores dentro de rango por municipio (alerta si > 3 desviaciones del promedio); sin manzanas duplicadas entre áreas de la misma zona | duplicados o atípicos sin explicación |
| V5 | Verificación cruzada | Muestra aleatoria estratificada (p. ej. 3 registros por municipio ≈ 375): (a) se compara contra la imagen de la página; (b) se pregunta a NotebookLM el valor del mismo registro y se compara | cualquier diferencia → revisión humana y registro en bitácora |

**Métrica de aceptación propuesta:** V1–V4 al 100 %; V5 con 0 diferencias en la muestra. Si aparece una diferencia, se amplía la muestra de ese municipio al 100 %.

**Trazabilidad:** cada registro guarda `pagina`, `linea` y el `sha256` del PDF, para volver a la fuente en un clic.

## 4. Salidas

- `salidas/areas_homogeneas.csv`, `salidas/bandas_valor.csv` (luego tablas en PostGIS del repo RAG).
- `salidas/reporte_validacion.md` con los resultados de V1–V5.
- `salidas/bitacora_diferencias.csv` con cada discrepancia y cómo se resolvió.

## 5. Estado al 3 dic 2026

- **NotebookLM:** el PDF completo no se importa (tamaño y estructura dañada). Se divide en 10 partes reparadas con `qpdf` + `pypdf`, cortadas al inicio de un municipio (págs. 1–80, 81–154, 155–229, 230–302, 303–376, 377–448, 449–518, 519–615, 616–687, 688–747). La skill de NotebookLM corre solo en Claude Code local.
- **Límite de consultas:** la versión gratuita de NotebookLM tiene límite diario; la muestra de V5 puede reducirse a 2 registros por municipio o repartirse en varios días.
- **Primer registro de control:** Cuautitlán, zona 01, COD 004, tipo H 3 (letra de uso de suelo + dígito de jerarquía; se guarda como `H3`), frente 7, fondo 15, área 105, $3,263.00/m² (pág. 3 del PDF). Verificado contra el PDF el 4 dic 2026; NotebookLM coincidió en las cifras pero citó «página 2»: confirmar siempre la página en el PDF.
