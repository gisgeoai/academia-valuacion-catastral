# Academia de Valuación Catastral · Plan maestro v0.1
**Repo:** `gisgeoai/academia-valuacion-catastral` (público) · **Dominio:** `catastroabierto.org` (Cloudflare Registrar) · sitio en `catastroabierto.org` · **Fecha:** 3 dic 2026

> **Qué es:** sitio web didáctico, interactivo y sencillo que muestra a cualquier persona, sin conocimientos técnicos, cómo se calcula el valor catastral de un inmueble en el Estado de México, y que la orienta hacia las instituciones y los profesionales que atienden sus trámites. Nació como plataforma para capacitar a valuadores catastrales nuevos (predios y condominios); esa ruta sigue siendo su núcleo («Aprende»). Concepto ampliado el 16 y 17 de diciembre de 2026 (decisión del mantenedor).
> **Qué no es:** no emite avalúos oficiales ni usa datos institucionales; la estimación del piloto del mapa (§1.5) es educativa, con valores oficiales publicados, y no sustituye un avalúo. Todos los predios son **sintéticos**; las normas y las Tablas de valores 2027 son **públicas** (Gaceta del Gobierno). Cada cálculo lleva un aviso de uso educativo. No habla en nombre de ninguna dependencia.

---

## 1. Usuarios, espacios y objetivos

### 1.1 Tres espacios separados

El sitio tiene tres espacios que **no se mezclan**. Lo que informa y enseña nunca lleva publicidad dentro de su contenido; la publicidad vive en su propio espacio y en lugares marcados.

| Espacio | Para qué | A quién sirve | Publicidad |
| --- | --- | --- | --- |
| **Aprende** | Ver, practicar y comprobar cómo se calcula un valor catastral, con casos sintéticos y la norma citada (§2) | Público general, alumnos y valuadores nuevos | No, dentro de las lecciones y el simulador |
| **Orienta** | Saber qué institución u organismo atiende cada tema y cada trámite (catastro municipal, IGECEM, registro público, notarías como figura, tesorerías), con enlace a su fuente oficial | Público general que busca orientación e información | **Nunca.** Solo enlaces informativos a fuentes oficiales, sin dar a entender respaldo |
| **Directorio y publicidad** | Dar a conocer a quienes ofrecen servicios relacionados | Anunciantes y quien busca un profesional | Sí, marcada como «Publicidad» |

### 1.2 Usuarios

| Perfil | Espacio | Necesita | Éxito = |
| --- | --- | --- | --- |
| Persona sin conocimientos técnicos | Aprende, Orienta | Entender de dónde sale el valor catastral y a quién acudir | Resuelve el paso 1 del simulador sin ayuda y encuentra la institución de su trámite en < 1 min |
| Valuador novato | Aprende | Entender el proceso completo y practicarlo sin riesgo | Resuelve un caso integrador de predio y uno de condominio con < 2 % de error frente a la solución determinista |
| Instructor / coordinador | Aprende | Asignar rutas, ver avance y errores frecuentes | Detecta en qué paso se equivoca el grupo |
| Valuador con experiencia | Aprende, Orienta | Repaso rápido y consulta de normas | Encuentra la regla y su artículo en < 30 s |
| Profesional del sector inmobiliario: brokers, gestores, desarrolladores, áreas de crédito inmobiliario, instituciones financieras y de crédito, asesores inmobiliarios, de interés social y de inmuebles | Aprende, Directorio | Explicar a sus clientes de dónde sale el valor catastral y anunciarse | Usa el simulador para explicar un caso; pide información para anunciarse |
| Anunciante: notarías, peritos valuadores independientes, despachos, bufetes y firmas de abogados, y el sector inmobiliario de la fila anterior | Directorio | Llegar a quien busca su servicio | Escribe al correo de contacto desde un espacio disponible |

### 1.3 Espacios de publicidad

- Cada espacio muestra **un anuncio** o, si está libre, **«Espacio disponible para publicidad»**. Al hacer clic en un espacio libre se llega al apartado «Anúnciate aquí», con el correo de contacto del sitio (decisión del mantenedor, 17-dic-2026). No hay formulario: no se piden datos personales en el sitio.
- Formatos previstos: banner, volante, enlace y carrusel de historias. Primero el esquema (dónde van y qué medidas tienen); las piezas de alta fidelidad, después de las reglas.
- Los anuncios se alojan en el propio sitio (imagen y texto); sin redes publicitarias, sin rastreo y sin cambiar la CSP (`docs/seguridad.md`).
- **Reglas pendientes antes de publicar un anuncio** (no verificadas aún):
  1. Cómo se marca y se distingue un anuncio; ningún anuncio en Orienta ni dentro de una lección (Priscila, Tere).
  2. Sin escudos, logotipos ni nombres de dependencias en anuncios; las dependencias solo aparecen en Orienta como enlace informativo (Regina, Priscila).
  3. Notarías (revisado el 17-dic-2026 en el texto oficial de `legislacion.edomex.gob.mx`: Ley del Notariado del
     Estado de México, última reforma 3-abr-2025, y su Reglamento, última reforma 15-abr-2021; lectura automática
     del documento Word oficial, pendiente de cotejo con el PDF por Regina). Ninguna de las dos **prohíbe** que un
     notario se anuncie. Lo que el anuncio no puede hacer: (a) mostrar una oficina distinta de la registrada
     (Ley, art. 20 fr. XI y art. 156 fr. I inciso f; Reglamento, art. 6); (b) ofrecer honorarios fuera del arancel
     publicado (Ley, art. 20 fr. VI y art. 153 fr. VIII); (c) ofrecer servicios de abogado postulante, corredor
     público o comerciante (Ley, art. 21 fr. I). Quien **no** es notario no puede anunciar servicios de notaría
     (Ley, art. 159 fr. I a III): el sitio solo acepta anuncios de notarías con su número de notaría.
  4. Quién es el responsable frente a los anunciantes y cómo se factura, sin nombres en el repositorio (regla 7); aviso de privacidad formal antes de pedir cualquier dato (Priscila).

### 1.4 Valuación comercial

Queda como **prototipo sin publicar** hasta que el mantenedor comparta las fuentes de información. La metodología se elegirá entre las aplicables al mercado mexicano y se citará; la construye `mateo-motor` con comparables sintéticos y la revisa `vale-valuadora`. Nunca da el valor de un inmueble real (regla 2).

### 1.5 Piloto: valuar un predio dibujándolo en el mapa (ene – jun 2027)

Decisión del mantenedor (17-dic-2026). La persona busca una zona en un mapa, la recorre, dibuja el polígono de su
terreno y ve la estimación de su valor catastral (y, cuando haya fuentes, la comercial), con cada valor oficial
citado. Historias HU-30 a HU-35 de `docs/historias-de-usuario.md`.

- **Sin almacenamiento:** todo ocurre en el navegador; el sitio no guarda polígonos, búsquedas ni datos de la
  persona. Al terminar el semestre se revisan las métricas agregadas y la capacidad para escalar.
- **Los valores los calcula el motor** (regla 2): superficie, valor unitario, factores y total salen de
  `packages/motor-valuacion`, nunca del mapa ni de una IA. El polígono es solo una entrada.
- **Ubicación del polígono (decisión del mantenedor, 17-dic-2026, sujeta a la puerta 0):** el Decreto publica
  valores y códigos de áreas y manzanas, no su geometría. Se usará una geometría de referencia de áreas y
  manzanas **solo del lado del servidor**: nunca en este repositorio ni en el navegador, y la consulta devuelve
  únicamente los códigos publicados en el Decreto (municipio, zona, manzana y área). **Puerta 0 (sesión 18):**
  confirmar la base legal para reutilizarla y escribir la excepción en la regla 1 de `CLAUDE.md`; sin ella, la
  persona elige el área de la lista publicada y el polígono solo da la superficie. Los valores siempre salen del
  Decreto; si la referencia y el Decreto difieren, manda el Decreto.
- **Cuota:** tres digitalizaciones sin fricción; desde la cuarta, un anuncio del Directorio y un captcha por cada
  una. El contador del servidor no guarda la IP en claro y caduca en 24 h (Priscila).
- **Mapa base:** un proveedor externo de teselas cambia la CSP y envía a un tercero la IP de quien visita;
  lo deciden Sebas y Priscila antes de elegirlo.
- **Aviso:** estimación educativa con valores publicados, no avalúo; la revisa Regina.

### 1.6 Academia simplificada (solo valuación catastral)

Decisión del mantenedor (17-dic-2026): la academia se completa solo para la valuación catastral. El flujo actual
pregunta como a alguien del oficio; se rediseña para empezar por el caso más básico (terreno rectangular sin
construcción, un solo valor de tabla) y subir un nivel a la vez (banda, factores, construcción, condominio), con
preguntas en lenguaje cotidiano y la palabra técnica al lado. No cambian la metodología, la norma ni los
criterios: cada regla conserva su cita. Diseña `ines-instruccional`; cifras de `mateo-motor`, revisión de
`vale-valuadora`. Historias HU-19 a HU-24.

## 2. Ruta de aprendizaje (punta a punta)

| # | Módulo | Contenido | Interacción principal |
| --- | --- | --- | --- |
| 0 | Bienvenida y diagnóstico | Qué hace un valuador catastral; examen de entrada | Quiz adaptativo |
| 1 | Marco normativo | Código Financiero (Título Quinto), Reglamento, Manual Catastral, Ley General de Armonización Catastral y Registral | Línea del tiempo de normas con vigencia y citas |
| 2 | El inmueble y su clave | Clave catastral (estructura con datos sintéticos), cartografía, manzana, zona | Mapa: ubicar el predio y leer su clave |
| 3 | Levantamiento y linderos | Medidas, colindancias, superficie de terreno | Dibujar el polígono; la superficie se calcula sola |
| 4 | Valor del suelo | Área homogénea, banda de valor, valor unitario (Tablas 2027) y factores del Manual Catastral | Simulador: elegir la tabla correcta y aplicar factores |
| 5 | Valor de construcción | Tipología, clase, edad y conservación | Constructor de construcciones por niveles |
| 6 | Valor catastral total | Integración suelo + construcciones; relación con el predial | Hoja de cálculo guiada paso a paso |
| 7 | Condominios | Régimen de propiedad en condominio, unidades privativas, áreas comunes, indivisos | Editor visual de condominio: asignar indivisos y ver el valor por unidad |
| 8 | Trámites y actualización | Alta, actualización, rectificación, inconformidades | Simulación de expediente con decisiones |
| 9 | Casos integradores | Casos completos de predio y condominio, incluidos casos borde (zonas de frontera, construcciones no manifestadas) | Evaluación práctica con retroalimentación paso a paso |

**Regla de contenido:** cada fórmula y factor se toma del Manual Catastral vigente y se cita (apartado y fecha). Lo que depende del criterio del valuador se marca como **"criterio"** y se explica, sin dar una sola respuesta.

## 3. Arquitectura

```mermaid
flowchart LR
  subgraph Datos públicos
    G[Gaceta: Tablas 2027 · Decreto 386] --> P[Pipeline Python P0: extracción + validación V1–V5]
    N[Normas: corpus.csv del RAG]
  end
  P --> J[(JSON/CSV versionados)]
  S[Generador de predios y condominios sintéticos] --> J
  J --> C[Motor de cálculo TS · paquete puro con pruebas]
  C --> W[Sitio Astro + islas React]
  N --> W
  W --> CF[Cloudflare Pages + dominio propio]
  W -. fase 3 .-> API[API Workers/FastAPI · avance de alumnos]
  API -. fase 3 .-> DB[(D1 o PostgreSQL/PostGIS)]
  RAG[Asistente RAG normativo] -. 2028 .-> W
```

### Decisiones (ADR resumidos)

| # | Decisión | Por qué | Alternativa descartada |
| --- | --- | --- | --- |
| ADR-01 | **Astro + islas de React + TypeScript** | Sitio de contenido (lecciones en MDX) con interactividad solo donde hace falta; carga rápida; ecosistema amplio | Angular (pesado para un sitio de contenido); Next.js (más complejo de alojar estático) |
| ADR-02 | **Cloudflare Pages** con el dominio propio registrado en Cloudflare; despliegue por GitHub (preview por PR). **Revisar** al llegar a la fase 3 (API) o si Cloudflare anuncia el retiro de Pages: desde el 04-12-2026 el panel ofrece Workers por defecto y llama a Pages «legacy Pages workflow» | Dominio y DNS en el mismo proveedor, HTTPS automático, gratis para sitios estáticos | GitHub Pages (sin previews por PR) |
| ADR-03 | **Motor de cálculo como paquete aparte** (`packages/motor-valuacion`), funciones puras, sin UI | Regla 4: los números salen de código determinista y probado; se puede reutilizar en el RAG y en la app móvil | Lógica dentro de los componentes |
| ADR-04 | **Datos estáticos versionados** (JSON/CSV) en fase 1–2; backend solo en fase 3 | Cero costo y cero datos personales al inicio | Base de datos desde el día 1 |
| ADR-05 | **MapLibre GL** para mapas, con cartografía sintética y fondo OSM | Libre, sin llave de pago | Mapbox / Google Maps |
| ADR-06 | **Máquina de estados (XState)** para el flujo de valuación paso a paso | Cada paso tiene estados claros (pendiente, válido, con error); facilita la retroalimentación | Lógica con banderas sueltas |
| ADR-07 | Pipeline P0 se integra en `data-pipeline/` de este repo | Las tablas reales alimentan el simulador | Repo separado |
| ADR-08 | **Desarrollo en Ubuntu (WSL2)**, repo en `~/dev/proyectos/` y Claude Code instalado en Ubuntu ([detalle](adr/ADR-08-entorno-ubuntu-wsl.md)) | Mismo entorno Linux que GitHub Actions y Cloudflare Pages; herramientas del plan en bash; sin fallas de PowerShell 5.1; más rápido que `/mnt/c` | Windows nativo; Dev Container |
| ADR-09 | **Base de datos:** copia derivada y desechable de `data/` en fases 1–2; esquemas en inglés (`catalog`, `synthetic`, `app`); ningún cálculo en SQL; `app` con RLS solo en fase 3; PostgreSQL+PostGIS provisional para producción ([detalle](adr/ADR-09-database-design.md)) | Valida las tablas con consultas sin romper ADR-04; privacidad por defecto | Backend y datos personales desde el día 1; D1 sin RLS ni PostGIS |
| ADR-10 | **React sin código en línea:** los componentes interactivos se montan desde un módulo externo que Astro empaqueta, no como islas `client:*` ([detalle](adr/ADR-10-react-without-inline-scripts.md)) | La isla inyecta `<script>` y `<style>` en línea que la CSP `script-src 'self'; style-src 'self'` bloquea; así la CSP no cambia | `'unsafe-inline'`; *hashes* de los bloques de Astro |

### Estructura del repo

```
academia-valuacion-catastral/
├── CLAUDE.md                # reglas del proyecto para Claude Code (importa DESIGN.md)
├── DESIGN.md                # sistema de diseño (tokens, tipografía, componentes)
├── apps/web/                # Astro + React: lecciones MDX, simuladores, mapa
├── packages/motor-valuacion/# cálculo determinista (TS) + pruebas (Vitest, mutación)
├── packages/ui/             # componentes y tokens compartidos
├── data-pipeline/           # P0: extracción y validación de las Tablas 2027 (Python)
├── data/                    # tablas extraídas, predios y condominios sintéticos
├── content/                 # lecciones, casos y bancos de preguntas
├── e2e/                     # Playwright: flujos completos + accesibilidad
├── docs/                    # PLAN.md, ADR, diagramas (Archify)
└── .github/workflows/       # ci.yml, e2e.yml, security-audit (manual), deploy en Cloudflare
```

## 4. Patrones de diseño modernos

| Capa | Patrón | Uso concreto |
| --- | --- | --- |
| Dominio | **Arquitectura hexagonal (puertos y adaptadores)** | El motor no sabe de dónde vienen las tablas (JSON hoy, API mañana) |
| Dominio | **Strategy** | Cada factor (frente, fondo, forma, topografía, esquina, edad, conservación) es una estrategia intercambiable y probada por separado |
| Dominio | **Value Objects** con validación (Zod) | `Superficie`, `ValorUnitario`, `Indiviso` no aceptan valores imposibles |
| Dominio | **Composite** | Condominio = unidades privativas + áreas comunes; el valor se compone |
| Aplicación | **State machine** (XState) | Flujo de valuación y de expediente |
| Aplicación | **Repository** | `TablasRepository`, `PrediosRepository` |
| UI | **Islands architecture** | Solo hidratan los simuladores |
| UI | **Feature-sliced** + componentes compuestos (compound components) | Cada módulo encapsula su UI, estado y pruebas |
| UI | **Design tokens** desde `DESIGN.md` | Un solo origen para colores, tipografía y espaciado |
| Educación | **Divulgación progresiva**, *worked examples* → práctica guiada → práctica libre, repetición espaciada | Pedagogía basada en evidencia para tareas procedimentales |
| Calidad | **TDD + puertas de calidad** (ub-mode: CRAP < 10, sin duplicación, pruebas de mutación) | Sobre todo en el motor de cálculo |

## 5. Diseño de interfaz y experiencia (UI/UX)

**Dirección visual:** técnica, sobria y confiable (es formación profesional del gobierno, no un juego), con detalles de calidez en la retroalimentación. Base tipográfica legible para tablas numéricas (cifras tabulares), modo claro y oscuro, contraste WCAG 2.2 AA.

**Proceso:**
1. Elegir 5 referencias de `awesome-design-md` y sintetizar **un** `DESIGN.md` propio (no copiar una marca).
2. Wireframes de baja fidelidad de las 8 pantallas clave en Figma (requiere un asiento de edición en Figma).
3. Prototipo de alta fidelidad y pruebas con 3–5 valuadores (guion de tareas, tiempo y errores).
4. Implementación con Taste skill + Frontend design; auditoría con Impeccable y Web Design Guidelines; pruebas e2e y de accesibilidad con Playwright.

**Pantallas clave:**
1. **Inicio / mi ruta:** avance por módulo, siguiente lección, racha.
2. **Lección:** texto corto + ejemplo resuelto + mini práctica; citas normativas desplegables.
3. **Simulador de predio:** mapa a la izquierda; pasos a la derecha (ubicar → medir → suelo → construcción → total); cada paso valida y explica el error.
4. **Editor de condominio:** plano esquemático de unidades y áreas comunes; tabla de indivisos que debe sumar 100 %.
5. **Ficha del predio sintético:** todos los datos y el desglose del cálculo, exportable a PDF.
6. **Consulta normativa:** búsqueda con filtros de vigencia (en 2028 la responde el RAG).
7. **Evaluación:** caso integrador con tiempo, puntuación por paso y retroalimentación.
8. **Panel del instructor** (fase 3): grupos, avance, errores frecuentes por paso.

**Principios UX:** un paso a la vez; el error se explica con la regla y su cita; nunca se pierde el trabajo (guardado local); funciona en tablet de campo; teclado completo y lector de pantalla.

## 6. Herramientas de Claude Code (instalar en WSL antes de empezar)

Script: `scripts/setup_claude_code.sh`. Uso de cada una en este proyecto. **Desde el 14-dic-2026** solo se instalan las que dice `docs/agents.md` («Tools»); las demás quedan como recomendación y se instalan con aprobación del mantenedor:

| Herramienta | Uso en el proyecto | Cuándo |
| --- | --- | --- |
| claude-code-setup (oficial de Anthropic) | Recomendar hooks, skills, MCP y subagentes para el repo | Al crear el repo |
| superpowers | Lluvia de ideas → plan → TDD → revisión | Todo el desarrollo |
| ub-mode (Uncle Bob) | TDD, refactorización y puertas de calidad en el motor de cálculo | Motor y dominio |
| archify | Diagramas de arquitectura interactivos en `docs/` | Cada hito |
| awesome-design-md (5 referencias) | Insumo para el `DESIGN.md` propio | Fase de diseño |
| taste-skill | Interfaz con criterio visual, sin aspecto genérico de IA | Implementación de UI |
| frontend-design | Dirección estética y tipográfica | Implementación de UI |
| impeccable | Auditoría y pulido de diseño (`/audit`) | Antes de cada release |
| web-design-guidelines (Vercel) | Revisión de accesibilidad y UX en formato `archivo:línea` | En cada PR de UI |
| Playwright MCP (Microsoft) | Navegar el sitio, pruebas e2e y capturas | Pruebas y QA |
| security-audit (Cloudflare) | Auditoría de seguridad en 6 fases antes de publicar | Antes de cada release pública |
| caveman | Respuestas cortas para ahorrar tokens en tareas mecánicas | **No** para redactar lecciones: el contenido educativo necesita explicación completa |

## 7. Ruta de entregables

| Fase | Fechas | Entregable |
| --- | --- | --- |
| 0. Cimientos | dic 2026 | Repo, CLAUDE.md, DESIGN.md v0, CI, despliegue de "hola mundo" en catastroabierto.org con la línea base de seguridad (docs/seguridad.md) |
| 1. Datos | dic 2026 – ene 2027 | P0: Tablas 2027 extraídas y validadas (V1–V5); generador de predios sintéticos |
| 2. Motor | ene – feb 2027 | `motor-valuacion` con suelo, construcción y total; cobertura ≥ 90 %, mutación ≥ 80 % |
| 3. MVP predios | feb – abr 2027 | Módulos 0–6 y simulador de predio; prueba con 3–5 valuadores |
| 3b. Concepto ampliado | dic 2026 – feb 2027 | Esquema de los tres espacios (§1.1) en Figma; «Anúnciate aquí» con espacios disponibles; Orienta con las instituciones y sus fuentes; reglas de publicidad (§1.3) antes del primer anuncio |
| 4. Condominios | abr – jun 2027 | Módulo 7 y editor de condominio |
| 5. Evaluación | jun – ago 2027 | Módulos 8–9, casos integradores, panel de instructor (con backend) |
| 6. Integración | 2028 | Consulta normativa conectada al RAG y a la app móvil |

## 8. Riesgos y reglas

- **Exactitud técnica:** cada fórmula pasa revisión de un valuador certificado antes de publicarse.
- **Datos:** prohibidos datos de sistemas institucionales o padrones reales; solo datos sintéticos y publicaciones oficiales.
- **Licencias de las skills:** revisar la licencia de cada una (ub-mode no declara licencia en su repo); se usan como herramientas, no se redistribuyen.
- **Figma:** se necesita un asiento de edición para los wireframes.
- **Hash SHA-1** en el repo por compatibilidad con integraciones (Cloudflare, CI).
