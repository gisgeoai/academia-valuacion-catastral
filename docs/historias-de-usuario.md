# Historias de usuario · Academia de Valuación Catastral

> Inventario de lo cubierto y lo que falta, al 17 de diciembre de 2026 (sesión 17). Los perfiles salen de
> `docs/PLAN.md` §1.2 y los espacios de §1.1. Estado: ✅ cubierta (en producción, con pruebas) · 🟡 parcial ·
> ⬜ pendiente · 🔒 bloqueada por una decisión o una fuente. La evidencia es el archivo de pruebas que la
> verifica (`e2e/tests/…`, `packages/motor-valuacion`) o la sección del plan que la define.

## 1. Cubiertas

### Portada: el suelo de mi municipio (Aprende)

| ID | Como… | quiero… | para… | Estado | Evidencia |
| --- | --- | --- | --- | --- | --- |
| HU-01 | persona sin conocimientos técnicos | elegir mi municipio en un mapa o en una lista | ver el valor de suelo por m² más bajo y más alto que publican las tablas 2027 | ✅ | `mapa.spec.ts` |
| HU-02 | persona que desconfía de una cifra | que cada cifra abra el decreto oficial en su página | comprobarla en la fuente | ✅ | `mapa.spec.ts` (chips de fuente) |
| HU-03 | persona con teléfono | ver la lista, el mapa completo y la ficha juntos después de elegir, con el mapa a todo el ancho | no desplazarme para encontrar la respuesta | ✅ | `mapa.spec.ts` (presupuesto de desplazamiento, PR #93) |
| HU-04 | persona que se ubica por sus vecinos | ver los estados colindantes con su nombre, sin que tapen mi municipio | orientarme en el mapa | ✅ | `mapa.spec.ts` (PR #92, #93) |

### Simulador de predio (Aprende)

| ID | Como… | quiero… | para… | Estado | Evidencia |
| --- | --- | --- | --- | --- | --- |
| HU-05 | alumno | elegir entre 33 predios sintéticos, filtrar por su posición en la manzana y pasar al anterior o al siguiente | practicar el caso que me toca | ✅ | `lista-casos`, `filtro`, `filtro-navegacion`, `menu-casos`, `navegacion` |
| HU-06 | alumno | leer la clave catastral por partes en un croquis con capas | entender qué dice cada parte | ✅ | `clave`, `croquis`, `croquis-completo` |
| HU-07 | alumno | resolver el paso 1 «Ubicar» (de dónde sale el valor unitario de suelo) y, si fallo, ver la regla rota con su cita | aprender la regla, no solo la respuesta | ✅ | `simulador`, `respuestas`, `intentos` |
| HU-08 | alumno | resolver el paso 2 «Medir» (frente, fondo y superficie) | leer las medidas del predio | ✅ | `medir.spec.ts` |
| HU-09 | alumno | resolver el paso 3 «Suelo» eligiendo los factores y resultados que da el motor | entender el valor del suelo | ✅ | `suelo.spec.ts` (motor aprobado por Vale, sesión 13) |
| HU-10 | alumno | pedir la respuesta correcta después de intentarlo, reiniciar un paso y ver mi logro | practicar sin miedo a equivocarme | ✅ | `respuestas`, `intentos` |
| HU-11 | alumno | abrir las ideas, las fórmulas y los textos oficiales de cada paso | saber de dónde sale cada regla | ✅ | `guias`, `normas`, `caso-pagina` |

### Glosario y páginas comunes

| ID | Como… | quiero… | para… | Estado | Evidencia |
| --- | --- | --- | --- | --- | --- |
| HU-12 | persona que no conoce una palabra | buscarla (sin acentos, desde la primera letra), por índice A–Z o por tema | entenderla en lenguaje sencillo y, si quiero, en el texto oficial | ✅ | `glosario.spec.ts` (PR #87–#90) |
| HU-13 | visitante | saber qué se mide, qué guarda el navegador y a quién escribir | confiar en el sitio | ✅ | `privacidad.spec.ts` |
| HU-14 | visitante | un aviso corto de uso educativo en cada página | no confundir el sitio con un avalúo oficial | ✅ | `portada.spec.ts` (PR #91) |
| HU-15 | visitante | tema claro u oscuro que se recuerde | leer cómodo | ✅ | `tema.spec.ts` |
| HU-16 | persona que usa teclado o lector de pantalla | recorrer todo sin ratón y sin violaciones graves de accesibilidad | usar el sitio en igualdad | ✅ | `accesibilidad.spec.ts` y pruebas de teclado de cada flujo |

### Sistema (lo que sostiene lo anterior)

| ID | Como… | quiero… | para… | Estado | Evidencia |
| --- | --- | --- | --- | --- | --- |
| HU-17 | mantenedor | las tablas 2027 de los 125 municipios extraídas y validadas (V1–V5) | que cada cifra publicada sea la oficial | ✅ | `data-pipeline/protocolo_validacion.md` |
| HU-18 | mantenedor | un motor determinista con pruebas para suelo, construcción, total y condominios | que ninguna cifra la invente la interfaz ni una IA | ✅ | `packages/motor-valuacion` (cobertura ≥ 90 %, mutación ≥ 80 %) |

## 2. Pendientes

### Academia simplificada: solo valuación catastral (Aprende)

Decisión del mantenedor (17-dic-2026): el flujo actual es técnico y supone conocer el oficio. Se rediseña para
empezar por el ejemplo más básico y subir de nivel, sin dejar la metodología, la norma ni los criterios oficiales.
Lo diseña `ines-instruccional`; las cifras siguen saliendo del motor (`mateo-motor`) y las revisa `vale-valuadora`.

| ID | Como… | quiero… | para… | Estado |
| --- | --- | --- | --- | --- |
| HU-19 | persona sin conocimientos técnicos | un primer caso mínimo (un terreno rectangular sin construcción, un solo valor de la tabla) que se resuelve en tres decisiones | entender la idea completa antes de los detalles | ⬜ |
| HU-20 | alumno | niveles que agregan una sola cosa cada vez (banda de valor, factores del terreno, construcción, condominio) | no enfrentar todo el procedimiento de golpe | ⬜ |
| HU-21 | alumno | preguntas en lenguaje cotidiano, con la palabra técnica al lado y enlace al glosario | aprender el vocabulario sin que me frene | ⬜ |
| HU-22 | alumno | resolver los pasos 4 «Construcción» y 5 «Total» en el flujo simplificado | terminar un valor catastral completo | ⬜ (el motor ya los calcula; falta la pantalla) |
| HU-23 | alumno | un caso de condominio en el flujo simplificado | entender el indiviso y el valor por unidad | ⬜ (motor listo) |
| HU-24 | instructor | ver en qué paso se equivoca un grupo | reforzar ese paso | ⬜ (necesita cuentas y almacenamiento: fase 5) |

### Orienta: a quién acudo

| ID | Como… | quiero… | para… | Estado |
| --- | --- | --- | --- | --- |
| HU-25 | persona con un trámite | saber qué institución atiende mi tema (valor catastral, predial, registro, escrituras) con enlace a su fuente oficial | ir al lugar correcto | ⬜ (instituciones por verificar con cada fuente; Regina) |
| HU-26 | persona con un trámite | una guía corta por trámite (alta, actualización, rectificación, inconformidad) | saber qué llevar y qué esperar | ⬜ (módulo 8 del plan) |

### Directorio y publicidad

| ID | Como… | quiero… | para… | Estado |
| --- | --- | --- | --- | --- |
| HU-27 | anunciante (notaría, perito, despacho, bufete, sector inmobiliario o de crédito) | ver espacios marcados «Espacio disponible para publicidad» y llegar con un clic a «Anúnciate aquí» con el correo de contacto | pedir información para anunciarme | 🟡 esquema en Figma (sesión 17); falta construir |
| HU-28 | persona que busca un profesional | ver anuncios marcados como publicidad, separados de Aprende y de Orienta | distinguir información de publicidad | 🔒 reglas de publicidad (`docs/PLAN.md` §1.3) |
| HU-29 | anunciante | elegir un formato (banner, volante, enlace, carrusel de historias) con medidas definidas | preparar mi anuncio | 🔒 reglas y medidas |

### Piloto: valuar un predio dibujándolo en el mapa (enero a junio de 2027)

Decisión del mantenedor (17-dic-2026). Ver `docs/PLAN.md` §1.5.

| ID | Como… | quiero… | para… | Estado |
| --- | --- | --- | --- | --- |
| HU-30 | persona sin conocimientos técnicos | buscar una zona en un mapa, desplazarme y acercarme | encontrar mi predio | ⬜ |
| HU-31 | persona | dibujar un polígono sobre el mapa, sin arrastrar si no puedo (clic o Enter vértice por vértice) | marcar el terreno | ⬜ (DESIGN.md §8, WCAG 2.5.7) |
| HU-32 | persona | ver la superficie del polígono, el área homogénea y la banda que le corresponden y la estimación catastral educativa, con cada valor citado | entender de dónde saldría el valor catastral de mi predio | 🔒 falta una geometría **pública y oficial** de áreas homogéneas y bandas (ver §1.5) |
| HU-33 | persona | ver también una estimación comercial con su método citado | comparar ambos valores | 🔒 fuentes de la valuación comercial (§1.4) |
| HU-34 | persona | que nada de lo que dibujo se guarde | usar el piloto sin dar datos | ⬜ (todo en el navegador, sin servidor) |
| HU-35 | mantenedor | métricas agregadas de uso del piloto, sin datos personales | decidir si escala en el segundo semestre de 2027 | ⬜ (Priscila, Sebas) |

### Valuación comercial

| ID | Como… | quiero… | para… | Estado |
| --- | --- | --- | --- | --- |
| HU-36 | mantenedor | un prototipo sin publicar con comparables sintéticos y método citado aplicable al mercado mexicano | decidir si entra al sitio | 🔒 fuentes del mantenedor |

## 3. Resumen

| Estado | Historias |
| --- | ---: |
| ✅ Cubiertas | 18 (HU-01 a HU-18) |
| 🟡 Parciales | 1 (HU-27) |
| ⬜ Pendientes | 12 |
| 🔒 Bloqueadas | 5 (HU-28, HU-29, HU-32, HU-33, HU-36) |
