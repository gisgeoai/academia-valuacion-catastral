# Predios sintéticos 2027

Predios **ficticios** para los ejercicios de la Academia. No son inmuebles reales, no vienen de
ningún padrón ni sistema institucional y no son avalúos. Cada clave empieza con `SYN-` para que nunca
se confunda con una clave catastral real (migración `0002_synthetic`).

| Archivo | Qué contiene | Quién lo escribe |
| --- | --- | --- |
| `parcels.json` | Los **insumos** de cada ejercicio: dónde está el predio, qué se midió y qué declaró el valuador | `data-pipeline/generate_synthetic_parcels.py` |
| `expected_results.json` | El **resultado esperado** de cada predio, paso por paso, o el error con el que el motor se niega | `packages/motor-valuacion` (`npm run casos`) |
| `condominiums.json` | Los **insumos** de cada condominio: modalidad, terreno, unidades con su parte y su terreno privativo, construcciones privativas y comunes, y los indivisos cuando los declara una memoria o una asamblea | `data-pipeline/generate_synthetic_condominiums.py` |
| `expected_condominium_results.json` | El **resultado esperado** de cada condominio: indivisos, áreas comunes y valor de cada unidad, o el error | `packages/motor-valuacion` (`npm run casos`) |

Ninguno se edita a mano. Una cifra de `expected_results.json` la calculó el motor y nadie más
(regla 2 de `CLAUDE.md`).

## Cómo se generan

Cada predio sale de una **receta** que dice qué enseña: una posición en la manzana, un factor, una
regla del acceso principal, un caso borde o un error. El generador, con semilla fija (`2027`), solo
elige **dónde** cae la receta —municipio, zona, manzana y calle entre los registros publicados que
le sirven— y las medidas dentro de los rangos que la receta fija. Misma semilla y mismas tablas, mismo
archivo byte por byte.

```bash
python3 -I data-pipeline/generate_synthetic_parcels.py           # insumos de los predios
python3 -I data-pipeline/generate_synthetic_condominiums.py      # insumos de los condominios
cd packages/motor-valuacion && npm run casos                      # resultados esperados de los dos
```

Los dos tienen modo `--check`, y las pruebas fallan si el archivo versionado no es el que se generaría
hoy: `data-pipeline/tests/test_generate_synthetic_parcels.py` para los insumos y
`packages/motor-valuacion/test/casos-sinteticos.test.ts` para los resultados. Así, un cambio en el
motor que mueva una cifra no entra a `main` sin regenerar los resultados.

## Qué cubren (33 predios)

| Dificultad | Recetas |
| --- | --- |
| 1 | Lote tipo (todos los factores en 1.00000), casa intermedia, fondo excedente, frente angosto, superficie excedente |
| 2 | Esquinero, cabecero con fondo doble, manzanero, frentes no contiguos, interior; banda de valor; comercial, industrial, rústico |
| 3 | Irregular, pendiente, restricción parcial y total, piso del terreno; banda repetida, acceso no declarado, calle sin banda; unidades en m², ml y m³, edad mayor a la vida útil, edificio de niveles, conservación mala |
| 4 | Banda ambigua (error) y la misma resuelta con el código de banda; manzana nueva; manzana fuera de tabla (error); ruinosa; tipología cuya vida útil solo trae el Manual (EQ1) |
| 5 | Integrador: banda, esquina, forma irregular, desnivel y dos construcciones |

Están las seis posiciones de la manzana, las dos formas y los cinco grados de conservación. Las etiquetas `teaches` de cada predio dicen qué debe verse en su
resultado y la prueba del motor lo comprueba.

## Condominios (11)

Mismo método: una receta por condominio y semilla fija. El generador reutiliza las tablas y la
elección de manzana del generador de predios, siempre en un área habitacional publicada. Las unidades
de un mismo prototipo comparten medidas, como en un desarrollo real; de ahí salen indivisos repetidos,
como el 3.47826 % del ejemplo resuelto del Manual.

| Dificultad | Recetas |
| --- | --- |
| 2 | Horizontal con indivisos por autoridad (TP / ΣTP); horizontal con indivisos de la memoria descriptiva |
| 3 | Horizontal con dos prototipos de casa; vertical por autoridad (CP / ΣCP), cuya suma cierra en 100.00002 % dentro de la tolerancia; vertical con indivisos de asamblea; indivisos incompletos (error); terreno común negativo (error) |
| 4 | Mixto con la fórmula del Reglamento, que es la del ejemplo del Manual (pendiente núm. 21); memoria cuyos indivisos suman 98 %; superficie construida total que no cuadra con CC = CT − ΣCP (error) |
| 5 | Integrador: mixto con acceso por banda, CT que cuadra y tres construcciones comunes |

- **Indivisos declarados, no calculados.** Los de la memoria descriptiva o de la asamblea son cifras
  del documento del ejercicio (RCAT art. 63 fr. IV incisos a y b): el generador los reparte en partes
  enteras de 0.00001 % que cierran exacto en 100. Los del método c) los calcula solo el motor.
- **Modo de práctica.** Con la edición en `validated`, el motor recalcula por el método c), con aviso,
  los indivisos de una memoria que no cierran (§7.2); fuera de práctica sería error. Un indiviso que
  falta sigue siendo error: completarlo sería inventarlo.
- **Lecturas por omisión.** Terreno sin factores (RCAT art. 64, pendiente núm. 12), fórmula del
  Reglamento para el mixto (núm. 21) y áreas comunes repartidas por valor, la forma del ejemplo del
  Manual (§7.3). Las otras lecturas existen en el motor como parámetros, pero no tienen ejercicio aquí.
- **Superficie construida total (CT).** Solo se declara en los dos ejercicios que comprueban
  CC = CT − ΣCP, y cuenta solo los m²: una cisterna en m³ o una barda en ml no son superficie.
- **En la base de datos** desde la migración 0012 (ver «Carga a la base de datos»).

## Decisiones

- **Manzanas publicadas, predios inventados.** Para practicar con las tablas reales, cada predio se
  ubica en una manzana, área y banda del Decreto 386 tal como se publicaron. Los nombres de calle van
  **tal como están impresos**. La única calle inventada es `CALLE SINTETICA SIN BANDA`, la del
  ejercicio cuyo acceso da a una calle sin banda, y ninguna banda publicada la lleva.
- **Sin geometría.** No hay cartografía pública de manzanas, y un polígono sobre coordenadas reales
  haría parecer real el predio. La cartografía sintética llega con los módulos 2 y 3 (`gisela-gis`,
  criterio D-04 de `DESIGN.md`).
- **Modo de práctica.** La edición 2027 está en `validated`, así que los resultados se calculan en
  modo de práctica y el archivo lo declara una vez (`practice_mode`). El 1-ene-2027, al pasar la
  edición a `in_force`, se regeneran.
- **Insumos de criterio declarados.** Posición, forma, área inscrita, altura, conservación, edad y
  tipología se declaran en el predio, porque el motor nunca los infiere
  (`docs/reglas-valuacion.md` §3.5).
- **Fuera por ahora:** construcciones no manifestadas (pendiente núm. 16).

## Carga a la base de datos

La base es una copia desechable de estos archivos (ADR-09): se puede borrar y volver a cargar, y la
fuente de verdad sigue siendo el JSON versionado.

```bash
python3 data-pipeline/load_synthetic_parcels.py --check-only   # valida los dos archivos, sin base
python3 data-pipeline/load_synthetic_parcels.py                # valida y carga en una transacción
```

Antes de abrir una conexión comprueba que los dos archivos describan **los mismos predios en el
mismo orden y con la misma receta**, y que cada insumo tenga la forma que acepta el esquema
`synthetic` (migración `0011_synthetic_parcel_inputs`). Si un resultado esperado no corresponde a su
predio, pide regenerarlo con `npm run casos`; nunca lo recalcula. Necesita cargados antes los
catálogos y los valores de suelo de 2027, porque cada predio apunta a una zona publicada.

| Archivo | Tabla |
| --- | --- |
| `parcels.json`, ubicación y terreno | `synthetic.parcel`: zona, manzana, acceso principal, código de banda, área de la manzana nueva, posición (`block_position`), forma, medidas |
| `parcels.json`, construcciones | `synthetic.building`, en el orden del archivo (`ordinal`), con la cantidad en la unidad publicada de su tipología |
| `expected_results.json` | `synthetic.learning_case.expected_result`, tal como lo escribió el motor, con su `engine_version` y su receta |

Es idempotente: los predios y los casos se actualizan por su clave, y las construcciones de cada
predio se reemplazan completas.

### Condominios

```bash
python3 data-pipeline/load_synthetic_condominiums.py --check-only   # valida los dos archivos, sin base
python3 data-pipeline/load_synthetic_condominiums.py                # valida y carga en una transacción
```

Mismo patrón que los predios, y se corre **después** de ellos. Además de emparejar los dos archivos
condominio por condominio, comprueba que ninguna clave sea también un predio de `parcels.json`
(los dos viven en `synthetic.parcel`), que la parte de cada unidad sea la modalidad fuera de un
mixto, que una unidad vertical no declare terreno privativo (RCAT art. 63 fr. II) y que el origen
de los indivisos se declare justo cuando alguna unidad trae el suyo.

**Los indivisos se guardan como los declara el ejercicio** (migración
`0012_synthetic_condominium_inputs`): ninguno cuando los calcula la autoridad, y también los que no
suman 100 o están incompletos, porque tres ejercicios enseñan esas negativas. Si cierran, y con qué
tolerancia, lo juzga el motor (pendiente núm. 11), no la base ni el cargador.

| Archivo | Tabla |
| --- | --- |
| `condominiums.json`, ubicación y TT | `synthetic.parcel` con `kind = 'condominium'`: el predio matriz, sin posición, forma ni medidas, porque su terreno se valúa con el VUS sin factores (RCAT art. 64) |
| `condominiums.json`, el condominio | `synthetic.condominium`: modalidad, CT declarada y origen de los indivisos |
| `condominiums.json`, unidades | `synthetic.condominium_unit`, en el orden del archivo: parte, TP e indiviso declarado |
| `condominiums.json`, construcciones | `synthetic.condominium_building`: las privativas con su unidad y las comunes sin unidad, íntegras |
| `expected_condominium_results.json` | `synthetic.learning_case` con `kind = 'condominium'`, tal como lo escribió el motor |

Es idempotente: predios matriz, condominios y casos se actualizan por su clave, y las unidades y
construcciones de cada condominio se reemplazan completas.
