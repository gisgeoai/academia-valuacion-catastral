# Catálogos 2027 (Estado de México)

Datos públicos extraídos de publicaciones oficiales. Se cargan con `data-pipeline/load_catalogs.py`, que valida los archivos (capa V1) antes de tocar la base.

| Archivo | Filas | Fuente | Cómo se obtuvo |
| --- | --- | --- | --- |
| `construction_unit_values.csv` | 119 | Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. Tabla de valores de construcción, págs. 722–745 del PDF. | `pypdf` en modo *layout* y revisión contra el PDF. El valor de EN1 aparece cortado en el texto extraíble; el mantenedor lo verificó a mano en la pág. 724: $5,835.00. |
| `typology_names.csv` | 119 | Reglamento del Título Quinto, art. 48 (Gaceta del 01-01-2009, última reforma 17-03-2023): el encabezado de la ficha de cada tipología. | `data-pipeline/build_typology_names.py` sobre la capa de texto del PDF. Cinco códigos salen con «I» por «1» (IAI por IA1, IBI, ICI, IDI, IFI) y se leen con una tabla de erratas; cada renglón se coteja contra la categoría del decreto. |
| `municipalities.csv` | 125 | Código catastral: art. 28 del Reglamento del Título Quinto del Código Financiero del Estado de México y Municipios (Gaceta del 01-01-2009, última reforma 17-03-2023). Claves y nombres INEGI: Censo de Población y Vivienda 2020, AGEB y manzana urbana del Estado de México (`ageb_mza_urbana_15_cpv2020`). | Cruce uno a uno entre ambas fuentes. En 120 de los 125 municipios los dos números son distintos (Toluca: catastral 101, INEGI 106). |

## Archivos fuente (PDF, fuera del repositorio)

| Documento | sha256 |
| --- | --- |
| Decreto 386 (`dic022.pdf`) | `98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292` |
| Reglamento del Título Quinto (`rglvig117.pdf`) | `9148c922329ff4f7309462bdd4ed6a17e6fde18a607b690f241b66c47eeb346d` |

## Columnas

- `construction_unit_values.csv`: `code` (uso + clase + categoría 1–4, p. ej. `HB3`), `category` (tal como se publica, con notas como «BAJA (Malla o similar)»), `unit` (`M2`, `ML`, `M3`, `KG`, `TON`), `value_2027` (pesos, dos decimales), `source_page` (página del PDF).
- `typology_names.csv`: `code`, `name` (encabezado de la ficha tal como se imprime), `use_name` (por la letra del código: H Habitacional, C Comercial, I Industrial, Q Equipamiento, E Especial), `class_name` (el encabezado sin uso ni categoría, para los selectores del piloto), `category` (Baja, Media, Alta, Muy alta, cotejada con el decreto), `rcat_page` (página del PDF donde empieza la ficha), `structure` y `roof` (los campos «Estructura» y «Techumbre» de la ficha, textuales, leídos con `pdftotext`; si la ficha no trae «Estructura», su «Estructura básica» o el primer campo con texto). Son la descripción breve del glosario.
- `municipalities.csv`: `cadastral_code` (art. 28), `name_reglamento` (como aparece en el reglamento), `inegi_state_code` (`15`), `inegi_code`, `name_inegi`.

## Decisiones

- **Nombre del municipio.** `catalog.municipality.name` guarda el nombre de INEGI, con acentos, que es el que leen las personas. `regulation_name` guarda el del reglamento, en mayúsculas sin acentos, para poder cruzar extracciones futuras (encabezados del decreto, texto del reglamento). Migración `0007_municipality_names`.
- **Errata corregida.** El PDF del reglamento dice «CUAUTITLAN ZCALLI» (código 121); aquí se guarda «CUAUTITLAN IZCALLI».
- **Edición en borrador.** La edición MX-MEX 2027 queda en `draft` hasta pasar las capas V2–V5 de `data-pipeline/protocolo_validacion.md`.
