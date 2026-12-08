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
| V4 | Coherencia | Los `cod` de área y de banda son **series separadas**, con clave `(tipo de registro, cod)`. **Error (bloquea), áreas:** (a) mismo `(municipio, zona, cod)` en dos renglones de área; (b) mismo `(municipio, cod)` con `tipo`, `frente`, `fondo`, `area` o `val_m2` distintos entre zonas; (c) misma `(zona, manzana)` en dos áreas distintas del municipio. **Error, bandas:** (g) mismo `(municipio, cod)` de banda con `val_m2` distinto en cualquier lugar o con `vialidad` distinta (medido en la corrida completa: 0 casos con vialidad distinta); (h) una manzana en dos renglones del mismo `(municipio, zona, cod)` de banda. **Advertencia (bitácora, no bloquea):** (e) mismo `(municipio, cod)` de área en varias zonas con atributos idénticos = «área multizona»; (i) `cod` de banda repetido con la misma vialidad y el mismo valor, una advertencia por `(municipio, cod)` con todos los lugares; (j) áreas y bandas del municipio comparten números de `cod` («separate series by kind»), una advertencia por municipio (Toluca, Metepec); (f) valores atípicos > 3 desviaciones del promedio (con ≥ 10 registros). Las advertencias (e) e (i) son *criterio: pendiente de valuador certificado*: la regla 19 del Manual dice que una banda pertenece a una sola área, pero el decreto repite bandas tal como se imprimen (verificado contra el PDF). Base: Manual Catastral 2024 (Gaceta 29-may-2024), reglas 19 y 20 del apartado de catálogos | cualquier error (a)–(c), (g), (h); las advertencias (e), (f), (i), (j) quedan sin explicar tras la revisión |
| V5 | Verificación cruzada | Muestra aleatoria estratificada (p. ej. 3 registros por municipio ≈ 375): (a) se compara contra la imagen de la página; (b) se pregunta a NotebookLM el valor del mismo registro y se compara | cualquier diferencia → revisión humana y registro en bitácora |

**Métrica de aceptación propuesta:** V1–V4 al 100 % sin errores (las advertencias de V4 no bloquean, pero cada una se registra y se revisa; la lectura «área multizona» es *criterio: pendiente de valuador certificado*); V5 con 0 diferencias en la muestra. Si aparece una diferencia, se amplía la muestra de ese municipio al 100 %.

**Trazabilidad:** cada registro guarda `pagina`, `linea` y el `sha256` del PDF, para volver a la fuente en un clic.

### Excepciones documentadas de la fuente

Un dato impreso en el PDF oficial puede violar una regla de V1 (caso: Tultitlán, zona 01, COD 060, pág. 31, `val_m2` impreso como `0.0`). Los datos del PDF nunca se corrigen ni se inventan; si su significado se desconoce, es "criterio" y queda pendiente de un valuador certificado.

- **Cuándo se permite:** solo para un valor impreso en el PDF oficial, verificado en la imagen de la página, con evidencia y fecha de verificación. Nunca por un error de extracción (ese se corrige en el parser).
- **Dónde:** `data-pipeline/source_exceptions.csv` (`pdf_page, municipio, zona, cod, record_kind, field, published_value, treatment, verified_on, evidence`). Se valida al cargarlo: campos conocidos, tratamiento permitido (hoy solo `quarantine`), fecha ISO, sin claves duplicadas.
- **Tratamiento `quarantine`:** el registro se conserva tal como se publicó en la extracción, pero no se carga al catálogo (`split_quarantined`).
- **V1:** un registro que coincide con la excepción (página, municipio, zona, cod, tipo) y cuyo valor es igual al documentado no es error; se reporta aparte como "excepción documentada de la fuente". Si la clave coincide pero el valor difiere, o la excepción no coincide con ningún registro de las páginas revisadas (excepción obsoleta), es error. La excepción solo exime la comprobación `val_m2 > 0`; cualquier otro defecto del registro sigue siendo error.
- **Nunca se edita a mano** el valor extraído: solo se agrega o retira una fila del CSV, con su evidencia.

## 4. Salidas

Regla de conteo V3 (v2, independiente del parser): un título «ÁREA HOMOGÉNEA» puede encabezar un registro que aplica a varias zonas (la fila con valores lleva la primera zona y las siguientes líneas empiezan con otra zona de 2 dígitos y solo traen manzanas; el parser emite un registro por zona y COD). Por eso ya no se compara contra los títulos. Por página se cuentan, con un patrón propio de `validate_land_values.py` (no el del parser), las líneas que inician una zona (hasta un espacio, zona de 2 dígitos, 2 o más espacios y una manzana de 3 dígitos) y se exige: registros de área == líneas que inician zona, y títulos <= registros de área. Se conservan: cada bloque «BANDA DE VALOR» produce al menos una fila, y ninguna línea con aspecto de dato queda sin registro. Una lista de manzanas al inicio de página, antes de cualquier título de tabla, continúa la última fila de la página anterior (págs. 16, 44 y 715, verificadas contra la imagen): el parser la anexa a ese registro y la anota en `spill`; V3 solo la acepta si fue anexada. Los números invisibles «página − 1» impresos justo arriba del pie (págs. 39, 48, 51, 714, 721, …) no son manzanas y se ignoran solo en esa posición. V3 se corre en las págs. 3–721; las págs. 722–745 son la tabla de construcciones (sin registros de suelo).

Regla de unión de áreas partidas entre páginas (parser y V3): cuando la caja de un área homogénea desborda la página, la página siguiente repite el título y el encabezado y vuelve a imprimir, como su **primer registro**, la misma zona, el mismo COD y los mismos valores con el resto de las manzanas (verificado contra la imagen en las págs. 13/14 Huehuetoca, 52/53 Chalco y 398/399 La Paz, y en 42 casos en total). El parser une las dos piezas en un solo registro solo si se cumple todo: la primera pieza es el último registro de su página (área o banda), la segunda es el primer registro de la página siguiente, coinciden municipio, zona, COD, tipo, frente, fondo, área y `val_m2`, y las manzanas no se traslapan. El registro conserva `pagina` y `linea` de la primera pieza y anota en `spill` el `(página, línea)` de la fila de la segunda. Si algún valor difiere, no se une y V4 lo reporta. V3 cuenta esa fila de la segunda pieza (está en `spill`) como inicio de zona del registro unido, y acepta las líneas de manzanas que la siguen. Un mismo `(municipio, zona, cod)` repetido que no cumple esas condiciones sigue siendo error (a).

- `salidas/areas_homogeneas.csv`, `salidas/bandas_valor.csv` (luego tablas en PostGIS del repo RAG).
- `salidas/reporte_validacion.md` con los resultados de V1–V5.
- `salidas/bitacora_diferencias.csv` con cada discrepancia y cómo se resolvió.

## 5. Estado al 3 dic 2026

- **NotebookLM:** el PDF completo no se importa (tamaño y estructura dañada). Se divide en 10 partes reparadas con `qpdf` + `pypdf`, cortadas al inicio de un municipio (págs. 1–80, 81–154, 155–229, 230–302, 303–376, 377–448, 449–518, 519–615, 616–687, 688–747). La skill de NotebookLM corre solo en Claude Code local.
- **Límite de consultas:** la versión gratuita de NotebookLM tiene límite diario; la muestra de V5 puede reducirse a 2 registros por municipio o repartirse en varios días.
- **Primer registro de control:** Cuautitlán, zona 01, COD 004, tipo H 3 (letra de uso de suelo + dígito de jerarquía; se guarda como `H3`), frente 7, fondo 15, área 105, $3,263.00/m² (pág. 3 del PDF). Verificado contra el PDF el 4 dic 2026; NotebookLM coincidió en las cifras pero citó «página 2»: confirmar siempre la página en el PDF.

## 6. Generación y carga por municipio (125 municipios, 4 dic 2026)

El generador y el cargador dejaron de ser piloto de Cuautitlán. Los datos de cada municipio viven en `data/land_values/2027/<código catastral>-<nombre>/` (por ejemplo `001-cuautitlan`, `124-san-jose-del-rincon`) con los mismos cinco archivos, y `data/land_values/2027/README.md` es el índice con conteos y estado de V1–V4.

- **Generar:** `python3 -I data-pipeline/build_land_values.py --municipality 001|NOMBRE` o `--all`. `--municipality` acepta el código catastral o el nombre (sin distinguir acentos ni mayúsculas; el nombre del decreto, el del Reglamento y el de INEGI sirven). Las páginas de cada municipio se detectan solas a partir del encabezado, de los renglones `MUNICIPIO: … CODIGO: …` y de sus registros; `--first`/`--last` las reemplazan para un solo municipio. Un municipio con errores en V1–V4 no escribe nada; con `--all` se informa cuál fue, se escriben los demás y el estado de salida es 1.
- **Nombres:** el decreto imprime sin acentos (`NAUCALPAN DE JUAREZ`, `SAN JOSE DEL RINCON`) y el catálogo guarda el nombre del Reglamento (`NAUCALPAN DE JUÁREZ`, `SAN JOSÉ  DEL RINCÓN`, con doble espacio); se comparan sin acentos y con espacios colapsados. «CUAUTITLAN ZCALLI» (errata del Reglamento) no se acepta; el catálogo y el decreto dicen `CUAUTITLAN IZCALLI`. Los 125 nombres del decreto corresponden uno a uno con el catálogo, el código de cada renglón `MUNICIPIO:` coincide con el código catastral del catálogo y el orden del PDF es el orden 001–125.
- **Páginas compartidas:** 107 de las 124 fronteras entre municipios caen a mitad de página (la pág. 418 contiene tres municipios). Solo se toman las filas del municipio; las demás se cuentan como «fuera de alcance» en su reporte.
- **Página de contexto:** una lista de manzanas al inicio de una página continúa la última fila de la página anterior (pág. 715: Valle de Chalco Solidaridad, y el cambio a Luvianos ocurre a mitad de esa página). Para que esas líneas encuentren su fila, el generador lee también la página anterior al primer renglón de cada municipio, solo como contexto: no se cuenta ni se revisa en V3 como parte de su rango. Sin ella, Luvianos fallaba en V3.
- **Excepciones de fuente:** solo se aplican al municipio que nombran (hoy Tultitlán, zona 01, COD 060, pág. 31). La fila en cuarentena aparece en su reporte y nunca en el CSV; el cargador también la rechaza si apareciera.
- **Sin bandas de valor:** 30 municipios no tienen bandas en el decreto (ningún título «BANDA DE VALOR» les pertenece); su `value_bands.csv` solo trae el encabezado y su resumen dice `bands = 0`. Ningún municipio queda sin áreas.
- **Cargar:** `python3 data-pipeline/load_land_values.py --municipality 001` o `--all` (`--check-only` valida sin base de datos). V1 con la biblioteca estándar corre en todos los directorios seleccionados antes de abrir una conexión: si falla uno, no se toca la base. Después se carga una transacción por municipio (`psql` corre dentro de su directorio); si una falla, solo esa se revierte, se informa y el estado de salida es 1. Idempotente; nunca escribe V5 ni cambia el estado de la edición.
- **Controles posteriores a la carga:** conteos de áreas, bloques de áreas, bandas, bloques de bandas y zonas iguales a los del CSV; el primer renglón del CSV de cada municipio (área y, si hay, banda) se vuelve a leer de la base con su número de manzanas; para Cuautitlán se conserva además el control manual de la §5 (zona 01, COD 004, pág. 3). `catalog.validation_run` recibe V1–V4 por municipio con `municipality`, `municipality_code` y `pdf_pages` en `details`.
- **Promover la edición:** `python3 data-pipeline/promote_edition.py --year 2027 --to validated|in_force` (`--check-only` solo informa). Lee la evidencia de `catalog.validation_run` y se niega si a una capa V1–V5 le falta una corrida, tiene una fallida o no cubre los 125 municipios; `in_force` exige además que ya haya llegado el 1 de enero del ejercicio (CFEM art. 195). Es idempotente y no toca ningún valor. Los tres estados y sus citas están en `docs/reglas-valuacion.md` §6.1 y en la migración 0010.

Resultado del barrido completo (págs. 3–745): 9,093 áreas (9,092 cargables más 1 en cuarentena) y 2,987 bandas; V1 sin errores (1 excepción documentada), V2 0, V3 0, V4 0 errores y 1,097 advertencias sobre los registros cargables (1,098 si se cuenta la fila en cuarentena, que altera la media del valor en Tultitlán). V5 cotejó 381 registros de la muestra contra la imagen de la página con 0 diferencias en los 125 municipios (semilla 20261208; la lectura la hizo un modelo de IA, no una persona, y es evidencia, nunca dato) y quedó registrado en `catalog.validation_run`. Con V1–V5 completos, la edición MX-MEX 2027 pasó a `validated`.
