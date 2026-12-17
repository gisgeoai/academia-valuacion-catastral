---
version: 0.1
name: academia-valuacion-catastral
description: >-
  Sistema de diseño propio de la Academia de Valuación Catastral: una hoja técnica, no un panel de
  marca. Papel cálido y reglas de 1 px como estructura, geometría cuadrada, un solo acento azul
  pizarra para la acción y el foco, y toda cifra en monoespaciado con cifras tabulares junto a la
  fuente que la publica. Claro y oscuro son iguales en jerarquía; el contraste se verifica con
  código, no a ojo.
fecha: 2026-12-10
duenio: ulises-ux
referencias: [IBM, Databricks, Tailwind CSS, GitBook, Linear]

colors:
  fondo: "#f8f7f4"
  superficie: "#ffffff"
  superficie-hundida: "#efede9"
  texto: "#1f2328"
  texto-suave: "#4a5058"
  texto-tenue: "#5c6269"
  borde: "#d6d3cc"
  borde-control: "#6f757c"
  acento: "#0b5d7a"
  acento-activo: "#084a62"
  acento-lavado: "#e2eef3"
  exito: "#0f6b3c"
  error: "#b3261e"
  criterio: "#8a5a00"
  sobre-acento: "#ffffff"
  mapa-area: "#6a4a9c"
  mapa-banda: "#b5480a"

colors-dark:
  fondo: "#14171a"
  superficie: "#1c2024"
  superficie-hundida: "#23282d"
  texto: "#e8e6e1"
  texto-suave: "#b4b8bd"
  texto-tenue: "#9aa0a6"
  borde: "#3a3f45"
  borde-control: "#8b9298"
  acento: "#7cc4dd"
  acento-activo: "#a7d9ea"
  acento-lavado: "#17303a"
  exito: "#6fd79b"
  error: "#f3a39d"
  criterio: "#e3c070"
  sobre-acento: "#14171a"
  mapa-area: "#c3a9ee"
  mapa-banda: "#f5a66b"

typography:
  display:
    fontFamily: Inter
    fontSize: 2.5rem
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: -0.02em
  titulo-1:
    fontFamily: Inter
    fontSize: 2rem
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: -0.01em
  titulo-2:
    fontFamily: Inter
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: 0
  titulo-3:
    fontFamily: Inter
    fontSize: 1.1875rem
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: 0
  entrada:
    fontFamily: Inter
    fontSize: 1.1875rem
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: 0
  cuerpo:
    fontFamily: Inter
    fontSize: 1.0625rem
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: 0
  cuerpo-chico:
    fontFamily: Inter
    fontSize: 0.9375rem
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0
  pie:
    fontFamily: Inter
    fontSize: 0.8125rem
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: 0
  epigrafe:
    fontFamily: IBM Plex Mono
    fontSize: 0.8125rem
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0.08em
    textTransform: uppercase
  etiqueta-campo:
    fontFamily: Inter
    fontSize: 0.9375rem
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0
  boton:
    fontFamily: Inter
    fontSize: 1rem
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0
  cifra-destacada:
    fontFamily: IBM Plex Mono
    fontSize: 2rem
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: 0
    fontVariantNumeric: tabular-nums
  cifra:
    fontFamily: IBM Plex Mono
    fontSize: 1.0625rem
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0
    fontVariantNumeric: tabular-nums
  factor:
    fontFamily: IBM Plex Mono
    fontSize: 0.9375rem
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0
    fontVariantNumeric: tabular-nums
  clave:
    fontFamily: IBM Plex Mono
    fontSize: 0.9375rem
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: 0.03em
  formula:
    fontFamily: IBM Plex Mono
    fontSize: 0.9375rem
    fontWeight: 400
    lineHeight: 1.7
    letterSpacing: 0

rounded:
  none: 0px
  xs: 2px
  sm: 4px
  md: 8px

opacity:
  mapa-area: 0.14
  mapa-banda: 0.28

spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  seccion: 64px
  seccion-amplia: 96px

components:
  boton-primario:
    backgroundColor: "{colors.acento}"
    textColor: "{colors.sobre-acento}"
    typography: "{typography.boton}"
    rounded: "{rounded.sm}"
    padding: 12px 20px
    minHeight: 44px
  boton-secundario:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.acento}"
    typography: "{typography.boton}"
    rounded: "{rounded.sm}"
    padding: 12px 20px
    minHeight: 44px
    border: 1px solid {colors.borde-control}
  boton-fantasma:
    backgroundColor: transparent
    textColor: "{colors.acento}"
    typography: "{typography.boton}"
    rounded: "{rounded.sm}"
    padding: 12px 12px
    minHeight: 44px
  campo-texto:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.texto}"
    typography: "{typography.cuerpo}"
    rounded: "{rounded.sm}"
    padding: 10px 12px
    minHeight: 44px
    border: 1px solid {colors.borde-control}
  campo-cifra:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.texto}"
    typography: "{typography.cifra}"
    rounded: "{rounded.sm}"
    padding: 10px 12px
    minHeight: 44px
    border: 1px solid {colors.borde-control}
    textAlign: right
  campo-error:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.texto}"
    typography: "{typography.cuerpo}"
    rounded: "{rounded.sm}"
    padding: 10px 12px
    minHeight: 44px
    border: 1px solid {colors.error}
  tabla-datos:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.texto}"
    typography: "{typography.cuerpo-chico}"
    rounded: "{rounded.none}"
    padding: 0px
  celda-cifra:
    backgroundColor: transparent
    textColor: "{colors.texto}"
    typography: "{typography.cifra}"
    rounded: "{rounded.none}"
    padding: 10px 12px
    textAlign: right
  renglon-total:
    backgroundColor: "{colors.superficie-hundida}"
    textColor: "{colors.texto}"
    typography: "{typography.cifra}"
    rounded: "{rounded.none}"
    padding: 12px
  paso:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.texto}"
    typography: "{typography.cuerpo}"
    rounded: "{rounded.sm}"
    padding: 16px
    border: 1px solid {colors.borde}
  paso-en-curso:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.texto}"
    typography: "{typography.cuerpo}"
    rounded: "{rounded.sm}"
    padding: 16px
    borderLeft: 3px solid {colors.acento}
  paso-valido:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.texto}"
    typography: "{typography.cuerpo}"
    rounded: "{rounded.sm}"
    padding: 16px
    borderLeft: 3px solid {colors.exito}
  paso-error:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.texto}"
    typography: "{typography.cuerpo}"
    rounded: "{rounded.sm}"
    padding: 16px
    borderLeft: 3px solid {colors.error}
  chip-fuente:
    backgroundColor: "{colors.acento-lavado}"
    textColor: "{colors.texto}"
    typography: "{typography.pie}"
    rounded: "{rounded.xs}"
    padding: 2px 8px
    minHeight: 24px
  etiqueta-criterio:
    backgroundColor: transparent
    textColor: "{colors.criterio}"
    typography: "{typography.epigrafe}"
    rounded: "{rounded.xs}"
    padding: 2px 6px
    border: 1px solid {colors.criterio}
  cita-normativa:
    backgroundColor: "{colors.superficie-hundida}"
    textColor: "{colors.texto-suave}"
    typography: "{typography.cuerpo-chico}"
    rounded: "{rounded.none}"
    padding: 12px 16px
    borderLeft: 3px solid {colors.borde-control}
  aviso-uso-educativo:
    backgroundColor: transparent
    textColor: "{colors.texto-tenue}"
    typography: "{typography.pie}"
    rounded: "{rounded.none}"
    padding: 8px 24px
    borderTop: 1px solid {colors.borde}
  nota-practica:
    backgroundColor: transparent
    textColor: "{colors.texto-suave}"
    typography: "{typography.cuerpo-chico}"
    rounded: "{rounded.none}"
    padding: 0
  error-explicado:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.texto}"
    typography: "{typography.cuerpo}"
    rounded: "{rounded.sm}"
    padding: 16px
    borderLeft: 3px solid {colors.error}
  respuesta-revelada:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.texto}"
    typography: "{typography.cuerpo}"
    rounded: "{rounded.none}"
    padding: 12px 16px
    borderLeft: 3px solid {colors.exito}
  logro-paso:
    backgroundColor: transparent
    textColor: "{colors.texto}"
    typography: "{typography.titulo-3}"
    rounded: "{rounded.none}"
    padding: 0
  desglose-calculo:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.texto}"
    typography: "{typography.formula}"
    rounded: "{rounded.none}"
    padding: 16px
    border: 1px solid {colors.borde}
  tarjeta:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.texto}"
    typography: "{typography.cuerpo}"
    rounded: "{rounded.sm}"
    padding: 24px
    border: 1px solid {colors.borde}
  panel-mapa:
    backgroundColor: "{colors.superficie-hundida}"
    textColor: "{colors.texto}"
    typography: "{typography.cuerpo-chico}"
    rounded: "{rounded.none}"
    padding: 0px
    border: 1px solid {colors.borde}
  croquis:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.texto}"
    typography: "{typography.clave}"
    rounded: "{rounded.none}"
    padding: 0px
  panel-pasos:
    backgroundColor: "{colors.fondo}"
    textColor: "{colors.texto}"
    typography: "{typography.cuerpo}"
    rounded: "{rounded.none}"
    padding: 24px
  insignia-edicion:
    backgroundColor: "{colors.superficie-hundida}"
    textColor: "{colors.texto-suave}"
    typography: "{typography.epigrafe}"
    rounded: "{rounded.xs}"
    padding: 2px 8px
    minHeight: 24px
  barra-avance:
    backgroundColor: "{colors.superficie-hundida}"
    textColor: "{colors.texto-suave}"
    typography: "{typography.pie}"
    rounded: "{rounded.none}"
    height: 6px
  encabezado-sitio:
    backgroundColor: "{colors.fondo}"
    textColor: "{colors.texto}"
    typography: "{typography.cuerpo-chico}"
    rounded: "{rounded.none}"
    height: 56px
  pie-sitio:
    backgroundColor: "{colors.superficie-hundida}"
    textColor: "{colors.texto-suave}"
    typography: "{typography.pie}"
    rounded: "{rounded.none}"
    padding: 32px 24px
---

## 1. Qué manda este documento

`CLAUDE.md` importa este archivo: es la única fuente de los colores, la tipografía, el espacio y los
componentes del sitio. Lo dueña **ulises-ux** y lo revisa en cada PR de interfaz. Si un valor visual
no está aquí, no existe; si aquí dice una cosa y el código otra, se corrige el código o se cambia
este documento en el mismo PR.

Nace del proceso que pide `docs/PLAN.md` §5: cinco referencias de `awesome-design-md` sintetizadas en
**un** sistema propio. Las cinco se leyeron completas y ninguna se copió: de cada una se tomó un
principio, no su marca, sus colores ni su tipografía.

| Referencia | Qué se tomó | Qué se dejó fuera |
| --- | --- | --- |
| **IBM** (Carbon) | Geometría cuadrada y plana; la jerarquía la cargan el filete de 1 px y el cambio de superficie, no la sombra; display en peso ligero, nunca negrita; un solo acento cromático | IBM Blue, IBM Plex Sans como voz de marca, la retícula de 16 columnas |
| **Databricks** | «Lo que es dato se ve como dato»: monoespaciado para cifras, códigos y epígrafes, de modo que una cifra nunca se confunde con prosa | El rojo de acción, las bandas navy, las sombras teñidas |
| **Tailwind CSS** | Las reglas de 1 px como estructura de la página —la hoja de dibujo— y el contraste de tamaño con poco contraste de peso | El tramado diagonal, los epígrafes de tres colores, la retícula de celdas cerradas |
| **GitBook** | La página de lectura: columna angosta, aire entre secciones, cuerpo en texto suave y una sola señal de color | Los botones pastilla, el naranja, el degradado, los mockups con cinta |
| **Linear** | La escalera de superficies y los estados explícitos de cada paso; el acento reservado al foco y a la acción principal | El lienzo casi negro como única piel, el tracking negativo agresivo, la ausencia de modo claro |

**Lo que este sistema añade por sí mismo** y no viene de ninguna referencia: las reglas de la cifra y
su procedencia (§5), los estados del paso de valuación con su cita (§9) y el nivel de accesibilidad
WCAG 2.2 AA verificado (§10). Son los requisitos del proyecto, no gusto visual.

> Los cinco archivos de referencia se consultaron localmente (licencia de getdesign.md) y **no se
> versionan en este repositorio**: aquí solo vive el sistema propio.

## 2. Tema visual y atmósfera

**Una hoja técnica, no un panel de marca.** El sitio enseña a valuar: su aspecto es el de un
documento de trabajo confiable —papel cálido, reglas finas, cifras alineadas— con la calidez puesta
en la retroalimentación, no en la decoración.

- **Papel, no lienzo.** El fondo claro es un blanco cálido (`fondo`); el blanco puro es superficie de
  tarjeta y de tabla, no del papel. En oscuro, el fondo es gris azulado profundo, nunca `#000000`.
- **Plano.** Sin sombras salvo en lo que flota (diálogo, menú, globo). La profundidad la dan el filete
  de 1 px y el cambio de superficie.
- **Cuadrado.** Radio 0 en tablas, bandas y el marco del mapa; 4 px en botones, campos y tarjetas.
  **Sin pastillas**: una pastilla lee como marketing.
- **Un solo acento.** El azul pizarra es acción, enlace y foco. Nada más lo usa; no es fondo de
  sección ni relleno de tarjeta.
- **Denso donde hay datos, holgado donde hay lectura.** Una tabla de 12,079 registros y una lección
  no quieren la misma densidad: §6 las separa.
- **La cifra es la protagonista.** Cualquier número que el alumno deba leer, comparar o copiar va en
  monoespaciado con cifras tabulares y con su fuente al lado.

## 3. Color y sus papeles

Dos temas, misma jerarquía. Los nombres son los mismos en claro y oscuro: el componente nunca elige
un hex, siempre un papel.

| Token | Claro | Oscuro | Para qué |
| --- | --- | --- | --- |
| `fondo` | `#f8f7f4` | `#14171a` | Papel de la página |
| `superficie` | `#ffffff` | `#1c2024` | Tarjeta, tabla, campo, paso |
| `superficie-hundida` | `#efede9` | `#23282d` | Renglón alterno, renglón de total, cita, pie, banda |
| `texto` | `#1f2328` | `#e8e6e1` | Títulos, cifras, texto de énfasis |
| `texto-suave` | `#4a5058` | `#b4b8bd` | Cuerpo de lectura y texto secundario |
| `texto-tenue` | `#5c6269` | `#9aa0a6` | Ayuda, pie, metadato, estado bloqueado |
| `borde` | `#d6d3cc` | `#3a3f45` | Divisor y filete decorativo (no interactivo) |
| `borde-control` | `#6f757c` | `#8b9298` | Borde de campo y de botón: necesita 3:1 |
| `acento` | `#0b5d7a` | `#7cc4dd` | Acción principal, enlace, anillo de foco |
| `acento-activo` | `#084a62` | `#a7d9ea` | Estado presionado y enlace visitado/activo |
| `acento-lavado` | `#e2eef3` | `#17303a` | Relleno del chip de fuente y del resaltado de cita |
| `exito` | `#0f6b3c` | `#6fd79b` | Paso válido, cierre de indivisos correcto |
| `error` | `#b3261e` | `#f3a39d` | Paso con error, dato rechazado por el motor |
| `criterio` | `#8a5a00` | `#e3c070` | Etiqueta **criterio** |
| `sobre-acento` | `#ffffff` | `#14171a` | Texto sobre relleno de acento |
| `mapa-area` | `#6a4a9c` | `#c3a9ee` | Simbología: contorno y relleno translúcido del área homogénea |
| `mapa-banda` | `#b5480a` | `#f5a66b` | Simbología: filetes y relleno translúcido de la banda de valor |

Los dos colores de simbología viven **solo dentro de un dibujo** y su leyenda: nunca en texto, botones
ni estados. El relleno usa la opacidad del token del mismo nombre (`opacity:` del encabezado): 0.14 en
el área y 0.28 en la banda.

### Contraste medido, no estimado

`scripts/check_contrast.py` lee los tokens de este archivo y calcula la razón de contraste de los
**33 pares** que el sistema promete, en los dos temas, cuatro de ellos sobre los rellenos translúcidos del
croquis ya compuestos. Al 10-dic-2026 los 66 pasan. Los más ajustados:

| Par | Claro | Oscuro | Umbral |
| --- | --- | --- | --- |
| `texto-tenue` sobre `fondo` | 5.75 | 6.81 | 4.5 (texto) |
| `criterio` sobre `fondo` | 5.53 | 10.32 | 4.5 (texto) |
| `error` sobre `fondo` | 6.10 | 9.03 | 4.5 (texto) |
| `acento` sobre `fondo` | 6.85 | 9.25 | 4.5 (texto) · 3.0 (foco) |
| `borde-control` sobre `fondo` | 4.34 | 5.71 | 3.0 (componente) |

Dos consecuencias que el código debe respetar:

1. **`borde` no sirve para un control.** Con 1.40:1 en claro es un divisor decorativo. El borde de un
   campo o de un botón es `borde-control`.
2. **El anillo de foco no puede ser del mismo color que el relleno que rodea.** Sobre superficies
   neutras el anillo es `acento`; sobre un relleno de `acento` el anillo es `sobre-acento`
   (blanco en claro: 7.34:1; fondo en oscuro: 9.25:1).

Cambiar un hex sin volver a correr el script es romper la puerta de accesibilidad del plan.

## 4. Tipografía

### Familias

- **Inter** (variable, SIL OFL) para todo el texto. Legible en cuerpo chico, buenas diacríticas de
  es-MX y **cifras tabulares** por `font-variant-numeric: tabular-nums`.
- **IBM Plex Mono** (SIL OFL) para cifras, factores, claves catastrales, códigos, fórmulas y
  epígrafes. Distingue `0`/`O` y `1`/`l`, que en una clave catastral no es un detalle.

Las dos se **sirven desde el propio dominio** en `woff2` subconjunto (latín + es-MX), con
`font-display: swap` y precarga de los dos archivos. No es preferencia: la CSP del sitio es
`font-src 'self'` y `style-src 'self'`, así que ni las fuentes ni los estilos salen de terceros y no
hay estilos en línea. Sustitutos si una fuente no carga: `system-ui, Segoe UI, Roboto, sans-serif` y
`ui-monospace, SFMono-Regular, Menlo, monospace`.

**Cómo se sirven.** Los archivos vienen de los paquetes npm `@fontsource-variable/inter` e
`@fontsource/ibm-plex-mono` (SIL OFL 1.1, versión fijada en `apps/web/package-lock.json`) y el build
los copia al dominio con nombre con hash: ningún archivo sale de terceros. Son cuatro `woff2` del
subconjunto latino, que contiene todas las letras del español de México, el ² de m² y el signo de
peso: Inter variable (un archivo para 400–600) e IBM Plex Mono 400, 500 y 600. Las reglas
`@font-face` están en `apps/web/src/styles/fonts.css` y conservan los nombres de familia de los
tokens. Se precargan Inter y Plex Mono 400, que son los que usa toda página; 500 y 600 llegan cuando
una página los pide.

Pesos: **400, 500 y 600**. Nada de 700 o más: la jerarquía la carga el tamaño.

### Escala

| Token | Tamaño | Peso | Interlínea | Para qué |
| --- | --- | --- | --- | --- |
| `display` | 2.5rem / 40px | 500 | 1.15 | Título de portada y de módulo |
| `titulo-1` | 2rem / 32px | 500 | 1.2 | Título de página |
| `titulo-2` | 1.5rem / 24px | 600 | 1.25 | Sección de lección, título de paso |
| `titulo-3` | 1.1875rem / 19px | 600 | 1.35 | Subsección, título de tarjeta |
| `entrada` | 1.1875rem / 19px | 400 | 1.6 | Entradilla de lección |
| `cuerpo` | 1.0625rem / 17px | 400 | 1.6 | Texto corrido |
| `cuerpo-chico` | 0.9375rem / 15px | 400 | 1.5 | Tabla, ayuda, descripción |
| `pie` | 0.8125rem / 13px | 400 | 1.45 | Metadato, pie de tabla, chip de fuente |
| `epigrafe` | 0.8125rem / 13px | 600 | 1.3 | Rótulo de sección y de estado, en mono mayúsculas, `+0.08em` |
| `etiqueta-campo` | 0.9375rem / 15px | 600 | 1.3 | Etiqueta de campo |
| `boton` | 1rem / 16px | 500 | 1.2 | Etiqueta de botón |
| `cifra-destacada` | 2rem / 32px | 500 | 1.1 | El valor catastral del resultado |
| `cifra` | 1.0625rem / 17px | 400 | 1.5 | Cifra en tabla, campo y desglose |
| `factor` | 0.9375rem / 15px | 400 | 1.5 | Factor a 5 decimales |
| `clave` | 0.9375rem / 15px | 500 | 1.5 | Clave catastral, código de banda, tipología |
| `formula` | 0.9375rem / 15px | 400 | 1.7 | Fórmula y desarrollo del cálculo |

Principios:

- **El tamaño hace la jerarquía; el peso casi no.** De `display` a `cuerpo` el peso solo va de 500 a
  400. Un título en negrita no es más importante: es más ruidoso.
- **Texto de lectura en `texto-suave`, títulos y cifras en `texto`.** El color es la segunda
  jerarquía.
- **El epígrafe es taxonomía, no decoración**: en mono mayúsculas con tracking abierto, marca qué es
  cada bloque («PASO 3 · SUELO», «CRITERIO», «FUENTE»).
- **Mono solo donde hay dato.** Una lección no se escribe en monoespaciado.
- La medida de lectura es de **64–72 caracteres**; `cuerpo` a 17px cumple sin forzar el zoom.

## 5. La cifra y su procedencia

Esta sección es la razón de ser del sistema. La regla 2 de `CLAUDE.md` dice que los valores los
calcula solo el motor; la consecuencia visual es que **la interfaz nunca presenta una cifra sin decir
de dónde viene**.

### Formatos (es-MX)

| Dato | Formato | Ejemplo |
| --- | --- | --- |
| Dinero | `$` + separador de miles + **2 decimales siempre** | `$821,160.00` |
| Factor | **5 decimales siempre**, sin recortar ceros | `0.86480` |
| Indiviso | 5 decimales + espacio duro + `%` | `3.47826 %` |
| Superficie o cantidad | 2 decimales + la **unidad publicada** de su tipología | `250.00 m²` · `12.00 ml` |
| Valor unitario | 2 decimales + `/` + unidad publicada | `$1,800.00 /m²` |
| Clave catastral | mono, agrupada **como se publica**, nunca reformateada | `001 04 340 005` |
| Código de banda o tipología | mono, tal como se publica | `340` · `HB3` |
| Nombre de calle | **tal como está impreso**: no se expanden abreviaturas ni se completan truncamientos | `CARRETE IXTLAHUACA-SAN BARTOLO OXTOTIT` |
| Sin dato | raya, nunca cero | `—` |

Reglas de presentación:

- **Cifras tabulares siempre**, también en los campos de entrada: una columna de cifras debe alinear
  por el punto decimal.
- Las columnas numéricas van **alineadas a la derecha**; las de texto, a la izquierda. El encabezado
  se alinea con su columna.
- Un valor **no se redondea en la vista**. El motor ya redondeó en el paso que manda (§5 de
  `docs/reglas-valuacion.md`); la interfaz muestra lo que recibe.
- Un nombre de calle roto por la fuente (los 8 renglones del pendiente núm. 19) se muestra como está,
  con un chip de nota, no corregido.

### Procedencia obligatoria

Toda cifra visible lleva **exactamente uno** de estos tres sellos:

| Sello | Componente | Qué dice | Ejemplo |
| --- | --- | --- | --- |
| **Fuente publicada** | `chip-fuente` | Edición, página y renglón del dato | `Decreto 386 · 2027 · pág. 596` |
| **Cita normativa** | `cita-normativa` | Artículo o apartado y fecha de publicación | `Manual IV.4.1.1 núm. 4 · 29-may-2024` |
| **Criterio** | `etiqueta-criterio` | Que la norma no lo resuelve y ante quién se confirma | `criterio: lo confirma un valuador certificado o el catastro de tu municipio` |

Una cifra que el motor entrega **sin** procedencia es un error de programación, no un caso de
interfaz: el componente de cifra falla en desarrollo y no renderiza. La vista nunca inventa la
fuente.

### Desglose del cálculo

`desglose-calculo` muestra, en este orden y siempre con la cifra a la derecha: insumo → fórmula en
`formula` → factor a 5 decimales → redondeo aplicado → resultado a 2 decimales. Cada renglón lleva su
sello. Es el componente que convierte un resultado en una lección.

## 6. Rejilla, espacio y maquetación

- **Base de 4 px.** Escala: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 (sección) · 96 (sección amplia).
- **Columna de contenido:** 1,200 px máximo, centrada, con 24 px de margen lateral (16 px abajo de
  768 px).
- **Columna de lectura** (lección, ficha, consulta normativa): 68 caracteres, unos 640 px. El texto
  **no se centra**: empieza en la línea de la columna.
- **Separación.** Entre secciones de lectura, 64 px; entre bloques de una tabla, 24 px. Las secciones
  se separan por aire y por filete, **no cambiando el color de la página**.
- **Dentro de un componente, apretado:** 16 px de relleno en un paso, 24 px en una tarjeta, 10–12 px
  en una celda.

### Las tres maquetaciones

| Maquetación | Pantallas del plan | Composición |
| --- | --- | --- |
| **Lectura** | 2 (lección), 6 (consulta normativa) | Una columna de 68 caracteres; citas desplegables al margen inferior del párrafo que las invoca |
| **Trabajo** | 3 (simulador), 4 (editor de condominio) | Dos paneles: `panel-mapa` elástico a la izquierda (mínimo 480 px) y `panel-pasos` de 420–480 px a la derecha, con el paso en curso siempre visible |
| **Hoja** | 5 (ficha del predio), 7 (evaluación) | Columna de 1,200 px con tablas de ancho completo; encabezado de tabla fijo al desplazar |

Abajo de 1,024 px la maquetación de trabajo **apila**: mapa arriba con altura de 50 vh y pasos
abajo; el paso en curso recibe el foco al apilarse. Abajo de 768 px el encabezado colapsa en un menú
y las tablas de más de tres columnas se vuelven listas de pares etiqueta–valor, **sin perder ninguna
cifra ni su sello**.

**Portada.** Columna de 1,200 px. La consulta del mapa va primero, en una sola tarjeta (nivel 1, §7) que
lleva la mirada en orden: título y entrada → lista de municipios → mapa → ficha del municipio → fuente.
Desde 768 px la entrada ocupa el ancho de la tarjeta (dos renglones en la PC); el mapa empieza justo debajo,
a la izquierda, y a su lado van la lista y, debajo de ella, la ficha (sesión 16: así el mapa gana el alto de
la lista). Desde 1,024 px el simulador queda a la derecha de la tarjeta, en 30 % del ancho, y se ve al
llegar; en tableta va debajo. En el teléfono la tarjeta es de una columna y llega a los bordes
de la pantalla (sin filetes laterales), para no quitarle ancho al mapa. El lado del mapa se calcula con la
altura de la pantalla (`svh`), no solo con el ancho. El `h1` usa `titulo-1` en todos los anchos; el aire
entre encabezado, tarjeta y simulador es de 24–32 px en la PC.

### Presupuesto de desplazamiento

Nadie debe desplazarse a mano para encontrar el control principal ni la respuesta a lo que acaba de hacer:

1. **Al entrar**, el control principal se ve completo; en la portada, también el mapa.
2. **Después de una acción**, su resultado entra solo a la vista junto con lo que lo explica: lista, mapa
   completo y ficha a la vez. La página se mueve lo mínimo, y nada si ya se ve. Si no caben, gana el
   resultado. El movimiento respeta `prefers-reduced-motion`.
3. **Primero se recorta**: texto corto, notas de una línea y datos en dos columnas, antes que mover la página.

**Página del caso** (`e2e/tests/caso-pagina.spec.ts`, caso SYN-2027-P020). Alto de la página al entrar y lo
que se ve completo, sin desplazarse:

| Pantalla | Antes | Tope | Completo al entrar |
| --- | ---: | ---: | --- |
| 1366 × 768 | 2,902 px | 2,250 px | título, avance, datos de la ficha, título y pregunta del paso 1 |
| 800 × 1100 | 4,451 px | 3,650 px | título, avance, datos de la ficha y el dibujo del croquis |
| 375 × 667 | 5,412 px | 5,000 px | título, avance y datos de la ficha |

En las tres, el dibujo queda completo a la vista después de abrir cada parte de la clave, elegir otra
manzana o cambiar una capa. En la PC, la ficha con el croquis y, debajo, las normas del paso ocupan la
columna izquierda, y los pasos la derecha; en tableta y teléfono el avance va primero, arriba de la ficha.
En el teléfono el alto lo pone sobre todo el formulario del paso 1, que no cambió.

**Paso 3** (`e2e/tests/suelo.spec.ts`, caso SYN-2027-P033). Se mide `#paso-suelo` en curso, no la
página, con las cifras por posición cerradas:

| Pantalla | Alto medido | Tope |
| --- | ---: | ---: |
| 375 × 667 | 2,684 px | 2,700 px |
| 1366 × 768 | 2,319 px | 2,350 px |

Los topes subieron en la sesión 14 (antes 2,450 y 2,150 px), porque los tres resultados dejaron de
escribirse y ahora se eligen entre las cifras que da el motor. Revisado por ulises en la sesión principal
(sesión 14); en las demás pantallas de la medición: 320 × 568 3,276 px, 390 × 844 2,671 px,
800 × 1100 1,867 px, 844 × 390 1,827 px, 1366 × 650 y 1440 × 900 2,319 px.

Al llegar con «Sigue con el paso 3» se ven el título, la instrucción y el primer campo (en 320 × 568 el
primer campo queda justo abajo del pliegue). Después de «Comprobar», el primer campo por corregir y su
explicación entran a la vista con el foco. Al resolver, el logro y sus tres cifras entran a la vista. Para
recortar: los factores que valen 1.00000 van juntos en un `<details>` cerrado cuyo resumen conserva la
cifra; las fórmulas no se pliegan; desde 560 px de ancho del paso, las posiciones van en dos columnas y
las cifras por posición en una tabla de cinco columnas; las opciones de cada resultado van en tantas
columnas como quepan (dos desde 320 px) y el efecto de la opción elegida va en un renglón a todo lo
ancho debajo de ellas, unido a la opción con `aria-describedby`.

En la lista de casos, el filtro completo y el primer caso se ven al entrar desde 360 px de ancho: en el
teléfono el filtro va en dos columnas y sin marco (`e2e/tests/filtro.spec.ts`). Al elegir una posición,
el encabezado de su pantalla y su primer caso entran solos a la vista; si no caben juntos, gana el caso
(`e2e/tests/lista-casos.spec.ts`, de 320 × 568 a 1366 × 650).

**Glosario** (`e2e/tests/glosario.spec.ts`, maqueta de Figma «Glosario · maquetación», sesiones 13 y 16). Al
entrar se ven completos el buscador, el índice A–Z y los 5 temas plegados a 375 × 667, 800 × 1100 y 1366 × 768;
el buscador también a 320 × 568. Abajo de 768 px no hay epígrafe y el aviso de borrador va debajo de los temas.
Solo un tema abierto a la vez; su título queda fijo arriba mientras se recorren sus términos.

La portada se prueba en `e2e/tests/mapa.spec.ts` a 320 × 568, 375 × 667, 390 × 844, 800 × 1100, 844 × 390,
1366 × 650 y 1440 × 900. Excepciones: en un teléfono horizontal el mapa completo entra al elegir, no al
llegar; en un teléfono vertical el mapa ocupa todo el ancho de la tarjeta (decisión del mantenedor, sesión 17)
y al llegar puede seguir bajo el pliegue: su alto solo se limita donde la lista, el mapa completo y la ficha
no cabrían juntos al elegir (a 320 × 568 mide unos 245 px de ancho, antes 166).

**Impresión y PDF** (`ficha-predio`): papel blanco, texto negro, sin fondos; cada cifra conserva su
sello en texto; los enlaces imprimen su destino; la ficha cabe en A4 vertical y lleva el aviso de uso
educativo en el pie de cada página.

| Nombre | Ancho | Cambio |
| --- | --- | --- |
| Amplio | ≥ 1,440 px | La columna se queda en 1,200 px |
| Escritorio | 1,200–1,439 px | Maquetación completa |
| Portátil | 1,024–1,199 px | El panel de pasos baja a 420 px |
| Tableta | 768–1,023 px | La maquetación de trabajo apila; tarjetas de 2 por fila |
| Móvil | < 768 px | Una columna; menú colapsado; tablas en pares |

## 7. Profundidad y forma

| Nivel | Tratamiento | Para qué |
| --- | --- | --- |
| 0 | Plano, sin borde | Texto corrido, pie, encabezado |
| 1 | Filete de 1 px `borde` sobre `superficie` | Tarjeta, paso, tabla, marco del mapa |
| 2 | `superficie-hundida` sobre `fondo` | Renglón alterno, renglón de total, cita, banda |
| 3 | Filete izquierdo de 3 px en color de estado | Paso en curso, válido, con error; cita normativa |
| 4 | Anillo de foco: 2 px `acento` + 2 px de separación | Cualquier elemento enfocado |
| 5 | `0 4px 12px rgba(31,35,40,0.16)` sobre `superficie` | **Solo** lo que flota: diálogo, menú, globo de ayuda |

Radios: `0` en tablas, bandas, celdas y el marco del mapa; `2px` en chips e insignias; `4px` en
botones, campos y tarjetas; `8px` en diálogos y menús. Nada más. Sin degradados, sin texturas, sin
imágenes decorativas de inmuebles: la cartografía y los predios del sitio son **sintéticos** y se
dibujan, no se fotografían.

## 8. Componentes

Cada uno existe en el `components:` del encabezado; aquí va lo que el token no puede decir.

### Acción

- **`boton-primario`** — uno por vista, el paso siguiente. Relleno `acento`, etiqueta
  `sobre-acento`. Presionado: `acento-activo`. Deshabilitado: `superficie-hundida` con texto
  `texto-tenue` y `aria-disabled`, **con la razón escrita al lado** (nunca un botón apagado y mudo).
- **`boton-secundario`** — la alternativa («Revisar mis datos», «Volver al paso anterior»): borde
  `borde-control`, texto `acento`.
- **`boton-fantasma`** — acciones terciarias en línea («Ver la cita», «Mostrar el desglose»).

### Entrada

- **`campo-texto`** y **`campo-cifra`** — etiqueta visible siempre arriba (nunca *placeholder* como
  etiqueta), ayuda abajo en `cuerpo-chico`/`texto-tenue`, unidad como sufijo fijo dentro del campo.
  `campo-cifra` alinea a la derecha, usa `inputmode="decimal"` y no acepta cambios con la rueda del
  ratón.
- **`campo-error`** — borde `error`, icono y texto de error **antes** del campo en el orden del
  lector de pantalla, `aria-describedby` al mensaje y `aria-invalid`. El error dice la regla y su
  cita (§9), no «valor inválido».

### Datos

- **`tabla-datos`** — `<table>` real con `<caption>`, `<th scope>` y encabezado fijo al desplazar.
  Renglones alternos en `superficie-hundida`, filete de 1 px `borde`, altura de renglón de 44 px.
  Columnas numéricas en `celda-cifra`. Ordenable: el estado va en `aria-sort` y en un icono, nunca
  solo en el color.
- **`renglon-total`** — el cierre de una columna de cifras, sobre `superficie-hundida`, con el
  concepto en 600 y la cifra en `cifra`. En la tabla de indivisos, el total lleva el estado de cierre
  en 100 % (`exito` si cierra dentro de la tolerancia, `error` si no, con la tolerancia escrita).
- **`desglose-calculo`** — el paso a paso del §5.
- **`cifra-destacada`** — el valor catastral del resultado, con su sello debajo.

### Lección y norma

- **`cita-normativa`** — `<details>`/`<summary>`: cerrada muestra la clave corta («CFEM art. 199»);
  abierta, el texto citado, la fuente y la fecha. Se abre con clic o Enter, **nunca al pasar el
  ratón**, y se cierra con Escape (WCAG 1.4.13).
- **`etiqueta-criterio`** — marca lo que la norma no resuelve y dice **a quién acudir** para
  confirmarlo (valuador certificado, autoridad catastral municipal, IGECEM), tomado de la columna
  «Ante quién» del pendiente de §10 de `docs/reglas-valuacion.md`. La pantalla **nunca** muestra ni
  enlaza archivos internos del repositorio: el texto sale de `apps/web/src/content/criterio.ts`.
- **`campo-busqueda`** — glosario: etiqueta visible con la lupa (el icono va junto a su palabra y se dibuja
  dentro del campo), ejemplo en el campo, hasta 40 caracteres. Combobox ARIA 1.2: con 1–2 letras compara el
  término; desde 3, también la explicación. 5 sugerencias abajo de 768 px y 8 desde ahí; el conteo va arriba de
  la lista, fuera de ella. **`sugerencia`**: 56 px, el término con las letras que coinciden marcadas y su tema
  debajo; la activa lleva un filete interior de 4 px `acento` y relleno `superficie-hundida`.
- **`indice-az`** — solo las letras con término, cada una de al menos 24 × 44 px. Con JS, una letra abre debajo
  la lista de sus términos con su conteo; sin JS es un enlace al primer término.
- **`tema-plegable`** — toda la fila es un botón dentro del encabezado (`aria-expanded`): icono, «Título · N»
  (abajo de 768 px, «términos» solo para el lector), resumen de una línea y la marca a la derecha. Uno abierto a
  la vez; su encabezado es `sticky`. El término destino de un enlace lleva relleno `acento-lavado` y filete
  izquierdo de 3 px `acento`.
- **`chip-fuente`** — edición, página y renglón del dato publicado. Es un enlace al PDF oficial abierto en
  esa página, en otra pestaña, con el texto oculto «(PDF oficial, abre en otra pestaña)»; igual en el
  simulador y en la ficha del municipio de la portada. Su objetivo táctil mide 44 px: una caja invisible
  (`::after`) lo extiende 13 px arriba y abajo, sin hacer más alto el chip ni la página.
- **`aviso-uso-educativo`** — una sola oración en el pie de cada página, con «Privacidad» al final
  (un renglón en la PC): predios ficticios, no son avalúos ni valores catastrales oficiales. No hay otro
  aviso largo; lo que piden los términos de INEGI va en el crédito del mapa (sesión 16).
- **`nota-practica`** — aparece **solo** cuando la edición en uso está en `validated` y no en
  `in_force`: un renglón de texto sin recuadro que dice que los resultados son de práctica y desde cuándo
  rigen las tablas, con el enlace oficial en «tablas 2027». Lo dispara el aviso que ya devuelve el motor
  (`edicion.ts`), no una bandera de la interfaz.
- **`insignia-edicion`** — `draft` · `validated` · `in force`, con su fecha de vigencia.

### Iconos

Ayudan a reconocer un tema antes de leerlo. Reglas:

- **Siempre junto a su palabra** y ocultos al lector de pantalla (`aria-hidden`). Única excepción a la vista:
  `boton-tema` en el teléfono.
- **Un icono, un tema**, igual en todas las páginas: los cinco pasos (alfiler, regla, capas de suelo,
  edificio, calculadora), mapa, predio, tabla, norma, glosario, fecha, aviso y correo.
- **La posición del predio** es la manzana vista desde arriba con el predio relleno, como en el `croquis`.
- Un solo color, el del texto que acompañan. No adornan: si un texto no gana nada, no lleva icono.

### Flujo

- **`paso`** y sus estados (§9), **`rail-pasos`** (la lista de pasos con su estado; hoy solo en la portada)
  y **`barra-avance`** (6 px, acompañada siempre del mismo dato en texto).
- **`avance-pasos`** — el **único** lugar de la página del caso que dice en qué paso va el alumno: una
  `barra-avance` por paso, en una fila de cinco, con su número y su nombre, y arriba el dato en texto
  («Paso 1 de 5 · Ubicar, en curso»). El estado lo dicen el signo (✓ listo, ! revisar, candado
  bloqueado), la palabra para el lector de pantalla y `aria-current="step"`, nunca solo el color. En
  menos de 460 px de ancho se ven el número y el signo; el nombre queda para el lector. El paso abierto
  conserva su epígrafe («PASO 1 · EN CURSO»); ningún otro bloque repite la lista de los cinco pasos.
- **`guia-paso`** — las ideas y las fórmulas de un paso, en `<details>` nativos cerrados al cargar, con
  `summary` de 44 px. Va siempre debajo del título del paso, antes de la pregunta. Las fórmulas siguen el
  orden del cálculo, por etapas y numeradas (`3.1`, `3.2`…); cada una lleva su expresión en `formula`, su
  explicación, su `cita-normativa` y el significado de sus siglas. No muestra cifras del caso ni su
  respuesta, ni repite el mapa de los cinco pasos.
- **`ruta-calculo`** («El cálculo en 5 pasos») — al final del panel de pasos, el **único** lugar para
  leer adelante: una lista ordenada **del paso 1 al 5**, cada uno con lo que aporta al cálculo («Valor del
  terreno = superficie × valor por m² × factores. Usa los pasos 1 y 2.»). Un paso ya abierto enlaza a su
  guía en vez de repetirla; los demás se abren ahí con sus ideas y sus fórmulas, y los que aún no tienen
  práctica lo dicen («aún sin práctica»).
- **`normas-paso`** — «Normas que usa el paso n»: el título queda en el índice de la página y la lista
  de normas se abre en un `<details>` nativo, cerrado al llegar («Ver las 4 normas y para qué sirve cada
  una»), con `summary` de 44 px. Cada norma enlaza a su PDF oficial.
- **`lista-casos`** — cada caso se titula con lo que enseña: su nota educativa cortada en los primeros
  dos puntos; lo anterior es el título (`titulo-3`, el enlace) y lo que sigue, el detalle en `cuerpo`.
  La clave va dentro del enlace, después del título, en mono a tamaño `pie` y `texto-tenue`: el nombre
  accesible es «título clave». Abajo, en `pie`, el icono de posición, el municipio, la posición, la
  dificultad y, si el caso se detiene sin VUS, «Termina en el paso 1». No se escribe un título a mano por
  caso ni se calcula nada. Cada opción del filtro tiene su pantalla en el HTML y la hoja de estilo
  muestra la del radio marcado (`:has`), sin script: un `h2` con el conteo («Esquinero · 3 casos») y,
  para una posición, su descripción (la misma del `croquis`) con la cita del Manual IV.4.1.1 núm. 6; al
  pie de una lista filtrada, «Ver los 33 casos» y, si es uno solo, «Es el único caso con esta
  posición». Los textos viven en `content/simulador/lista.ts`. Los vecinos anterior y siguiente de la
  página del caso repiten título y clave.

### Mapa

- **`panel-mapa`** — marco de 1 px, radio 0, sin sombra. Los controles del mapa son botones de 44 px
  con etiqueta accesible. **Todo lo que se hace arrastrando se puede hacer sin arrastrar**: el
  polígono se traza con clic o con Enter vértice por vértice, y las medidas se pueden escribir en
  `campo-cifra` (WCAG 2.5.7). La superficie la calcula el motor, nunca el mapa.
- **Mapa del estado** (portada) — dentro de la tarjeta de la consulta. Contornos neutros; el municipio
  elegido, relleno y contorno `acento`, dibujado encima de sus vecinos para que se ubique aunque sea
  pequeño. Alrededor, los ocho **estados colindantes** recortados al marco (el estado más 6 km), en
  `superficie-hundida` con filete `borde`: contexto, sin clics y ocultos al lector de pantalla (la
  descripción del mapa los nombra). Sus nombres van en `epigrafe` y `texto-tenue`, a 12 px en cualquier
  pantalla, con halo de su relleno; desde 1,200 px el nombre completo, abajo la abreviatura de INEGI
  (Qro., Hgo., Tlax., Pue., Mor., Gro., Mich.); la capital es «CDMX» siempre, porque no cabe más. Junto a
  un borde, el nombre crece hacia dentro. «Estado de México» va dentro del estado, en el punto con más
  espacio, en mayúsculas `texto-suave` a 14 px (12 px abajo de 375 px): en un renglón desde 1,200 px y en
  dos abajo; se oculta si taparía al municipio elegido y el `figcaption` lo lleva para el lector; el nombre de un
  estado colindante también se oculta si taparía al municipio elegido (Texcoco bajo «Tlax.») y vuelve al
  elegir otro. Debajo,
  la fuente: «Fuente: INEGI, Marco Geoestadístico 2024; contornos simplificados, no oficiales», en un
  renglón desde 768 px y en dos como máximo en el teléfono. La ficha, dentro de la tarjeta, no es otra tarjeta: lleva solo el filete izquierdo de 3 px
  `acento` (nivel 3).
- **Estima tu terreno** (`/estima-tu-terreno/`, piloto; maquetas en Figma, página «Estima tu terreno ·
  maquetación (sesión 18)»). La columna se ensancha a 880 px para el mapa. Componentes:
  - **`lienzo-mapa`** — MapLibre sobre OpenStreetMap (Protomaps, estilo claro, etiquetas en español,
    sin iconos), marco `borde` de 1 px y radio `md`; alto `clamp(320px, 60svh, 560px)`. La cámara no sale
    del municipio elegido (zoom 11 a 19, sin girar ni inclinar). Una **cruz** fija al centro, en `texto`,
    marca dónde cae el vértice que se agrega con teclado. El dibujo va en `acento`: relleno al 18 %,
    contorno de 3 px y vértices de 5 px con centro `superficie`. Atribución compacta abajo a la derecha.
  - **`selector-forma`** — dos radios nativos como botones segmentados de 44 px: «Rectángulo · 2 esquinas,
    4 vértices» y «Polígono · hasta 50 vértices». La opción elegida, fondo `acento-lavado` y borde `acento`.
  - **`barra-dibujo`** — `boton-secundario`: «Agregar vértice en la cruz», «Deshacer vértice», «Cerrar
    polígono» (solo en polígono) y «Borrar dibujo»; se parte en renglones en pantallas angostas y, en el
    teléfono, va de dos en dos. Dibujar no exige arrastrar (WCAG 2.5.7).
  - **`contador-vertices`** — «n de 50 vértices» en `cifra`, en una región `status`.
  - **`aviso-cerrar-poligono`** — filete izquierdo de 4 px: `criterio` desde 40 vértices (recuerda que es
    una estimación aproximada y pide cerrar) y `error` en 50 (el máximo; ya no se agregan vértices).
  - **`dialogo-instrucciones`** — `<dialog>` modal con los cinco pasos; se abre solo la primera vez que
    aparece el mapa y otra vez con «Cómo dibujar». En el teléfono es una hoja desde abajo, alto máximo 90 %
    de la pantalla, con desplazamiento propio.
  - **`aviso-estimacion`** — filete `criterio`; va arriba de la página y dentro de cada resultado.
  - **`ubicar-manzana`** — radios nativos «Sí, las elijo» / «No las conozco». Con el primero, dos
    `select` de medio ancho (`campo-medio`): zona y manzana del decreto; debajo, **`area-asignada`**
    (fondo `acento-lavado`, radio `sm`, región `status`) con el área y su VUS.
  - **`manzana-propuesta`** — con «No las conozco» y un dibujo que cae en una manzana: fondo `superficie`,
    filete izquierdo de 4 px `acento`, título nivel 3 «Ubicamos tu dibujo en el mapa catastral», la clave
    propuesta en peso de etiqueta, la fuente en `campo-ayuda` y una casilla obligatoria para aceptarla. Si
    un vértice cae en otra manzana, **`aviso-varias`** con filete `criterio`.
  - **`aviso-sin-manzana`** — si el dibujo no cae en ninguna manzana: filete `criterio`, el aviso y una
    casilla obligatoria antes de la lista de áreas.
  - **`calle-acceso`** — `fieldset` con radios: las calles con banda de la manzana, tal como las imprime
    el decreto, y «A otra calle»; la que corre junto al dibujo lleva «(junto a tu dibujo)» en
    `texto-suave` y viene marcada. **`banda-ambigua`** (filete `criterio`) aparece solo si esa calle tiene
    dos valores publicados: un radio por banda, con el renglón «criterio».
  - **`resultado-estimacion`** — tarjeta nivel 1: ubicación (zona y manzana), de dónde sale el valor
    («Área homogénea 001 (H2)» o «Banda 315 · PASEO SAN ISIDRO»), superficie dibujada, valor unitario y la
    estimación en `cifra-destacada`; debajo, la cita al Decreto 386 con su página, el aviso y el renglón
    «criterio».
  - **`gancho-comercial`** — dentro del resultado, después de las advertencias: título nivel 4 con la
    etiqueta «Próximamente» (`pestana-nota`) y un enlace a `/valor-comercial/`. No pide datos.
  - **`selector-capa`** — encima del mapa, opciones de `selector-forma` más compactas (mínimo 9.5 rem,
    44 px de alto, comparten renglón): «Terreno» y «Construcción 1…10», cada una con «· cerrada» o «· sin
    cerrar». El terreno se dibuja en `acento` con relleno 0.18; una construcción en `texto` con relleno
    0.30, para distinguirlas sin depender del tono. Las capas no activas se ven debajo, fijas.
  - **Editar forma** — en un dibujo cerrado, el botón «Editar forma» cambia la barra del mapa por la de
    edición: un `status` que dice qué hacer, la lista «Vértice que mueves», «Mover el vértice a la
    cruz», «Deshacer movimiento» y «Terminar edición» (primario). Un toque en un vértice lo elige (área de
    44 px) y el siguiente toque lo mueve; también se arrastra (WCAG 2.5.7: siempre hay alternativa de un
    solo toque y de teclado). El vértice elegido es más grande (radio 9) y relleno, no solo de otro color.
  - **`ficha-construccion`** — un `fieldset` por construcción (hasta 10), con su estado de planta baja,
    el botón para dibujarla y seis listas (uso, clase, categoría, niveles, antigüedad, conservación): no
    se escribe nada. Bajo la categoría, **`tipologia-breve`**: su icono (24 px, `acento`), el nombre, la
    primera oración de su «Estructura» del Reglamento y el enlace «Ver su ficha en el glosario». Desde la
    séptima construcción, y al llegar a diez, un `aviso-estimacion` recuerda que el resultado es
    aproximado, un ejercicio y no una valuación oficial.
  - **`cedula-estimacion`** — después del resultado: ubicación (sin clave catastral), terreno, tabla de
    construcciones con todos sus factores en una región desplazable (`tabIndex=0`), resumen, fuentes y
    «Imprimir cédula». Al imprimir solo se ve la cédula. Dice que no es un formato oficial y no pide
    datos personales.
- **Glosario · Sección especial** — después de «Temas», un `h2` «Sección especial» con un solo tema
  plegable, «Tipologías de construcción · 119», agrupado por uso (`h4`). Cada tipología lleva su icono
  (`tipo-*`: uno por uso y uno por clase especial: alberca, barda, cancha, elevador, antena, pavimento,
  cobertizo), su descripción breve y la cita textual de su ficha (RCAT art. 48, con página). No entra al
  índice A–Z; el buscador la sugiere después de los términos, con su icono a la izquierda.
- **`pestanas-herramientas`** — `nav` «Herramientas» con tres enlaces (Simulador de predio, Estima tu
  terreno · Piloto, Valor comercial · Próximamente), cada uno de 44 px de alto, fondo `superficie`,
  borde `borde-control` y radio `md`; el actual lleva `aria-current="page"`, texto `texto`, borde
  `acento` y un filete inferior interior de 3 px `acento`. La nota «Próximamente» (`pestana-nota`) va en
  epígrafe sobre `superficie-hundida`. Va arriba del contenido de cada herramienta.
- **`croquis`** — el esquema de la manzana de cada caso del simulador. No es un mapa, y lo dice arriba
  del dibujo: la tabla publica códigos y calles, no su ubicación. Cada capa se distingue **sin color**:
  el área, relleno `mapa-area` y contorno de raya larga que sale por los bordes del dibujo (cerrado
  solo si la tabla publica un área de una sola manzana); la banda,
  franja `mapa-banda` a lo largo de la calle, de esquina a esquina, con filetes sólidos gruesos; las otras
  manzanas, filete delgado; el predio, neutro y encima de todo. Una franja por calle, aunque la tabla
  publique dos bandas en ella. Antes de resolver el paso 1 no muestra área, bandas ni códigos de otras manzanas.
  El texto del dibujo mide al menos 13 px a 320 px de ancho.
- **El croquis y lo que actúa sobre él van juntos.** «Lee la clave por partes», «Cambia de manzana» y las
  capas van a la derecha del dibujo cuando el croquis mide 560 px o más (el dibujo, de 300 a 340 px, se queda
  a la vista con `position: sticky` mientras pasan los controles, la leyenda y los datos), y debajo cuando
  mide menos: ahí el dibujo se queda arriba de la pantalla si esta mide 640 px de alto o más. Si no cabe,
  cada parte abierta, manzana elegida o capa cambiada trae el dibujo completo a la vista (`ver-dibujo.ts`),
  y un control que recibe el foco bajo el dibujo baja a la vista (WCAG 2.4.11).
- **Capas del croquis** — después del paso 1, casillas nativas de 44 px («Área homogénea», «Bandas de
  valor», «Otras manzanas», solo las que el caso dibuja), todas encendidas. La hoja de estilos esconde la
  capa y su renglón de la leyenda con `:has()`, sin script; la manzana elegida en «Cambia de manzana» se
  queda aunque se apaguen las otras. La descripción del dibujo termina con las capas a la vista («Capas a
  la vista: área homogénea y bandas de valor.»). Antes del paso 1 no existen, y reiniciarlo las esconde y
  las vuelve a encender.

## 9. Estados del paso y cómo se explica un error

El flujo de valuación es una máquina de estados (ADR-06). Cada estado tiene una sola presentación:

| Estado | Filete | Epígrafe | Icono | Texto |
| --- | --- | --- | --- | --- |
| `pendiente` | `borde` 1 px | `PASO n` | — | Qué se pide |
| `en-curso` | `acento` 3 px | `PASO n · EN CURSO` | — | Qué se pide, con sus campos |
| `valido` | `exito` 3 px | `PASO n · LISTO` | palomita | El resultado con su sello |
| `error` | `error` 3 px | `PASO n · REVISAR` | signo de admiración | `error-explicado` |
| `bloqueado` | `borde` 1 px, texto `texto-tenue` | `PASO n · BLOQUEADO` | candado | Qué falta y en qué paso se resuelve |

Ningún estado se distingue **solo** por el color: siempre hay epígrafe y, en válido y error, también
icono (WCAG 1.4.1).

### `error-explicado`

El motor devuelve una unión discriminada con el **código** del error y su aviso; la interfaz no
redacta diagnósticos propios. El componente arma cuatro renglones, en este orden:

1. **Qué pasó**, en una frase (la del motor).
2. **La regla**, con su `cita-normativa`.
3. **Qué hacer** —el paso o el dato que lo resuelve.
4. Si corresponde, los **candidatos**: en «banda ambigua», los dos códigos con su valor, para que
   quien consulta elija; el motor no elige.

El mensaje se anuncia en una región `aria-live="polite"`, el foco va al campo que lo causó, y el
texto del error nunca sustituye al dato que el alumno ya escribió (WCAG 3.3.1, 3.3.3).

### Intentos: marcas y reinicio

- Los intentos no tienen límite. Al comprobar, cada opción elegida queda marcada **«✓ Correcta»** o
  **«✗ Incorrecta»**, con signo, palabra y borde, dentro de su etiqueta. La marca se queda aunque el
  alumno elija otra opción; nunca se marca una opción que no ha comprobado.
- **«Reiniciar paso n»** (`boton-secundario`, junto a «Comprobar» o bajo el resultado) borra las
  respuestas y marcas de **ese** paso y lleva el foco a su primera opción. Aparece cuando hay algo que
  borrar. Reiniciar el paso 1 cierra el 2, sin borrar sus respuestas, y el croquis vuelve a ocultar el
  área, las bandas, los códigos y sus capas (que vuelven encendidas). También borra la respuesta revelada y la celebración de ese paso.

### Ver la respuesta correcta: `respuesta-revelada`

Primero intenta el alumno; después puede pedir ayuda, y la ayuda no salta el paso.

- **Cuándo aparece.** Después del primer «Comprobar» con error: en el paso 1, una vez por paso; en el
  paso 2, en cada medida que se marcó «✗ Incorrecta» y que aún no tiene «✓ Correcta». Es un
  `boton-secundario` que dice **«Ver la respuesta correcta»**, bajo las opciones; en el paso 2 el lector
  de pantalla oye además de qué medida («… del fondo»). Antes de un error no existe.
- **Qué marca.** La opción correcta lleva **«✓ Respuesta correcta»** y borde **punteado** `exito`, para
  que nunca se confunda con la marca propia del alumno, «✓ Correcta», de borde continuo. No se
  selecciona sola: el alumno la elige y comprueba. El foco va a esa opción.
- **Qué explica.** Una caja con filete izquierdo `exito` de 3 px sobre `superficie`, en la región
  `aria-live` del paso: epígrafe «✓ RESPUESTA», una frase con el porqué, «Regla:» con su
  `cita-normativa` y «Elige la opción marcada y comprueba para seguir.». Se queda hasta reiniciar.
- **De dónde sale.** Cuál es la correcta lo dice el motor: en el paso 1, la opción que `evaluarUbicacion`
  acepta frente a `caso.locate.expected`; en el paso 2, `caso.measure.expected`. La vista no decide nada.
- **Lo que se guarda.** La máquina recuerda si se reveló (`ubicarRevelada`, `medidasReveladas`) aunque el
  paso ya esté listo, para el futuro panel del instructor (PLAN §5, pantalla 8). Solo reiniciar lo borra.

**Por qué no se revela sola** (criterio de diseño instruccional, a confirmar por `ines-instruccional`):
revelar en automático tras el primer error quita el segundo intento, que es donde el alumno usa la
explicación del error; pedirla es una decisión del alumno y deja un registro honesto de la ayuda.

### Paso resuelto: `logro-paso`

El resultado de un paso válido sigue el modelo de gancho, con la sobriedad de una formación profesional:
el «Comprobar» es el disparador y la acción; un elogio breve y variable es la recompensa; la línea de
avance dice lo que el alumno ya domina; el enlace a lo que sigue es la inversión.

- **Insignia.** Palomita en un círculo, trazo `exito`, 32 px, oculta al lector. Se dibuja una vez
  (aparece en 300 ms y traza el círculo y la palomita en 650 ms en total, menos de 1 s) y queda quieta.
  Con `prefers-reduced-motion: reduce` no se anima. Sin sonido, sin confeti, nada encima del texto.
- **Elogio** en `titulo-3`: una de pocas frases de `content/simulador/logro.ts`, elegida por el caso y
  el paso (la misma cada vez que se repite el caso). Cambia según cómo se resolvió (`logroDelPaso`):
  **a la primera**, **con intentos** o **con la respuesta revelada**; en este último no dice «a la
  primera» y añade «En el siguiente caso, inténtalo sin ver la respuesta.». Sin signos de admiración.
- **Avance** en `texto-suave`: «Paso n de 5 listo» y lo que ya sabe hacer.
- Debajo, la respuesta con su sello, como antes.
- **Lo que sigue.** En el paso 1, un enlace al paso 2. Cuando ya no hay paso que practicar (paso 2, o
  un caso que termina en el paso 1), «Siguiente caso:» con el título y la clave del caso siguiente, tomada
  del enlace «Caso siguiente» de la página (respeta el filtro de la URL); es el único `boton-primario`
  que queda en la vista. En el último caso, «Elige otro caso de la lista».
- Todo el bloque es `role="status"` y recibe el foco al aparecer: se lee una vez, en orden.

## 10. Accesibilidad: WCAG 2.2 AA, verificada

Es regla 8 de `CLAUDE.md` y puerta de mezcla. Lo que este sistema se obliga a cumplir, con el
criterio que lo exige:

- **Contraste** 4.5:1 en texto, 3:1 en texto grande (≥ 24 px o ≥ 19 px en 600) y 3:1 en bordes de
  control e iconos informativos (1.4.3, 1.4.11). Medido en §3.
- **Foco visible** siempre: anillo de 2 px con 2 px de separación, con 3:1 contra lo que tiene al
  lado (2.4.7, 2.4.11 *foco no tapado*: el encabezado fijo compensa con
  `scroll-margin-top: 72px`).
- **Objetivo táctil** de 44 × 44 px en el sitio, nunca menor a 24 × 24 px (2.5.8). El sitio se usa en
  tableta de campo.
- **Sin arrastrar** como único camino (2.5.7): el polígono y los indivisos se pueden capturar con
  teclado o escribiendo.
- **No pedir dos veces el mismo dato** (3.3.7): lo que el alumno ya dio en un paso se arrastra al
  siguiente y se muestra, no se vuelve a pedir.
- **Ayuda en el mismo lugar** en todas las vistas (3.2.6): la cita y el «qué hacer» siempre al pie
  del paso.
- **Teclado completo** y orden de tabulación igual al orden visual; nada atrapa el foco.
- **Texto redimensionable** al 200 % sin pérdida y reflujo a 320 px de ancho (1.4.4, 1.4.10); el
  espaciado de texto del 1.4.12 no rompe ninguna tarjeta.
- **Movimiento**: todo lo animado respeta `prefers-reduced-motion`; nada se mueve solo más de 5 s.
- **Semántica**: `lang="es-MX"`, un solo `h1` por vista, jerarquía de encabezados sin saltos, tablas
  con `caption` y `th scope`, formularios con `label` real, estados en `aria-*` y no solo en clases.
- **Lector de pantalla**: una cifra se anuncia con su unidad y su sello («ochocientos veintiún mil
  ciento sesenta pesos, fuente Decreto 386 página 596»); los números no se leen dígito a dígito.

### Cómo se verifica

| Puerta | Herramienta | Criterio |
| --- | --- | --- |
| Contraste de los tokens | `python3 scripts/check_contrast.py` | Los 33 pares de los dos temas, sin fallas |
| Accesibilidad automática | Playwright + axe en `e2e/` | 0 violaciones serias o críticas |
| Rendimiento y buenas prácticas | Lighthouse | ≥ 90, accesibilidad 100 |
| Teclado y lector | Revisión manual registrada en el PR | Recorrido completo del simulador sin ratón |

La automática no sustituye la manual: axe no ve si una cifra perdió su sello.

## 11. Claro y oscuro

Los dos temas son **de primera clase**, no una cortesía. `color-scheme: light dark`, los tokens se
definen en `:root` y se sustituyen en `@media (prefers-color-scheme: dark)`. Al llegar, el tema sigue al sistema
operativo.

**`boton-tema`.** Arriba a la derecha en todas las páginas, 44 px, borde `borde-control`. Dice lo que hará
(«Modo oscuro» con luna, «Modo claro» con sol); en el teléfono se ve solo el icono y el texto queda para el
lector de pantalla. La elección se guarda en el navegador (`localStorage`, sin datos personales) y se borra
al volver al tema del sistema. `public/tema.js` la aplica antes de pintar la página, sin destello; sin
JavaScript el botón no aparece.

Reglas del tema oscuro:

- El fondo es `#14171a`, no negro puro: el negro absoluto con texto claro cansa en una tableta de
  campo.
- Las superficies **suben** de tono (`fondo` → `superficie` → `superficie-hundida`); la jerarquía no
  se invierte.
- El acento se **aclara** (`#7cc4dd`) para mantener 9.25:1; no se usa el azul del tema claro.
- Los colores de estado se aclaran y conservan 4.5:1 sobre las dos superficies.
- Lo que se imprime siempre usa el tema claro.

## 12. Sí y no

### Sí

- Mostrar toda cifra en monoespaciado con cifras tabulares, con su sello de fuente, cita o criterio.
- Dejar que las reglas de 1 px y el cambio de superficie hagan la jerarquía.
- Un solo `boton-primario` por vista: el paso siguiente.
- Explicar el error con la regla y la cita que lo sustentan.
- Marcar como **criterio** todo lo que la norma no resuelve, con su número de pendiente.
- Mostrar la `nota-practica` cuando la edición no esté `in_force`, en cuanto el motor lo avise.
- Publicar el dato tal como se publicó: abreviaturas, truncamientos y rarezas incluidas.
- Mantener 44 px de objetivo táctil y el foco siempre visible.
- Escribir las cantidades con la **unidad de medida publicada** de su tipología.

### No

- **Que la interfaz calcule.** Ninguna suma, ningún porcentaje, ningún redondeo en la vista: todo
  viene del motor (regla 2 de `CLAUDE.md`, ADR-03).
- Mostrar una cifra sin procedencia, o inventarle una.
- Corregir, completar o expandir un dato publicado —tampoco un nombre de calle roto.
- Distinguir un estado solo por el color, o apagar un botón sin decir por qué.
- Usar el acento como fondo de sección o relleno de tarjeta.
- Botones pastilla, degradados, sombras fuera del nivel 5, tipografía de 700 o más.
- Cambiar el color de la página entre secciones.
- Fotografías de inmuebles, claves o cartografía reales: todo es sintético.
- Nombres, correos ni datos personales en pantallas, capturas o ejemplos (reglas 1 y 7).
- Pedir al alumno un dato que ya dio, o perder su trabajo al recargar.

## 13. Criterios abiertos (los decide el mantenedor con `ulises-ux`)

| # | Decisión | Opción por omisión hoy |
| --- | --- | --- |
| D-01 | Botón manual de tema con memoria local, además del del sistema | **Resuelto el 10-dic-2026** por el mantenedor: hay botón en todas las páginas (§11) |
| D-02 | Una serif para el cuerpo de las lecciones, como tercera familia | No: Inter carga lectura y datos |
| D-03 | Un segundo color para la simbología del mapa (áreas, bandas, el predio) | **Resuelto el 10-dic-2026** por el mantenedor: dos colores de simbología, `mapa-area` (violeta) y `mapa-banda` (naranja), solo dentro del dibujo y su leyenda; el predio sigue en neutros (§3, `croquis` en §8) |
| D-04 | Cartografía base del mapa (OSM raster o vector propio) | Pendiente de ADR en el módulo 2 |
| D-05 | Juego de iconos (propio mínimo o biblioteca con licencia libre) | **Resuelto el 10-dic-2026**: propio, de 24 px y trazo de 1.5 px, en `apps/web/src/lib/iconos.ts` (§8) |
| D-06 | Si `check_contrast` entra a los checks obligatorios de `main` | **Resuelto el 10-dic-2026**: corre como paso de `Site build`, que ya es obligatorio |
| D-07 | Tamaño de cuerpo en tableta de campo (17 px o 18 px) | 17 px, revisable con las pruebas de usuario de la fase 3 |

## 14. Vacíos conocidos

- **Los tokens ya están implementados; los componentes no.** `scripts/build_tokens.py` genera
  `packages/ui/src/tokens.css` desde el encabezado de este archivo (colores de los dos temas, los 16
  estilos tipográficos, radios, espacio y opacidades) y el CI falla si el CSS no coincide con el documento. El
  sitio lo consume desde `apps/web/src/styles/global.css`. Los 30 componentes se implementan con la
  interfaz de la fase 3.
- **Sin maquetas.** El plan (§5) pide *wireframes* de las 8 pantallas en Figma, que requieren un
  asiento de edición. Este documento describe el sistema, no las pantallas.
- **Movimiento** sin escala de duraciones ni curvas: la única animación es la insignia de `logro-paso`
  (§9, menos de 1 s, `ease-out`), que todavía no justifica tokens de movimiento.
- **El componente de mapa** está esbozado al mínimo; su especificación llega con los módulos 2 y 3.
- **Las pruebas con 3–5 valuadores** (plan §5 paso 3) pueden mover la escala tipográfica y la
  densidad de las tablas. Esta es la v0.1, no la última palabra.
