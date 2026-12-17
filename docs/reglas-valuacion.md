# Reglas de valuación catastral · Estado de México
**Versión 0.1 · 8 dic 2026** · Base normativa del paquete `packages/motor-valuacion`.

> **Uso educativo.** Este documento resume las reglas de cálculo publicadas en la normatividad del
> Estado de México para enseñar el procedimiento. No es un avalúo ni sustituye a la autoridad
> catastral. Todos los predios de la Academia son **sintéticos** y toda cifra de ejemplo es
> **inventada**: aquí no hay datos de ningún padrón, sistema o predio real.
>
> **Cómo leerlo.** Cada regla cita su fuente oficial (artículo o apartado, con fecha de publicación).
> Lo que la norma no resuelve va marcado **criterio** y dice ante quién se confirma (§10). El motor de
> cálculo implementa solo lo que está citado; nunca una cifra inferida.

## 1. Fuentes y vigencia

| Clave | Fuente | Publicación y reforma | Qué aporta |
| --- | --- | --- | --- |
| **CFEM** | Código Financiero del Estado de México y Municipios, Título Quinto «Del Catastro» | Gaceta del Gobierno 9-mar-1999; última reforma POGG 1-oct-2026 (cotejada contra la de 19-dic-2025, ver abajo) | Definiciones (área homogénea, banda, lote base), contenido de las tablas, calendario de actualización y vigencia, fórmula general del valor |
| **RCAT** | Reglamento del Título Quinto del CFEM, «Del Catastro» | Gaceta del Gobierno 1-ene-2009; última reforma POGG 17-mar-2023 | Delimitación de áreas y bandas, método del lote base, códigos de banda, usos del suelo, tipologías, vida útil y CDA, condominios |
| **Manual** | Manual Catastral del Estado de México (IGECEM) | Gaceta del Gobierno 29-may-2024, Sección Segunda, Tomo CCXVII No. 95, apartado IV | Secuencia de cálculo, fórmulas y ejemplos de los factores, redondeos, condominios |
| **Decreto 386** | Tablas de Valores Unitarios de Suelo y Construcciones 2027 | Gaceta del Gobierno 2-dic-2026, Sección Segunda, Tomo CCXXII No. 101 | Valores unitarios y lote base por área y banda de los 125 municipios; tabla de construcciones |

**Cotejo.** Las citas de este documento se verificaron el 8-dic-2026 contra el texto vigente de cada
fuente (CFEM con reforma de 19-dic-2025 y RCAT con reforma de 17-mar-2023). Donde una regla aparece
en dos fuentes con redacción distinta se citan ambas y se dice cuál aplica el motor.

**Reforma del CFEM de 1-oct-2026.** El 09-12-2026 el texto vigente publicado por el Poder Legislativo
traía una reforma posterior (POGG 1-oct-2026). Se compararon los artículos **168 a 200** (Título
Quinto, «Del Catastro») de las dos versiones, con los espacios normalizados: el texto es **idéntico**,
así que ninguna cita de este documento cambia. Los enlaces oficiales del sitio están en
`apps/web/src/lib/normas.ts`; el del Reglamento y el del Decreto 386 descargan el mismo archivo, byte por
byte, que se cotejó.

**Vigencia de la edición 2027.** Los valores unitarios aprobados inician su vigencia el **1 de enero**
del año siguiente a su aprobación (CFEM art. 195 fr. III, último párrafo): el Decreto 386 rige desde
el 1-ene-2027.

## 2. Fórmula general

```
Valor catastral = VCT + VCC
VCT = SP × VUS × (FFe × FFo × FI × FA × FT × FP × FR)
VCC = Σ por unidad constructiva [ SC × VUC × (FEC × FGC × FN) ]
```

- **VCT**, valor catastral del terreno; **SP**, superficie total del terreno; **VUS**, valor unitario
  de suelo del área homogénea o de la banda de valor (Manual IV, apartado IV.4.1; CFEM art. 199).
- **VCC**, valor catastral de las construcciones; **SC**, cantidad de la unidad constructiva en la
  unidad de medida de su tipología; **VUC**, valor unitario de construcción (Manual IV, apartado
  IV.4.2; CFEM art. 200).
- El valor del terreno se obtiene multiplicando superficie por valor unitario y aplicando los
  factores de mérito o demérito de frente, fondo, irregularidad, área, topografía, restricción y
  posición (CFEM art. 199). El de la construcción, por los factores de edad, grado de conservación y
  número de niveles (CFEM art. 200).

## 3. Valor del suelo

### 3.1 Secuencia (Manual IV.4.1)

1. **Ubicar.** Con la clave catastral a nivel **manzana** (zona + manzana) se identifica el **área
   homogénea** y, en su caso, la **banda de valor**, por el nombre de la calle del **acceso
   principal** (número oficial).
2. **Obtener el VUS** de las tablas aprobadas, verificando que la zona y la manzana estén contenidas
   en ellas. En banda, el VUS se obtiene en función de zona, manzana y calle.
3. **Lote base.** Se toman frente base (FeB), fondo base (FoB) y área base (AB = FeB × FoB) del área
   homogénea donde se ubica el inmueble.
4. **Factores.** Se determina cada factor aplicable **por separado**, redondeado a 5 decimales.
5. **Factor aplicable del predio** = producto de los factores, redondeado a 5 decimales.
6. **Piso.** Si el factor aplicable es inferior a **0.50000**, se emplea 0.50000.
7. **Valor unitario aplicable** = VUS × factor aplicable, a 2 decimales.
8. **VCT** = valor unitario aplicable × SP (Manual IV.4.1, paso CUARTO, núm. 5). El Manual no fija
   decimales para el VCT; **criterio:** se redondea a 2 decimales, pesos con centavos (§5, §10).

### 3.2 Área o banda

- La **banda de valor** es un tramo de vialidad **dentro** de un área homogénea, con valor distinto
  al del área que la contiene, delimitado por frentes completos de manzana (CFEM arts. 189 y 191).
- Cuando un inmueble está afectado por **dos o más bandas** (esquina), se considera el VUS de la que
  corresponde a su **acceso principal**, acreditado con la licencia de alineamiento y número oficial
  (CFEM art. 191, segundo párrafo; Manual IV.4.1, paso SEGUNDO). Las bandas **no se combinan ni se
  promedian** y no hay franja de profundidad: un solo VUS para toda la superficie del predio.
- El **área homogénea** se integra por **manzanas completas** en polígonos cerrados (CFEM arts. 187 y
  188), con un solo régimen jurídico y un solo uso del suelo predominante (RCAT art. 43).
- **Manzana nueva** creada durante el ejercicio: se aplica el VUS del **área que la contenga** hasta
  que se publiquen las tablas del ejercicio siguiente (CFEM art. 198 Bis). Si la manzana existía y no
  aparece en la tabla, es un error u omisión de la publicación (§6).

**En el motor.** Claves de búsqueda: área `(municipio, ejercicio, código)`; manzana → área
`(municipio, ejercicio, zona, manzana)`; banda `(municipio, ejercicio, zona, manzana, código)`. Si la
manzana no está en la tabla, el resultado es el error «manzana fuera de tabla», salvo que el predio
sintético declare manzana nueva y su área contenedora. Implementado en `src/vus.ts` con el puerto
`src/puertos/tablas-suelo.ts` (sesión 7).

**Cómo se nombra la calle del acceso principal.** El campo de la vialidad se publica en una columna
de 38 bytes y el tipo de vía en una de 7, así que el nombre llega abreviado y, cuando es largo,
truncado: `CARRETE` por carretera, `BOULEVA` por boulevard, y 18 nombres de la edición 2027 cortados
al límite (por ejemplo «CARRETE IXTLAHUACA-SAN BARTOLO OXTOTIT»). Además, en **8 renglones de banda**
una letra acentuada mayúscula aparece como una «Ã» suelta, es decir **se pierde la letra**:

| Municipio | Zona | COD | Pág. | Nombre tal como se imprime |
| --- | --- | --- | ---: | --- |
| Otzolotepec | 02 | 317 | 200 | `PLAZA PLAZUELA FCA. MARÃA` |
| Chimalhuacán | 05 | 361 | 390 | `AVENIDA FERROCARRIL CANAL DE LA COMPAÃ` |
| Toluca | 04 | 692 | 539 | `CALLE NICOLÃS BRAVO NORTE` |
| Toluca | 24 | 736 | 563 | `CALLE MARÃA DEL REFUGIO ALEXANDER T` |
| Toluca | 25 | 733, 734 y 735 | 564 | `CALLE MARÃA DEL REFUGIO ALEXANDER T` (tres renglones) |
| Metepec | 04 | 340 | 596 | `CALLE HERIBERTO ENRÃQUEZ` |

**Así se publicó.** El 09-12-2026 se cotejaron los 8 renglones contra la **imagen** de cada página del
PDF oficial (sha256 `98dffb15…9292`), con recortes a 200 y 600 ppp: la página **imprime** la «Ã», igual
que la capa de texto. No es un error del extractor ni de la capa de texto. **Hipótesis no verificada**, consistente con lo impreso: el nombre ocupa los
**30 bytes** que dejan los 38 de la vialidad después del tipo de vía y su espacio (el nombre truncado
del ejemplo, «IXTLAHUACA-SAN BARTOLO OXTOTIT», mide justo 30), se escribe en UTF-8 y se imprime leído
como Latin-1, donde «Í», «Á» y «Ñ» ocupan dos bytes
(`C3 8D`, `C3 81`, `C3 91`); el primero se ve como «Ã» y el segundo es un carácter de control
invisible. Lo apoyan dos detalles: la calle sin acento se imprime «MARIA DEL
REFUGIO ALEXANDER TA» (30 bytes) y con acento termina en «T» (también 30 bytes), y «COMPAÃ» es justo el
corte en 30 bytes que deja solo el primer byte de la «Ñ». Lo que la hipótesis **no** explica: en
otros 27 renglones la capa de texto trae la «Ñ» completa (esos no se cotejaron contra la imagen); quizá
se capturaron con otra codificación. Por eso queda como hipótesis y no como causa.

**Tratamiento.** El dato extraído es idéntico al publicado, así que no se corrige ni va a cuarentena
(V1 no lo marca como error y `source_exceptions.csv` es para valores que una regla rechaza). La prueba
`data-pipeline/tests/test_printed_street_names.py` fija que son exactamente estos 8 renglones: si una
extracción o una edición futura trae otra «Ã», falla y el renglón se coteja contra su imagen antes de
aceptarlo. La interfaz los muestra tal cual, con un chip de nota (`DESIGN.md` §5). Pendiente núm. 19
resuelto por cotejo documental (§10).

Los datos publicados no se corrigen, así que el motor compara el nombre **tal como está impreso**, sin
distinguir mayúsculas, acentos ni espacios repetidos, y **no expande abreviaturas**: expandirlas sería
inventar el dato. Por eso una lección ofrece las calles con banda de la manzana y el alumno elige una,
en lugar de escribirla.

**Dos bandas en la misma calle de una manzana.** En la edición 2027 hay **8 manzanas** en las que la
misma calle aparece con **dos valores distintos** (Tepotzotlán zona 01 manzanas 005 y 008, Xonacatlán
zona 01 manzana 313, La Paz zona 04 manzana 396, Tlalnepantla de Baz zona 07 manzana 138, y Toluca
zona 02 manzana 601 y zona 08 manzanas 521 y 522), y **21 más** en las que se repite con el mismo
valor. Con el mismo valor no hay ambigüedad en la cifra y el motor informa los dos códigos; con
valores distintos el motor **se niega a elegir** («banda ambigua») hasta que quien consulta indique el
código de banda. Es el pendiente núm. 4 de §10: requiere el gráfico de bandas municipal.

### 3.3 Lote base

El área, frente y fondo base son la **superficie y dimensiones promedio preponderantes** de los
predios del área homogénea y son la **referencia de comparación** para aplicar los factores (CFEM
art. 190). El Manual lo llama prototipo del área, con **AB = FeB × FoB** (Manual IV.4.1, paso
TERCERO). Se determina con el promedio de al menos el 50 % de los predios de posición intermedia (y
al menos el 50 % de las manzanas, si el área tiene varias), con soporte estadístico (RCAT art. 45).

Consecuencias de cálculo:

- En el lote tipo, los factores de **fondo** y **área** valen 1.00000: el VUS publicado corresponde a
  ese predio prototipo.
- El **frente base no entra en ninguna fórmula**: el factor de frente se mide contra el mínimo fijo
  de 3.50 m.
- **criterio.** La tabla publica lote base por **área**, no por banda. Un predio en banda usa el lote
  base del **área que contiene su manzana**, lectura coherente con que la banda esté delimitada
  dentro de una sola área (RCAT art. 44 fr. I). Pendiente de confirmación (§10).

### 3.4 Factores del terreno (Manual IV.4.1.1)

Todos los resultados se obtienen con **cinco decimales** (Manual IV.4.1.1, encabezado).

| Factor | Fórmula | Reglas y topes | Cita |
| --- | --- | --- | --- |
| **FFe** frente | `FFe = Fe / 3.50` | Fe ≥ 3.50 m → 1.00000; Fe de 0.01 a 1.75 m → 0.50000; nunca < 0.50000 | IV.4.1.1 núm. 1 |
| **FFo** fondo | `FFo = 0.60 + ((FoB / Fo) × 0.40)` | Fo ≤ FoB → 1.00000; nunca < 0.60000; en manzanero, cabecero y frentes no contiguos se usa el **50 % del fondo** | IV.4.1.1 núm. 2 |
| **FI** irregularidad | `FI = 0.50 + ((AI / 2) / SP)` | Forma regular → 1.00000; nunca < 0.50000. AI = área inscrita (fracción regular) | IV.4.1.1 núm. 3; IV.4.1.2 |
| **FA** área | `FA = 0.70 + ((AB / SP) × 0.30)` | SP ≤ AB → 1.00000; el resultado **se topa en 1.00000**; nunca < 0.70000 | IV.4.1.1 núm. 4 |
| **FT** topografía | `FT = 1.00 − ((H / 2) / Fo)` | A nivel, o pendiente longitudinal al acceso → 1.00000; nunca < 0.50000. Fo es el fondo **medido**: el 50 % es solo de FFo | IV.4.1.1 núm. 5; IV.4.1.2 |
| **FP** posición | tabla | Interior 0.50 · Intermedio 1.00 · Esquinero 1.10 · Frentes no contiguos 1.10 · Cabecero 1.20 · Manzanero 1.30 | IV.4.1.1 núm. 6 |
| **FR** restricción | `FR = 0.50 + ((AA / 2) / SP)` | AA = área aprovechable (SP menos el área restringida, o la suma de fracciones libres); sin área aprovechable → 0.50; exige **documento oficial** de la autoridad competente | IV.4.1.1 núm. 7 |

Reglas de interacción:

- **Posición interior excluye** los factores de frente, fondo, irregularidad, área, topografía y
  restricción: todos valen 1.00000 (Manual IV.4.1.1 núm. 6, párrafo final). El valor unitario
  aplicable de un predio interior es exactamente el 50 % del VUS.
- **Fondo al 50 %** en manzanero, cabecero y frentes no contiguos. El esquinero no tiene esa
  reducción. Un cabecero con fondo del doble del fondo base llega a FFo = 1.00000.
  **criterio:** la regla de FFo = 1.00000 cuando el fondo no excede el fondo base se aplica
  comparando **la mitad** del fondo con el fondo base en esas tres posiciones (la mitad, redondeada a
  2 decimales, §5); el Manual dice que se usa el 50 % del fondo, pero no lo dice expresamente de la
  comparación con el fondo base.
- **Pendiente longitudinal no modelada.** El Manual da FT = 1.00000 cuando la pendiente corre a lo
  largo del acceso (IV.4.1.1 núm. 5). El predio sintético no declara la dirección de la pendiente: el
  motor aplica la fórmula a toda altura H mayor que cero. Es un hueco conocido (§8).
- El producto **no tiene tope expreso**: un manzanero sin deméritos llega a 1.30. Sí tiene **piso de
  0.50000** (§3.1 paso 6).
- Las **superficies restringidas** son las determinadas por autoridad federal, estatal o municipal:
  colindancias con ríos, arroyos, fallas geológicas, líneas de conducción eléctrica, derechos de vía,
  ductos y vías férreas, entre otras (Manual IV.4.1.1 núm. 7).

**Qué viene ya incorporado en el VUS.** El valor unitario del área recoge régimen de propiedad, uso
del suelo, servicios, infraestructura, equipamiento, nivel socioeconómico y tipo de construcción
(CFEM art. 187); el de la banda recoge además circulación, actividades económicas, cambio de uso y
peculiaridades físicas o **riesgos** del atlas municipal (CFEM art. 189; RCAT arts. 43 fr. III y 44
fr. IV). **criterio:** por eso no se vuelve a demeritar un predio por «zona de riesgo» si ese riesgo
ya motivó la banda; FR se aplica solo con dictamen oficial de restricción sobre el predio (§10).

### 3.5 Insumos que son juicio del valuador

El motor los recibe como **datos de entrada** del predio sintético y nunca los infiere: posición en
la manzana, forma regular o irregular y trazo del área inscrita, altura H de topografía, grado de
conservación, tipología (clase y categoría) y fecha de construcción o última remodelación. Dos
insumos se acreditan **con documento**, no con juicio: el área de restricción (dictamen oficial) y el
acceso principal (licencia de alineamiento y número oficial).

### 3.6 Superficie dibujada sobre el mapa y estimación sin factores (piloto «Estima tu terreno»)

La página del piloto deja que la persona **dibuje** su terreno sobre un mapa base de OpenStreetMap,
ubique su zona y manzana y, si su manzana tiene bandas, la calle de su acceso principal; el VUS sale
del motor por §3.1–3.2 (`ubicarVus`). Lo que se calcula ahí **no es el valor catastral**: es
una estimación educativa, y el motor la nombra así.

**Qué es la superficie del terreno.** La superficie de terreno es «el área expresada en metros
cuadrados registrada en el documento que acredite la propiedad o la obtenida por la autoridad
catastral municipal mediante un levantamiento topográfico o verificación física del inmueble»
(Manual, formato «Muestreo de operaciones comerciales», instructivo de llenado, Gaceta p. 172). La
figura y la superficie del terreno se determinan con un **levantamiento planimétrico** con instrumentos
de precisión (Manual III.1.4.2, levantamiento con instrumentos de precisión, núm. II, Gaceta p. 30). Un dibujo sobre un mapa no es ninguna de
las dos: el motor la llama **superficie dibujada** y nunca la usa como SP de §3.1.

**Sistema de referencia.** «El sistema de referencia espacial será el de la proyección Universal
Transversa de Mercator (UTM) con datum WGS84 y esferoide WGS84, que para la entidad correspondería la
zona 14» (Manual VI.4.1, criterios para la elaboración de la cartografía, núm. 8, Gaceta p. 103). El
motor proyecta cada vértice (longitud y latitud WGS84) a **UTM zona 14 norte** (EPSG:32614: meridiano
central 99° O, factor de escala 0.9996, falso este 500 000 m, falso norte 0 m) y mide el área en ese
plano, nunca en grados. Todo el Estado de México (99.0° ± 1.7° O) cae dentro de la zona 14 (102° a 96° O).

- **criterio (geodesia, no valuación).** La proyección usa la serie de Krüger de sexto orden en el
  tercer aplanamiento (Karney 2011, *Transverse Mercator with an accuracy of a few nanometers*, J.
  Geodesy 85:475–485), que necesita funciones trigonométricas y por eso se calcula en punto flotante
  binario. Cada coordenada proyectada se redondea al **milímetro** y desde ahí todo es aritmética
  decimal exacta (§5): el área por la fórmula del polígono (fórmula del topógrafo), su valor absoluto
  entre dos, redondeada a **2 decimales** como toda superficie de terreno (§5).
- El área en el plano UTM difiere del área sobre el terreno por el factor de escala de la proyección
  (en el Estado de México, menos de 0.1 %). Es la misma superficie que mediría la cartografía catastral
  del Manual, que trabaja en ese plano.

**Validación del dibujo.** El motor rechaza, con un error que dice cuál falla:

| Condición | Por qué |
| --- | --- |
| Menos de 3 vértices distintos, o dos vértices seguidos iguales | No hay polígono |
| Lados que se cruzan (polígono no simple) | La fórmula del topógrafo resta áreas y el resultado no es una superficie |
| Un vértice fuera de la zona 14 (longitud fuera de 102° a 96° O) o fuera del intervalo de latitud de UTM | La proyección de la zona no aplica |
| Superficie dibujada mayor que **50 000 m² (5 ha)** | **Decisión de producto**, no norma: el piloto es para lotes urbanos (decisión del mantenedor, 17-dic-2026) |

El primer vértice puede repetirse al final (anillo cerrado, como lo entrega un mapa); el motor lo
quita antes de validar.

**Estimación sin factores.** Con la superficie dibujada y el VUS del área homogénea elegida, la
estimación es `VUS × superficie dibujada`, redondeada a 2 decimales (§5). **criterio:** omite los siete
factores del paso CUARTO de §3.1, porque un dibujo no da frente, fondo, posición ni topografía; así que
equivale a suponer que los siete valen 1.00000. Eso no es lo mismo que el lote tipo: un predio con otra
superficie que la del área base tendría un factor de área distinto de 1 (§3.3). No es el VCT de §3.1, no considera
construcciones y se presenta siempre con esa advertencia (pendiente núm. 26 de §10).

**Un dibujo, una manzana.** (Decisión del mantenedor, 17-dic-2026.) El dibujo no puede abarcar dos
manzanas, igual que una clave catastral pertenece a una sola manzana (CFEM art. 188; §8). Una
propiedad que ocupa dos manzanas son dos predios, con dos claves: se estima cada uno por separado,
con el VUS del área de su manzana. **criterio** de producto: el piloto no suma partes. La persona lo
confirma con una casilla; si algún vértice cae en otra manzana del mapa, la página se lo advierte.

**Ubicación del dibujo y banda de valor.** El VUS se localiza siempre por zona y manzana (§3.1, paso
PRIMERO) y, si la calle del acceso principal tiene banda en esa manzana, por la banda (§3.2). La
página ofrece tres caminos:

| Camino | Zona y manzana | Calle del acceso principal |
| --- | --- | --- |
| La persona las conoce | Las elige de las listas del decreto (dígitos 4.º–5.º y 6.º–8.º de la clave, CFEM art. 179) | La elige de las calles con banda de la manzana, o «otra calle» |
| No las conoce y el dibujo cae en una manzana | La página las **propone** con la manzana que contiene el centro del dibujo (o la mayoría de sus vértices) y la persona **debe aceptarlas** para seguir | La página propone la calle con banda más cercana al dibujo (≤ 30 m); la persona la confirma o cambia |
| No las conoce y el dibujo no cae en ninguna manzana | Elige el área de la lista tras aceptar un aviso de que puede ser otra | No se pregunta: sin manzana no hay banda; se usa el VUS del área |

- **Geometría de ubicación, no de valuación.** Las manzanas vienen de la capa pública «Manzanas 2025»
  y las calles de «Red Vial 2024» del Atlas Cibernético del IGECEM (servicio WFS público, sin
  restricciones de acceso declaradas; consulta del 17-dic-2026). Solo **proponen** zona, manzana y
  calle: la persona confirma, y el valor lo da el motor con las tablas del Decreto 386. Una calle se
  propone solo si su nombre coincide con el de una banda de la manzana (sin el tipo de vialidad, sin
  acentos; el nombre del decreto puede venir truncado), así que nunca se inventa una banda.
- **criterio** (producto): la distancia de 30 m entre el dibujo y la calle cubre el ancho de una calle
  urbana (7 a 20 m); es una sugerencia, no una medición.
- Donde una calle tiene dos valores en la manzana (8 manzanas en 2027, núm. 4), el motor no elige: la
  página muestra los dos y la persona escoge con la etiqueta **criterio** (confirmar con el catastro
  municipal).
- **Precisión verificada.** `packages/motor-valuacion/test/precision-tablas.test.ts` recorre la edición
  2027 completa: las 183,281 manzanas dan el VUS de su área, con su página y renglón, y cada calle con
  banda de cada manzana da el VUS de su banda, al centavo; las 8 manzanas ambiguas se rechazan.

## 4. Valor de la construcción

### 4.1 Secuencia (Manual IV.4.2)

Por **cada unidad constructiva** (edificación) adosada al inmueble:

1. Identificar su **tipología** (uso, clase y categoría) y obtener su **VUC** de la tabla.
2. Medir su **cantidad** en la unidad de medida que fija la tabla —m², m³ o ml— a 2 decimales.
3. Determinar FEC, FGC y FN, cada uno a 5 decimales.
4. **Factor aplicable de la construcción** = producto, a 5 decimales, con **piso de 0.40000**.
5. **Valor unitario aplicable** = VUC × factor, a 2 decimales.
6. **Valor de la unidad** = cantidad × valor unitario aplicable, a 2 decimales.
7. **VCC** = suma de los valores individuales.

**En el motor.** La tabla de valores de construcción es **una sola para todo el estado** (Decreto
386, págs. 722–724; CFEM art. 200), a diferencia de la del suelo, que se publica por municipio, zona
y manzana. Así que la clave de búsqueda es solo `(ejercicio, tipología)`: sin municipio, sin zona y
sin manzana. El puerto es `src/puertos/tablas-construccion.ts` y la búsqueda, `src/vuc.ts`. El puerto
devuelve también la **unidad de medida** publicada de la tipología, que es la que debe usarse para
medir la cantidad: así una cantidad en m³ no se multiplica por un valor publicado por m². La vida
útil sí la resuelve el motor, en `src/vida-util.ts`, con el cuadro del RCAT art. 48 fr. I y las 9
tipologías que el cuadro del Manual le agrega (§4.2): las 119 tipologías con precio tienen vida útil
publicada.

### 4.2 Factores de la construcción

| Factor | Fórmula | Reglas | Cita |
| --- | --- | --- | --- |
| **FEC** edad | `FEC = 1.00 − (ACI × CDA)` | ACI = años desde la construcción inicial o la última remodelación; CDA según la vida útil de la tipología; ACI > vida útil → **0.60000**; nunca < 0.60000 | Manual IV.4.2.1 núm. 1; RCAT art. 48 fr. I |
| **FGC** conservación | tabla | 1 Bueno 1.00000 · 2 Normal 0.90000 · 3 Regular 0.75000 · 4 Malo 0.40000 · 5 Ruinoso 0.08000 | Manual IV.4.2.1 núm. 2; RCAT art. 48 fr. II |
| **FN** niveles | `FN = 1.00 + ((NN − 2) × 0.002)` | 1 y 2 niveles → 1.00000; sin tope (10 niveles = 1.01600; 30 = 1.05600) | Manual IV.4.2.1 núm. 3; RCAT art. 48 fr. III |

**Vida útil y coeficiente de demérito anual (RCAT art. 48 fr. I; Manual IV.4.2.1 núm. 1).** El
cuadro de tipologías está **en las dos fuentes**. El del **Reglamento** se cotejó el 08-12-2026
contra su texto (Gaceta 01-ene-2009, reforma 17-mar-2023): los **110** códigos coinciden uno a uno y
en el mismo orden con el listado de abajo, ninguno aparece en dos vidas útiles, y los cuatro pares
tipología–vida útil que imprime el Manual en sus ejemplos de FEC (HB3 40, QG3 60, CA3 40, CE1 80)
confirman la fila de cada uno. El del **Manual** está en el folio 61 (Gaceta 29-may-2024), justo
después de la secuencia de cálculo del FEC, **impreso como imagen**: por eso no apareció al buscar en
la capa de texto del PDF el 08-12-2026. Se cotejó el **09-12-2026** contra la imagen de la página. Los
dos están cargados en `packages/motor-valuacion/src/vida-util.ts`, con una prueba que transcribe el
cuadro del Manual fila por fila.

| Años de vida útil | CDA | Tipologías |
| ---: | --- | --- |
| 15 | 0.02667 | HA1 HA2 HA3 · EB1 ED1 EG1 EL1 EM1 |
| 20 | 0.02000 | IA1 IA2 IA3 IF1 · EC2 ED2 EG2 EE1 EF2 EL2 EN1 |
| 40 | 0.01000 | HB1–HB3 HC1–HC3 · CA1–CA3 · IB1–IB3 IG2 II1 IJ2 IK3 · QA1 QA2 QE1 · EA1 EA2 EC3 EC4 EH3 EI1 EJ2 EL3 |
| 60 | 0.00667 | HD1–HD3 · CB1–CB3 CF1–CF3 · IC1–IC3 IH3 IL1 · QB3 QC1–QC3 QD1–QD3 QE2 QF1 QF2 QG3 QH1–QH3 QJ1 QK2 · EH4 EK3 EK4 |
| 70 | 0.00571 | HE1–HE3 · CC1–CC3 CF4 · ID1–ID3 IH4 IM2 · QI1–QI3 QD4 |
| 80 | 0.00500 | HF1–HF3 HG1–HG3 · CD1–CD3 CE1–CE3 · QL1–QL3 |

**Nueve tipologías que solo trae el Manual.** El cuadro del RCAT asigna vida útil a **110**
tipologías y las tablas 2027 publican valor para **119**. Las nueve restantes —**EQ1, EQ2, ER1, ER2,
ES1, ES2** (pág. 724 del Decreto 386), **IK4, IQ2, QE3** (pág. 723)— están **descritas** en el
catálogo de tipologías del Reglamento (p. ej. IK4, «INDUSTRIAL PLANTA TRATADORA MUY ALTA»; EQ1,
«ESPECIAL CONTENEDOR BAJA») pero **no en el cuadro de su art. 48 fr. I**. El cuadro del **Manual**
sí las incluye:

| Años de vida útil | CDA | Tipologías que agrega el Manual |
| ---: | --- | --- |
| 15 | 0.02667 | ES1 |
| 20 | 0.02000 | ER1 |
| 40 | 0.01000 | IK4 IQ2 EQ1 EQ2 ER2 ES2 |
| 60 | 0.00667 | QE3 |

Con ellas, el cuadro del Manual tiene **119** códigos, sin repetidos, y son **exactamente** los 119
que tienen precio en el Decreto 386. Las 110 del Reglamento están todas, cada una con la **misma**
vida útil, así que las dos fuentes no se contradicen: el Manual completa al Reglamento. El motor toma
la vida útil de esas nueve del Manual y lo dice en el resultado (`fuente: 'solo-manual'`), para que
una lección pueda citar la fuente correcta. Con esto se cierra el pendiente núm. 20 por cotejo
documental (§10).

El CDA equivale a **0.40 / vida útil** redondeado a 5 decimales, de modo que al cumplirse la vida útil
el FEC llega a su piso de 0.60000. Con decimal exacto, «llega» es exacto solo en las tres vidas que
dividen 0.40 sin residuo: 20, 40 y 80 años dan 0.60000 justo. En 15 y 60 años el cálculo queda un
poco **por debajo** (0.59995 y 0.59980) y lo rescata el piso; en **70 años** queda un poco **por
encima**, en **0.60030**, así que a los 70 años una tipología de esa vida útil todavía no está en el
piso. A partir del año siguiente aplica la regla de «edad mayor a la vida útil» y el factor es
0.60000.

Reglas de interacción:

- **El piso de 0.40000 del producto nunca se activa con las tablas publicadas.** El FEC tiene piso de
  0.60000, el FGC más bajo fuera de malo y ruinoso es 0.75000 (regular) y el FN nunca baja de
  1.00000, así que el producto más bajo alcanzable es **0.45000**. Los dos únicos grados que
  cruzarían el piso son precisamente los que el mismo párrafo del Manual excluye de él. El motor lo
  implementa porque la norma lo dice, y lo documenta porque no puede llegar a usarse.
- **Malo o ruinoso anula edad y niveles:** FEC y FN valen 1.00000 y **no aplica el piso de 0.40000**;
  se emplea el factor de la tabla (0.40000 u 0.08000) directamente (Manual IV.4.2.1, párrafo final;
  RCAT art. 48, párrafo final). Una construcción ruinosa queda en 0.08000; la misma con conservación
  regular tendría el piso de 0.40000.
- **Varias tipologías:** cada una es una unidad constructiva que se valúa aparte y se suma. En un
  edificio con bloques de tipologías distintas, a cada unidad se le aplica su VUC y su FN (Manual
  IV.4.2.1, párrafo «Para determinar el valor catastral en un edificio…»). Si varios niveles tienen
  usos distintos, cada parte es una unidad con su tipología.
- **Edad.** El Reglamento cuenta los años «hasta la fecha en que se lleve a cabo el cálculo del valor
  catastral» (RCAT art. 48 fr. I). **criterio:** se cuentan **años cumplidos enteros** y la Academia
  usa como fecha de corte el **1 de enero del ejercicio** valuado, parametrizable (§10).

**Construcciones en el piloto «Estima tu terreno»** (sesión 18). Cada construcción, hasta 10, se
dibuja como su **planta baja** y se describe solo con listas; el motor hace todas las cifras
(`superficieConstruidaDibujada`, `ubicarVuc`, `vidaUtilDeTipologia`, `valorUnidadConstructiva`).
- **criterio:** superficie construida = planta baja dibujada × número de niveles. Supone niveles de la
  misma planta; la cédula lo dice y el lector puede partir la construcción en varias si no es así.
- Solo las tipologías del Decreto 386 que se valúan por **m²** (100 de 119); las que tienen otra
  unidad (por ejemplo, por pieza) quedan fuera del piloto.
- Antigüedad: lista de 0 a 80 años y «más de 80», que se valúa como 81 años (la vida útil más larga es
  de 80 años y pasada la vida útil el FEC queda en 0.60000, §4.2: cualquier edad mayor a 80 da lo mismo). **criterio** de la lista, no de la norma.
- Las tipologías del glosario citan la «Estructura» y la «Techumbre» de su ficha (RCAT art. 48) textuales.
- Revisión técnica de apoyo pendiente: `vale-valuadora`, y después un valuador certificado.

**No confundir tablas.** El Manual trae, en su apartado de **homologación de valores unitarios de
suelo** (Gaceta 29-may-2024, págs. 91–93), otra tabla de factores de edad por rangos y otra escala de
conservación de seis grados que llega a 1.20. Esa tabla sirve para homologar valores de mercado en el
estudio de las propuestas municipales, **no** para valuar: el motor usa únicamente FEC = 1 − (ACI ×
CDA) y la escala de cinco grados de RCAT art. 48 y Manual IV.4.2.1.

## 5. Redondeo, precisión y orden

| Paso | Precisión | Cita |
| --- | --- | --- |
| Cada factor | 5 decimales | Manual IV.4.1.1 encabezado; IV.4.1 y IV.4.2, secuencias |
| Producto de factores (factor aplicable) | 5 decimales | Manual IV.4.1 y IV.4.2, secuencias |
| Valor unitario aplicable (suelo y construcción) | 2 decimales | Manual IV.4.1 y IV.4.2, secuencias |
| Superficie construida | 2 decimales | Manual IV, expresión del VCC |
| Valores (VCT, cada unidad, total) | 2 decimales, **pesos con centavos** | **criterio:** el Manual no fija decimales para el VCT (IV.4.1, paso CUARTO, núm. 5) ni para el VCC (IV.4.2, paso QUINTO, núm. 4) (§10) |

- **Aritmética decimal exacta**, nunca punto flotante binario. El redondeo se aplica **solo** en esos
  pasos y en ese orden; los cocientes intermedios no se redondean.
- **Redondear, no truncar, es norma:** el Manual dice «redondeados a cinco decimales» (IV.4.1, paso
  CUARTO, núm. 1) y «redondeado» en el producto y el valor unitario (núms. 2 y 4). **criterio:** la
  norma no resuelve el 5 exacto; la Academia redondea **con la mitad alejándose del cero** (§10).
- **Mitad del fondo.** **criterio:** en manzanero, cabecero y frentes no contiguos la mitad del fondo
  se redondea a 2 decimales, como una medida, antes de entrar a FFo y a la comparación con el fondo
  base (un fondo de 40.01 m compara 20.01 m, no 20.005 m), aunque los demás cocientes intermedios no
  se redondean. Lo confirma un valuador certificado (§10).
- **Superficies y medidas de terreno:** el Manual precisa 2 decimales para la superficie construida y
  no los precisa para el terreno. **criterio:** se normalizan a 2 decimales también el terreno, el
  frente, el fondo y el área inscrita, por coherencia con las medidas del levantamiento.
- **Sin mínimo de valor.** Las normas consultadas no fijan un valor catastral mínimo por predio; los
  únicos mínimos son los pisos de los factores. La tarifa por rangos del impuesto predial (CFEM art.
  109) es impuesto, no valor catastral.
- **Valores de centavos.** En el valor unitario aplicable del suelo no ocurre: con el piso de 0.50000 y
  un VUS de al menos $0.01, es al menos 0.005, que redondea a $0.01 con el desempate de la mitad
  alejándose del cero (**criterio**, abajo). El VCT sí puede quedar en $0.00 si la superficie es menor
  de 0.50 m² con un unitario de $0.01. Con un VUC simbólico y
  el piso de 0.40000 de la construcción, el redondeo a 2 decimales puede dejar el valor unitario
  aplicable en $0.00; es el resultado correcto de la secuencia y no se corrige (§6).

### 5.1 Los ejemplos impresos del Manual no son todos reproducibles

Se recalcularon los **30 ejemplos numéricos** de los factores (Manual IV.4.1.1 y IV.4.2.1) con
aritmética decimal exacta y redondeo a 5 decimales:

- **22** coinciden con el redondeo aritmético.
- **6** coinciden solo si se **trunca** a 5 decimales: FFe con Fe = 1.80 (impreso 0.51428, calculado
  0.51429), Fe = 2.25 (0.64285 / 0.64286), Fe = 2.50 (0.71428 / 0.71429); FI con SP = 551.70 y AI =
  473.60 (0.92921 / 0.92922); FI con SP = 3,728.45 y AI = 74.55 (0.50999 / 0.51000); FA con SP =
  197,418.55 y AB = 10,000.00 (0.71519 / 0.71520). En el mismo cuadro de FFe, los ejemplos de 2.00 y
  2.42 m solo coinciden **redondeando**, así que el cuadro mezcla los dos métodos.
- **2** no coinciden con ninguno de los dos: FFo con FoB = 20.00 y Fo = 63.35 (impreso 0.72623,
  calculado 0.72628) y FT con Fo = 56.87 y H = 3.48 (impreso 0.96941, calculado 0.96940; además el
  desarrollo impreso divide entre 56.83).

**Consecuencia para el motor:** las pruebas toman como valor esperado el que resulta de la fórmula y
el redondeo del texto normativo, no el dígito impreso en esos 8 ejemplos. Los 8 casos quedan
documentados aquí para que el contenido educativo no reproduzca la diferencia sin explicarla, y ante el
IGECEM se consultan esos 8 ejemplos impresos y el desempate del 5 exacto, no la regla: redondear es
norma (§10).

**El ejemplo de condominio (Manual IV.4.3.4, págs. 67–73).** Es el único ejemplo resuelto de
condominio del Manual: un mixto de 25 unidades. El motor lo reproduce **exacto** en los 25
indivisos, ΣTP, TC, el área común de terreno de un departamento, VCTP, el VCTC del departamento, los
dos valores de construcción privativa y su suma de $5,731,431.70, y el valor íntegro de cinco de las
siete construcciones comunes. Lo que no coincide, y por qué:

| Dato impreso | El motor calcula | Causa |
| --- | --- | --- |
| Cisterna, tipología **II1**, factor 0.88000 | 0.94000 con el cuadro del RCAT art. 48 fr. I | II1 tiene vida útil de **40 años** (CDA 0.01000) y 0.88000 es el factor de una vida de 20 a la misma edad de 6 años que implican las otras seis filas. La prueba usa la fila **tal como se imprime** (20 años) para poder reproducir el ejemplo; el factor publicado no se corrige |
| Estacionamiento $98,606.93 y barda de malla $3,112.97 | $98,609.28 y $3,113.04 | El Manual multiplica por un valor unitario aplicable **sin redondear** (147.83648 y 142.79660), mientras que su propio cuadro de construcción privativa **sí** lo redondea (4,789 × 0.96574 = 4,624.93 × 98 = 453,243.14 exacto). El motor redondea cada paso a 2 decimales (§5) |
| Cisterna por unidad $30,093.23 | $30,093.24 | El producto exacto es 30,093.23769: el Manual **trunca** aquí y redondea en otras filas (pendiente núm. 1) |
| Área común de terreno de una casa **194.48 m²** | 194.47 m² | 3,194.80 × 6.08696 % = 194.46530, que es 194.47 redondeando y 194.46 truncando: **194.48 no es ninguno de los dos**. Es la cifra que hace que la columna sume exactamente 3,194.80 (20 × 111.12 + 5 × 194.48), así que el ejemplo carga el residuo del redondeo a las casas. El motor calcula cada unidad por separado y no reparte un residuo que nadie asignó: **pendiente núm. 22** |
| Total del condominio $9,962,074.30 | $9,962,041.90 | Suma de las tres causas anteriores: $32.40 |

El propio cuadro de totales no es consistente consigo mismo: imprime **$305,071.98** para el
departamento 2 y **$305,072.00** para el 1, que tienen exactamente las mismas entradas.

## 6. La edición 2027 y lo que publica tal cual

Los datos publicados **nunca se corrigen** en la Academia: lo anómalo se documenta y se etiqueta.
Después de publicadas las tablas, cotejarlas y tramitar la **fe de erratas** corresponde a la
autoridad catastral municipal, que informa al Delegado Regional del IGECEM (Manual IV, regla VCI004).

| Caso en el Decreto 386 | Lectura normativa | Tratamiento |
| --- | --- | --- |
| **Un área con el mismo código en varias zonas** (834 renglones) | El área homogénea es un polígono de manzanas completas y la ley no la obliga a quedar dentro de una zona; la tabla imprime un renglón por zona y manzana (CFEM arts. 187, 188 y 194) | Es **una sola área** que cruza zonas: la zona es atributo de la manzana. Se conserva el renglón como se imprime; si algún atributo difiere entre zonas, es anomalía y no se consolida |
| **Una banda repetida con el mismo valor** | La tabla tiene un renglón por manzana y la banda abarca frentes completos de varias manzanas | Normal. No se fusionan renglones |
| **Una banda que toca manzanas de varios códigos de área** (18 casos) | Una banda debe estar delimitada **dentro de una sola** área homogénea, con un código y un valor por cada área que cruce la vialidad, y un código por cada clave de calle (RCAT art. 44 fr. I y II; art. 46) | **Anomalía de la publicación.** Se documenta sin corregir; clasificar cada caso exige el gráfico de bandas del municipio (§10) |
| **Valor unitario impreso 0.0** en un área tipo `I 2` (Tultitlán, zona 01, COD 060, pág. 31) | Los valores simbólicos solo proceden en áreas de tipo **especial**: ruinas o sitios arqueológicos, cuerpos de agua y reservas naturales (CFEM art. 195 fr. I). Un tipo industrial no es especial | Posible error u omisión de la publicación. Se conserva **en cuarentena** con el motivo «valor cero publicado en área no especial»; no se carga al catálogo y no se valúa con él. Al 8-dic-2026 no se localizó fe de erratas publicada |
| **Valores menores a $1.00** (52 registros) | En áreas **especiales (L)** el valor debe ser simbólico y no requiere actualización ni soportes (CFEM art. 195 fr. I). Para forestal (F), agrícola (A), eriazo (G) y agostadero (B) la norma no prevé valores simbólicos: son valores de decreto (RCAT art. 47; CFEM art. 186) | Se aceptan sin corregir. Las áreas L se etiquetan «valor simbólico (CFEM 195)»; los demás, «valor publicado bajo» (§10) |
| **Valores atípicos** (> 3 desviaciones, 170 registros cargables) | Ninguna norma consultada fija un umbral estadístico. La revisión técnica de las propuestas existe y la hace el IGECEM en julio y agosto, con soportes que acrediten valores equiparables a los de mercado (CFEM art. 195 fr. I y II; art. 196) | La prueba de 3σ es **control editorial de la Academia**, rotulado como tal, nunca como norma |

### 6.1 Estados de una edición de tablas

La norma distingue: propuesta municipal con soportes (1 ene – 30 jun) → opinión técnica del IGECEM
(jul–ago, enviada en los primeros 7 días de septiembre) → validación en cabildo e iniciativa a la
Legislatura (a más tardar el 15 de octubre) → aprobación en la primera quincena de noviembre →
publicación en la Gaceta → cotejo municipal y fe de erratas si procede → **vigencia el 1 de enero**
(CFEM art. 195; Manual IV, regla VCI004).

De ahí los tres estados del catálogo de la Academia:

| Estado | Significado | El motor |
| --- | --- | --- |
| `draft` | Extraída del decreto, sin cotejo completo | No valúa |
| `validated` | V1–V5 sin diferencias y cotejada contra la Gaceta | Valúa solo en **modo de práctica explícito** |
| `in_force` | Publicada y con fecha ≥ 1 de enero del ejercicio | Valúa |

La promoción de una edición la hace `data-pipeline/promote_edition.py`, que lee la evidencia de
`catalog.validation_run` y se niega si a una capa V1–V5 le falta una corrida, tiene una fallida o no cubre
los 125 municipios; `in_force` exige además que ya haya llegado el 1 de enero del ejercicio. El estado
vive en `catalog.value_table_edition.status` (migración 0010).

Un valor publicado nunca se sustituye por uno no publicado. Cada ejercicio se valúa con **su** tabla:
no hay transición ni promedio entre ediciones, y desde el 1 de enero el predio toma el área, el VUS y
el lote base de la edición nueva (CFEM arts. 195, 196 y 198 Bis).

## 7. Condominios

### 7.1 Definiciones (RCAT art. 63)

| Término | Qué es |
| --- | --- |
| **TP** área privativa de terreno | Superficie de terreno con derecho de propiedad y uso exclusivo del condómino. Solo determinable en condominio **horizontal** |
| **CP** área privativa de construcción | Superficie de construcción con derecho de propiedad y uso exclusivo |
| **PIN** indiviso | **Porcentaje** que representa, para cada unidad, las superficies comunes en copropiedad |
| **TC** área común de terreno | `TC = TT − ΣTP` |
| **CC** área común de construcción | `CC = CT − ΣCP` |

### 7.2 El indiviso

Orden de prelación (RCAT art. 63 fr. IV; Manual IV.4.3.4 núm. 1):

- **a)** el de la memoria descriptiva o el reglamento interno, autorizados por autoridad competente;
- **b)** el acordado por los condóminos en asamblea general, con acta;
- **c)** a falta de los anteriores, lo determina la autoridad catastral:
  - horizontal `PIN = (TP / ΣTP) × 100`;
  - vertical `PIN = (CP / ΣCP) × 100`;
  - mixto, **las dos fuentes no dicen lo mismo** (ver el párrafo siguiente).

**criterio · contradicción entre fuentes en el condominio mixto.** El **Reglamento** (art. 63 fr. IV
inciso c) núm. 3) da una sola fórmula para el mixto: `PIN = (TP o CP) / (ΣTP + ΣCP) × 100`, con TP
para las partes horizontales y CP para las verticales. El **Manual** (IV.4.3.4 núm. 1 inciso c)
fr. III) parte el caso en dos: `PIN = (CP / ΣCP) × 100` **cuando todas las unidades cuentan con
construcción**, y solo si alguna no la tiene, `TP / (ΣTP + ΣCP)` para las horizontales y
`CP / (ΣTP + ΣCP)` para las verticales, con ΣTP de la parte horizontal y ΣCP de la parte vertical.

Lo decide el **ejemplo resuelto del propio Manual** (§5.1): sus 25 unidades **todas** tienen
construcción, así que por su fr. III le tocaría `CP / ΣCP`, que daría 72 / 1,930 = **3.73057 %** por
departamento. El indiviso impreso es **3.47826 %**, que es 72 / (630 + 1,440): el terreno privativo
de la parte horizontal más la construcción privativa de la parte vertical. Es decir, el ejemplo del
Manual aplica la fórmula del Reglamento y **no** su propia fr. III.

Por eso el motor usa por defecto la fórmula del Reglamento, que es la que concuerdan el Reglamento y
el ejemplo del Manual, y expone el parámetro `indivisoMixtoDelManual` para la lectura literal de la
fr. III, con aviso. Queda como **pendiente núm. 21** ante el IGECEM.

El indiviso calculado se redondea a **5 decimales**, la precisión con que el Manual imprime los
suyos (3.47826 %, 6.08696 %). Con esa precisión, tres unidades iguales suman 99.99999 %, no 100: de
ahí que el cierre se valide con tolerancia.

La autoridad puede verificarlos con `PIN = (VCU / ΣVCU) × 100`. El indiviso elegido es **invariable**:
solo cambia por ley o por acuerdo de los condóminos. **La suma de todos los indivisos debe ser igual
al cien por ciento.**

**criterio.** La norma no dice qué hacer si los indivisos de a) o b) no suman 100. El motor valida el
cierre con una **tolerancia parametrizada**; si no cierra, marca «indivisos no cierran» y, en modo de
práctica, permite el método c) con aviso (§10).

### 7.3 Fórmulas de la unidad (RCAT art. 64; Manual IV.4.3.4)

```
Horizontal:  VCUH = VCTP + VCTC + VCCP + VCCC
Vertical:    VCUV =         VCTC + VCCP + VCCC        (no existe área privativa de terreno)

VCTP = TP × VUS
VCTC = (TC × PIN) × VUS
VCCP = CP × VUC × (FEC × FGC × FN)          por cada tipología privativa
VCCC = (CC × PIN) × VUC × (FEC × FGC × FN)  por cada tipología común
```

- **Mixto:** cada unidad se valúa con la fórmula de su parte; primero las horizontales y después las
  verticales (Manual IV.4.3.4 núm. 2 fr. VIII).
- Las **áreas comunes se valúan aparte y se reparten por indiviso**; no están absorbidas en la unidad
  privativa (RCAT art. 64).
- El Manual da **dos formas** de repartir una construcción común y dice que «la variación en los
  resultados es mínima, debido fundamentalmente al redondeo de las superficies calculadas mediante
  el indiviso»: (1) multiplicar el **valor** íntegro de la construcción común por el indiviso, que
  es la que usa su ejemplo resuelto y la que el motor aplica por defecto; (2) multiplicar la
  **superficie** que corresponde al indiviso por el valor unitario aplicable, que es la fórmula
  literal de arriba y está en el parámetro `areasComunesPorSuperficie`. En el ejemplo del Manual la
  diferencia entre las dos es de $4.17 sobre $54,027.30, un 0.008 %.
- `PIN` entra en las fórmulas como **fracción** del porcentaje (un indiviso de 2.5 % multiplica por
  0.025).
- Las modalidades son horizontal, vertical y mixto (Manual IV.4.3.2). **criterio:** una copropiedad
  de hecho, sin la formalidad del régimen, se valúa **por analogía** como horizontal (§10).

**criterio · contradicción entre fuentes.** El CFEM art. 199, último párrafo, manda obtener el valor
del terreno de cada unidad con los factores de mérito o demérito, tomando la superficie privativa más
la parte indivisa común. Las fórmulas del RCAT art. 64 y del Manual IV.4.3.4 escriben, en cambio,
`VCTP = TP × VUS` y `VCTC = (TC × PIN) × VUS`, **sin factores de terreno**. El motor aplica por
defecto la fórmula literal del Reglamento y del Manual, y expone un parámetro para aplicar los
factores del predio matriz, rotulado «lectura del CFEM 199» (§10).

**criterio · estacionamientos, bodegas y azoteas de uso exclusivo.** La norma no los trata
expresamente. Se sigue la escritura constitutiva o la memoria descriptiva: si el elemento es
propiedad exclusiva de la unidad, es **privativo**; si es común con asignación de uso exclusivo,
sigue siendo **común** y entra por indiviso. Cada elemento del condominio sintético se declara
`privativo` o `comun`; el motor no lo infiere (§10).

## 8. Casos borde

| Caso | Regla |
| --- | --- |
| **Predios rústicos** | Misma fórmula general. Los usos agrícola (A), agostadero (B), forestal (F) y eriazo (G) son tipos de área homogénea de la misma tabla, con su VUS en la unidad que esta fije y los mismos factores (CFEM arts. 192, 193 fr. I, 198 y 199; RCAT art. 47). El **Manual** tampoco trae una regla de valuación propia del predio rústico (§8.1) |
| **Tipos especiales** | **L** (ruinas o sitios arqueológicos, cuerpos de agua, reservas y áreas naturales protegidas) con valor **simbólico** obligatorio y sin actualización (CFEM art. 195 fr. I). G, B y F no tienen regla especial de valor |
| **Predio sin acceso a calle** | Posición **interior**, FP = 0.50, que anula los demás factores del terreno (Manual IV.4.1.1 núm. 6) |
| **Predio con restricción total** | Sin área aprovechable, FR = 0.50, con dictamen oficial (Manual IV.4.1.1 núm. 7) |
| **Predio en dos áreas o dos zonas** | No debería ocurrir: las áreas se integran por manzanas completas y la clave catastral pertenece a una sola manzana (CFEM art. 188). **criterio:** se valúa con el área de la manzana de su clave; la superficie no se parte ni se promedia, y el caso se resuelve actualizando el padrón, no valuando (§10) |
| **Predio con frente a más de una vialidad, sin banda** | Cambian la posición (esquinero 1.10, frentes no contiguos 1.10, cabecero 1.20, manzanero 1.30) y el fondo (50 % en manzanero, cabecero y frentes no contiguos). El VUS no cambia. Con dos o más frentes, el área inscrita es un solo rectángulo (Manual IV.4.1.1 núm. 2 y 6; IV.4.1.2) |
| **Predios en litigio** | Sin tratamiento en las normas consultadas (§10) |
| **Pendiente longitudinal al acceso** | FT = 1.00000 por el Manual (IV.4.1.1 núm. 5), pero el predio sintético no declara la dirección de la pendiente y el motor no la modela: hueco conocido (§3.4) |
| **Construcciones no manifestadas** | Los capítulos de manifestación catastral y actualización del padrón no se han cotejado; el motor valúa lo que el predio sintético declara (§10) |

### 8.1 El medio rural en el Manual (pendiente núm. 17)

Se cotejó el Manual completo el **09-12-2026**: la capa de texto de sus 174 páginas con los términos
rústico, rural, agrícola, agostadero, forestal, eriazo, ejidal y hectárea, y **como imagen** las 23
páginas que el texto no cubre (folios 56 y 59, los gráficos de terrenos, y folios 112 a 176, los
formatos), siguiendo la lección del pendiente núm. 20. Resultado: **el apartado IV.4, que es el de la
valuación (folios 44 a 76), no tiene ninguna regla para el predio rústico**. Sus factores, ejemplos y
gráficos son los de §3.4, y la hoja de valuación catastral de los formatos (folio 170) solo trae esos
mismos factores. Lo rural del Manual está en otros procedimientos:

| Dónde | Qué dice | Para la Academia |
| --- | --- | --- |
| III.1.4.2 fr. VII inciso a) (folio 31) | Cómo se levantan las manzanas de poblaciones con áreas homogéneas rústicas, y las zonas de transición | Módulo 3 (levantamiento); no cambia ninguna cifra |
| IV.4.3.3 (folios 66 y 67) | El croquis de localización de un predio rústico indica las poblaciones cercanas y las distancias a ellas y a los cruces de caminos | Módulo 7 (documentación del condominio) |
| V.3, regla VUSYC017 (folios 79 y 80) | Cómo se describe un área homogénea rústica en su manifestación: servicios, accesos, distancia a poblados, uso, régimen y suelo (textura, capa superior, topografía) | Módulo 4: de dónde sale el VUS de un área rústica |
| V.4 núm. 5 (folio 82) | El VUS propuesto de un área rústica puede sustentarse en **estudios de valuación por productividad del suelo**, con al menos cinco soportes por área | Módulo 4; el motor no lo usa: recibe el VUS ya publicado |
| V.4 núm. 8 inciso d) (folios 83 y 84) | Un área rústica sin operaciones comerciales puede actualizarse con un factor de incremento **menor** al promedio, con una reducción del 20 % al 50 % que fija la autoridad municipal | Módulo 4; ídem |

**Consecuencia para el motor: ninguna.** El predio rústico se valúa con la fórmula general, el VUS del
área de su manzana y los mismos factores; lo que distingue al medio rural ya viene incorporado en el
VUS publicado del área A, B, F o G (CFEM art. 187; RCAT art. 47). Si una lección necesita más, por
ejemplo la valuación por productividad, se cita el apartado V como **procedimiento de la autoridad
para proponer valores**, nunca como paso del cálculo del valor catastral.

## 9. Resumen para el motor

1. **Edición:** valuar solo con `in_force`, o con `validated` en modo de práctica. Los datos
   publicados no se corrigen; las anomalías se etiquetan.
2. **Claves:** área `(municipio, ejercicio, código)`; manzana → área `(municipio, ejercicio, zona,
   manzana)`; banda `(municipio, ejercicio, zona, manzana, código)`; unicidad por `(municipio,
   ejercicio, tipo de registro, código)`. Los códigos de banda son tres dígitos consecutivos desde
   **300** (RCAT art. 46) y la norma no topa la numeración de las áreas, así que un municipio puede
   tener áreas numeradas en 300 o más: el **tipo de registro nunca se infiere del número**.
3. **Normalizar entradas:** superficies y medidas a 2 decimales, en aritmética decimal exacta.
4. **Ubicar el VUS:** área de la manzana de la clave; si el acceso principal da a una calle con banda
   en esa manzana, el VUS de la banda para **todo** el predio, sin franja.
5. **Lote base:** fondo base y área base del área de la manzana, también en banda.
6. **Factores del terreno:** cada uno a 5 decimales; con posición interior los demás valen 1; fondo
   al 50 % en manzanero, cabecero y frentes no contiguos; FA topado en 1.00000.
7. **Factor aplicable del terreno:** producto a 5 decimales con piso de 0.50000.
8. **Suelo:** valor unitario aplicable = VUS × factor, a 2 decimales; **VCT** = valor unitario
   aplicable × SP, a 2 decimales (**criterio**, §5).
9. **Por unidad constructiva:** cantidad a 2 decimales en la unidad de su tipología; FEC con piso de
   0.60000; FGC; FN, que no se aplica con conservación mala o ruinosa; producto a 5 decimales con
   piso de 0.40000 salvo malo o ruinoso; valor unitario aplicable y valor a 2 decimales.
10. **VCC** = suma de las unidades. **Valor catastral** = VCT + VCC, en pesos con centavos, sin
    mínimo.
11. **Condominios:** modalidad declarada; PIN por prelación a), b), c) con cierre en 100 y tolerancia
    parametrizada; `TC = TT − ΣTP`, `CC = CT − ΣCP`; `TCI` y `CCI` por indiviso; VCUH o VCUV con
    componentes comunes explícitos; terreno sin factores por defecto, con parámetro para la lectura
    del CFEM 199.
12. **Nunca** se infieren insumos de juicio (§3.5), ni se calcula un valor con una edición que no
    esté en el estado permitido.
13. **Superficie dibujada (piloto, §3.6):** cada vértice WGS84 a UTM zona 14 norte (EPSG:32614),
    redondeado al milímetro; fórmula del topógrafo exacta sobre un polígono simple; 2 decimales; tope
    de 50 000 m². **Estimación sin factores** = VUS × superficie dibujada, a 2 decimales. Ninguna de
    las dos entra a la secuencia del VCT. Un dibujo por manzana; una propiedad en dos manzanas son dos
    predios y se estiman por separado.

### 9.1 Casos de prueba iniciales

Datos **inventados**, resultados calculados con la secuencia de este documento. Sirven como pruebas
unitarias del motor junto con los ejemplos del Manual que sí son reproducibles (§5.1). El valor del suelo ya
está implementado en `packages/motor-valuacion` (módulos `decimal.ts` y `terreno.ts`) con estos casos y los
ejemplos reproducibles del Manual como pruebas, y la ubicación del VUS en `vus.ts` sobre el puerto
`puertos/tablas-suelo.ts`, con los adaptadores de CSV y en memoria y una prueba contra los 12,079
registros publicados de los 125 municipios. La construcción está en `construccion.ts` (los cuatro
ejemplos impresos de FEC, los tres de FN y el cuadro de niveles del Manual son pruebas) y el valor
catastral total en `catastral.ts`. El VUC se ubica en `vuc.ts` sobre
`puertos/tablas-construccion.ts`, con una prueba contra las **119 tipologías** publicadas. La
compuerta del estado de la edición es una sola para todo el motor (`edicion.ts`). El cuadro de
tipología → vida útil está en `vida-util.ts`, cotejado contra el texto del Reglamento y contra la
imagen del cuadro del Manual, que agrega las 9 tipologías que el Reglamento omite (§4.2). Los
**condominios** están en `condominio.ts`, con el ejemplo resuelto de 25 unidades del Manual como
prueba (§5.1).

| Caso | Entradas | Esperado |
| --- | --- | --- |
| Terreno intermedio, regular, a nivel | SP 250.00 m², VUS $1,800.00, Fe 8.00, Fo 31.25, FoB 25.00, AB 200.00 | FFe 1.00000 · FFo 0.92000 · FA 0.94000 · FI = FT = FP = FR 1.00000 · factor **0.86480** · valor unitario aplicable **$1,556.64** · **VCT $389,160.00** |
| Construcción | 120.00 m², VUC $5,000.00, vida útil 40 años (CDA 0.01000), 20 años, conservación normal, 2 niveles | FEC 0.80000 · FGC 0.90000 · FN 1.00000 · factor **0.72000** · valor unitario aplicable **$3,600.00** · **VCC $432,000.00** |
| Valor catastral del mismo predio | los dos anteriores | **$821,160.00** |
| Predio interior | cualquier geometría, FP interior | factor **0.50000** exacto; valor unitario aplicable = 50 % del VUS |
| Cabecero con fondo largo | Fo = 2 × FoB, FP cabecero | fondo al 50 % → FFo **1.00000**; factor **1.20000** (sin tope) |
| Ruinosa en edificio alto | conservación ruinosa, 20 años, 8 niveles | FEC = FN = 1.00000, sin piso → factor **0.08000** |
| Piso del terreno | producto de factores 0.41000 | factor aplicable **0.50000** |
| Piso de construcción | FEC 0.60000 × FGC 0.75000 × FN 1.00000 = 0.45000 | **0.45000**; con FGC regular el piso de 0.40000 no se activa |
| Valor de centavos | VUS $0.05, factor 0.86480, SP 10,000.00 m² | valor unitario aplicable **$0.04** · VCT **$400.00** |
| Manzana fuera de tabla | manzana no publicada, sin declarar manzana nueva | error «manzana fuera de tabla», sin valor |
| Renglón en cuarentena | área con valor publicado 0.0 | error «sin valor publicado», sin valor |

## 10. Pendientes de confirmación

El **IGECEM** es el órgano rector del catastro en el Estado de México: las consultas normativas y de
criterio se dirigen a él, por conducto de la **autoridad catastral municipal** y del **Delegado
Regional** que corresponda. Si este material se adapta a otra entidad, la consulta se dirige a su
propio órgano rector: en Nuevo León, el **Instituto Registral y Catastral del Estado de Nuevo León
(IRCNL)**. Lo marcado **criterio** en este documento no se publica
como norma hasta que lo revise un **valuador certificado**; lo que requiere una interpretación
oficial se consulta además ante el IGECEM.

| # | Pendiente | Ante quién |
| --- | --- | --- |
| 1 | El desempate del 5 exacto, y por qué 8 ejemplos impresos del Manual truncan si el texto manda redondear (IV.4.1, paso CUARTO, núms. 1, 2 y 4) (§5.1) | IGECEM |
| 2 | Lote base de los predios en banda: usar el del área contenedora (§3.3) | Valuador certificado · IGECEM |
| 3 | Unicidad del número de área por municipio en todas las ediciones (§9 núm. 2) | IGECEM |
| 4 | Clasificación de las 18 bandas que tocan varios códigos de área: margen, error de impresión u otro; requiere el gráfico de bandas municipal (§6) | Valuador certificado · catastro municipal |
| 5 | Valor que opera para el renglón con 0.0 y existencia de fe de erratas del Decreto 386 (§6) | Catastro municipal · IGECEM |
| 6 | Si los valores F, A, G y B menores a $1.00 son intencionales (§6) | IGECEM · catastro municipal |
| 7 | Si la revisión técnica del IGECEM usa algún umbral documentado para valores extremos (§6) | IGECEM |
| 8 | No duplicar el demérito por riesgo cuando el riesgo ya motivó la banda (§3.4) | Valuador certificado |
| 9 | Fecha de corte y conteo de la edad en años cumplidos (§4.2) | Valuador certificado |
| 10 | Criterio para sótanos, entrepisos y azoteas como unidades constructivas, y conteo de niveles | Valuador certificado |
| 11 | Tolerancia de cierre de los indivisos (§7.2) | Valuador certificado |
| 12 | Qué lectura aplica al terreno en condominio: RCAT 64 y Manual IV.4.3.4 sin factores, o CFEM 199 con factores (§7.3) | Valuador certificado · IGECEM |
| 13 | Elementos de uso exclusivo (cajones, bodegas, azoteas): privativo o común (§7.3) | Valuador certificado |
| 14 | Criterio para predios que rebasan su manzana, fusionados o mal delimitados (§8) | Valuador certificado |
| 15 | Tratamiento de predios en litigio (§8) | Área jurídica · IGECEM |
| 16 | Manifestación catastral y efectos de la actualización de oficio de construcciones no manifestadas (§8) | Consultar CFEM y RCAT; IGECEM |
| 17 | ~~Reglas específicas del medio rural en apartados del Manual aún no cotejados (§8)~~ · **Resuelto el 09-12-2026 por cotejo documental**: el Manual completo, en texto y como imagen, no trae ninguna regla de valuación propia del predio rústico; lo rural está en el levantamiento, el croquis y el estudio de valores unitarios del apartado V (§8.1). El motor no cambia | Cotejo documental |
| 18 | ~~Cuadro de vida útil y CDA: cotejar el listado de tipologías contra la Gaceta antes de cargarlo como catálogo (§4.2)~~ · **Resuelto el 08-12-2026**: las 110 tipologías coinciden con el texto del Reglamento y con los ejemplos del Manual; cargado en `src/vida-util.ts`. Lo que destapó está en el núm. 20 | Cotejo documental |
| 19 | ~~Los 8 renglones de banda cuyo nombre de calle pierde una vocal acentuada en la capa de texto del PDF: cotejar contra la imagen de la página y registrarlos como excepción documentada de la fuente, sin corregir el dato extraído (§3.2)~~ · **Resuelto el 09-12-2026 por cotejo documental**: la imagen de las págs. 200, 390, 539, 563, 564 y 596 **imprime** la «Ã»; el dato extraído es el publicado, no se corrige ni se pone en cuarentena, y una prueba fija los 8 renglones (§3.2) | Cotejo documental (V5) |
| 20 | ~~Qué vida útil opera para las **9 tipologías con valor publicado 2027 y sin vida útil en el RCAT art. 48 fr. I** (EQ1, EQ2, ER1, ER2, ES1, ES2, IK4, IQ2, QE3)~~ · **Resuelto el 09-12-2026 por cotejo documental**: el cuadro del Manual IV.4.2.1 núm. 1 (folio 61, Gaceta 29-may-2024), impreso como imagen, las incluye con vidas de 15, 20, 40 y 60 años, y coincide con el Reglamento en las otras 110; cargado en `src/vida-util.ts` (§4.2) | Cotejo documental |
| 21 | Qué fórmula opera para el indiviso de un condominio **mixto cuyas unidades todas tienen construcción**: la del Reglamento, `(TP o CP) / (ΣTP + ΣCP)`, que es la que aplica el ejemplo resuelto del Manual, o la fr. III del Manual, `CP / ΣCP`, que daría otro indiviso para las mismas superficies (§7.2) | **IGECEM** · valuador certificado |
| 22 | Quién absorbe el **residuo del redondeo** de las áreas comunes repartidas por indiviso: las superficies por unidad, redondeadas a 2 decimales, no suman TC (en el ejemplo del Manual faltan 0.05 m², es decir **500 cm²**, que el cuadro impreso carga a las casas: 5 casas × 0.01 m²). Lo mismo aplica a los valores (§5.1) | Valuador certificado · IGECEM |
| 23 | Si el **valor unitario aplicable se redondea antes** de multiplicar por la superficie: el texto del Manual lo redondea a 2 decimales (IV.4.1, paso CUARTO, núms. 4 y 5), mientras que la expresión compacta `VCT = SP (VUS (FFe × … × FR))` lo multiplica sin redondear. Caso análogo en construcción: el ejemplo resuelto de IV.4.3.4 multiplica sin redondear los valores unitarios de construcción del estacionamiento y la barda (§5.1), contra IV.4.2, paso QUINTO, núms. 3 y 4. El motor sigue el texto | **IGECEM** |
| 24 | Cómo se redondea el **VCT final**: el Manual no le fija decimales (IV.4.1, paso CUARTO, núm. 5); la Academia lo redondea a 2 decimales (§5) | **IGECEM** |
| 25 | Redondear a 2 decimales la **mitad del fondo** en manzanero, cabecero y frentes no contiguos antes de compararla y de usarla en FFo (§3.4, §5) | Valuador certificado |
| 26 | Si una **estimación sin factores** sobre una superficie dibujada en el mapa (§3.6) puede mostrarse al público como referencia educativa, y con qué advertencias | Valuador certificado |
| 27 | ~~Cómo comprobar que un dibujo no rebase su manzana~~ Resuelto el 17-dic-2026 con las capas públicas «Manzanas 2025» y «Red Vial 2024» del Atlas Cibernético (§3.6); queda confirmar con Regina y Priscila que publicar su geometría derivada cumple los términos del servicio | Regina · Priscila |

## 11. Trazabilidad

- Las citas se verificaron contra el texto vigente de cada fuente el **8-dic-2026**; la copia de
  respaldo de los PDF no se versiona en este repositorio (ver `data-pipeline/protocolo_validacion.md`).
- Los datos del Decreto 386 cargados en la Academia pasaron las cinco capas de validación V1–V5
  (`data-pipeline/protocolo_validacion.md`; evidencia en `data/land_values/2027/`).
- Este documento no contiene datos de ningún sistema institucional, padrón ni predio real, ni
  procedimientos internos de operación de ninguna dependencia: solo normas públicas y los criterios
  que la Academia adopta de forma explícita.
