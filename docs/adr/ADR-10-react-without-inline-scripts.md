# ADR-10 · React sin código en línea: montar desde un módulo externo

**Estado:** Aceptado (2026-12-09). Propuesto en la sesión 9 al construir el paso 1 del simulador de predio; lo revisan `arturo-arquitecto` y `sebas-seguridad`.
**Relacionado:** ADR-01 (Astro + islas de React), ADR-06 (XState), `docs/seguridad.md` (CSP), `apps/web/public/_headers`.

## Contexto

La CSP del sitio es `script-src 'self'; style-src 'self'`, sin `'unsafe-inline'` ni *hashes*. Una isla de Astro 7.4 con `client:load` inyecta en la página **dos `<script>` en línea** (el cargador de islas y su arranque) y **un `<style>` en línea** (`astro-island{display:contents}`). La CSP los bloquea y la isla nunca se hidrata. Se comprobó con un *build* de prueba, que después se borró.

Las salidas posibles eran tres:

| Opción | Costo |
| --- | --- |
| Agregar `'unsafe-inline'` | Abre la puerta que la CSP existe para cerrar |
| Agregar los *hashes* de los tres bloques | Cambian con cada versión de Astro; un *hash* viejo rompe el sitio en silencio y cada cambio toca `_headers` (de `sebas-seguridad`) |
| **Montar React desde un módulo externo** | Se renuncia a la hidratación por islas de Astro: el componente se renderiza solo en el navegador |

## Decisión

1. Los componentes interactivos **no se usan como islas** (`client:*`). La página pone un contenedor con atributos `data-*` y un `<script>` de Astro que **importa** un módulo `.tsx`:

   ```astro
   <div data-simulador data-caso={JSON.stringify(caso)} data-ejercicio={2027}></div>
   <script>
     import '../../components/simulador/montar.tsx';
   </script>
   ```

   Astro empaqueta ese script como un archivo externo (`<script type="module" src="/_astro/….js">`) y lo sirve desde el propio dominio, así que cumple `script-src 'self'`.
2. El módulo (`montar.tsx`) busca sus contenedores, lee los datos del atributo con `JSON.parse` y llama a `createRoot(...).render(...)`. Los datos viajan como **datos**: un atributo nunca se ejecuta.
3. La CSP **no cambia**. El CI comprueba que `dist/index.html` no tenga `<script>` ni `<style>` en línea, y las pruebas de `e2e/` sirven cada respuesta con la CSP real de `_headers`: una página que solo funcione sin la CSP falla ahí. Se verificó con un control negativo: una isla `client:load` hace fallar la prueba.
4. Mientras no haya JavaScript, el contenedor muestra un `<noscript>` que lo dice. La información estática de la página (la ficha del predio) se renderiza en el servidor, fuera del componente.

## Consecuencias

- Sin `'unsafe-inline'` ni *hashes* que mantener; `_headers` no se toca por cada componente.
- Se pierde el renderizado en el servidor del componente: el panel de pasos aparece al cargar el módulo. Para un simulador que de todos modos necesita JavaScript, el costo es menor. El contenido de lectura sigue siendo HTML estático.
- Cada componente interactivo necesita su módulo de montaje (unas 15 líneas).
- Los datos que pasa la página son públicos y sintéticos; nunca se pasa por atributo algo que no deba verse en el HTML.

## Disparadores de revisión

- Astro deja de inyectar código en línea en las islas, o permite servir su cargador como archivo externo.
- Se necesita hidratación parcial o renderizado en el servidor de un componente interactivo (por ejemplo, por rendimiento en tableta de campo).
