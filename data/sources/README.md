# Fuentes oficiales y página de cada cita

`citation_pages.json` dice en qué página del PDF oficial empieza cada cita que ve el estudiante, para
abrir el enlace en esa página (`url#page=N`). No contiene valores catastrales: solo números de página
y las palabras que la identifican.

| Campo | Qué es |
| --- | --- |
| `documents.<norma>` | El PDF que sirve la URL oficial: título, publicación, tipo (`kind`: `code`, `regulation`, `manual`, `gazette`), fecha de publicación (`published_on`), `url`, `sha256`, número de páginas, si está registrado en `catalog.source_document`, y su copia de respaldo (`backup_file`, `backup_sha256`, `backup_page_offset`). |
| `citations[].norma`, `referencia` | La cita tal como la escribe el código (`Cita`, glosario, lista de normas del paso). |
| `citations[].page` | Página del PDF que sirve la URL (base 1, la que espera `#page=`) donde empieza la parte citada. En una cita compuesta, la de la primera parte. |
| `citations[].anchor` | Las palabras exactas de la capa de texto que la identifican (el encabezado o el inicio del artículo, fracción o numeral). Cualquiera puede buscarlas en esa página. |
| `citations[].status` | `verified` (ancla encontrada en la página), `not_verified` (sin página: nunca se adivina) o `per_record` (el Decreto 386: cada renglón trae su `source_page`). |

## Cómo se verificó (15-dic-2026)

1. Se descargó cada URL de `apps/web/src/lib/normas.ts` y se guardó su sha256.
2. Se leyó la capa de texto página por página con `pdftotext -layout` (poppler) y se buscó el ancla con
   los espacios colapsados. Cada ancla aparece en una sola página del documento.
3. `data-pipeline/citation_pages.py` vuelve a comprobar cada ancla en la copia de respaldo
   (`~/dev/datos/fuentes-catastro/`, `MANIFEST.sha256`) y que toda cita del código tenga entrada.
   Las pruebas están en `data-pipeline/tests/test_citation_pages.py` y se omiten sin el respaldo.

NotebookLM no se usó: las páginas salen solo del PDF.

## El Manual Catastral

La URL (`gct/2024/may292.pdf`) sirve la Gaceta completa del 29-may-2024 (262 págs.); el Manual empieza
en la pág. 4. La copia de respaldo es otro archivo (sha256 distinto, 174 págs., solo el Manual): su
página *n* tiene la misma capa de texto que la página *n* + 3 del archivo servido (174 de 174 páginas
comparadas). Por eso `backup_page_offset` vale 3. Las páginas del índice son las del archivo servido,
que coinciden con el folio impreso en cada página.

## Registro en la base (`catalog.source_document`)

`data-pipeline/load_source_documents.py` valida el índice (tipo, fecha, `https://`, sha256 único) y
registra cada documento con su sha256, su URL y la fecha de descarga (`verified_on`). Si el sha256 ya
está registrado, no toca la fila: el Decreto 386 y el Reglamento los registra `load_catalogs.py`, de
los que dependen la edición 2027 y los municipios. Desde el 16-dic-2026 los cuatro documentos están
registrados: el CFEM y el Manual entraron con este cargador. La CI lo corre dos veces y comprueba que
la segunda no cambia nada.

```bash
python3 data-pipeline/load_source_documents.py --check-only   # solo valida
python3 data-pipeline/load_source_documents.py                # valida y registra (laboratorio encendido)
```
