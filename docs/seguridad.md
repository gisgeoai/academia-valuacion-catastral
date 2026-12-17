# Línea base de seguridad · catastroabierto.org
**v0.1 · 3 dic 2026** · Plan gratuito de Cloudflare + GitHub (repo público)

## 1. Cuenta y dominio (Cloudflare)
- [ ] Autenticación de dos factores en la cuenta de Cloudflare (llave de seguridad o app de autenticación)
- [x] DNSSEC activado (DNS → Settings) — DS publicado el 3 dic 2026
- [ ] Bloqueo de transferencia del dominio y renovación automática (Domain Registration)
- [x] Email Routing: `security@` y `contacto@catastroabierto.org` reenvían al buzón del mantenedor (nunca se publica el correo personal) — catch-all desactivado; entrega probada (3 dic 2026; llegan a Spam hasta crear el filtro de Gmail)
- [ ] Mejora futura: registro DMARC (`_dmarc`), empezando con `p=none` para observar y después `quarantine`

## 2. Tráfico (Security)
- [x] Bot Fight Mode activado (3 dic 2026)
- [x] Bloqueo de bots de IA de **entrenamiento** (Block) + Bot Preference Sync en `robots.txt`; buscadores y agentes personales permitidos (3 dic 2026)
- [x] Free Managed Ruleset activo (viene por defecto; «Always active», 3 dic 2026)
- [ ] Protección DDoS (automática)
- [ ] Rate limiting (1 regla en plan gratuito): reservada para `/api/*` o formularios cuando existan
- [ ] Turnstile en todo formulario

## 3. Cifrado (SSL/TLS)
- [x] Modo Full (strict) (3 dic 2026)
- [x] Always Use HTTPS (3 dic 2026)
- [x] TLS mínimo 1.2; TLS 1.3 activado (3 dic 2026)
- [x] HSTS activo: `max-age=15552000; includeSubDomains` (verificado en producción con `curl -sI` el 10 dic 2026)

## 4. Encabezados del sitio (`apps/web/public/_headers`)
`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `frame-ancestors 'none'` (vía CSP). Más `/.well-known/security.txt`.
- [x] Archivos creados (4 dic 2026, rama `feat/scaffold`); el CI comprueba que se publiquen
- [x] Verificados en producción con `curl -sI` (10 dic 2026), junto con `security.txt` y la redirección de HTTP a HTTPS
- [ ] Revisar con securityheaders.com (T4/T5)
- [ ] Renovar `security.txt` antes del 4 dic 2027 (campo `Expires`)

### Mapa base del piloto «Estima tu terreno» (17 dic 2026)
La CSP se amplía lo mínimo para MapLibre, en todo el sitio (Cloudflare une con coma dos valores del mismo encabezado y el navegador aplicaría las dos políticas, así que no se separa por ruta):
- `connect-src` agrega solo `https://mapa.catastroabierto.org` (bucket R2 propio, PMTiles por rangos HTTP; CORS solo para `https://catastroabierto.org`, regla WAF por `Referer` y límite de 300 peticiones por 10 s por IP).
- `worker-src 'self' blob:`: MapLibre arranca su *worker* (archivo propio en `/_astro`) desde un módulo `blob:` que lo importa.
- `img-src` agrega `blob:` para las imágenes que el *worker* entrega al mapa.
- Las fuentes de las etiquetas (Noto Sans, SIL OFL 1.1) se sirven desde `/mapa/fuentes/`: ningún tercero. Sin `'unsafe-inline'` ni `'unsafe-eval'`.
- Las pruebas e2e (`e2e/tests/estima.spec.ts`) corren con esta CSP y sirven un extracto de teselas en lugar del bucket.

### Lo que Cloudflare inyecta en el dominio propio (verificado el 9 dic 2026 con Chrome)
Solo en `catastroabierto.org` y solo para navegadores; no en `*.pages.dev`. La CSP no se afloja: no hay `'unsafe-inline'` ni *hashes*.

| Inyección | Qué hace con la CSP | Tratamiento |
| --- | --- | --- |
| **Web Analytics** (gratis en todos los planes; según Cloudflare no recopila datos personales) | Carga `https://static.cloudflareinsights.com/beacon.min.js/v<versión>` y envía las mediciones a `/cdn-cgi/rum` del propio dominio | Se permite solo ese archivo en `script-src`, con y sin la versión en la ruta (la documentación, [FAQ de Web Analytics](https://developers.cloudflare.com/web-analytics/faq/), da solo `beacon.min.js`; el script real lleva la versión detrás). `connect-src 'self'` ya cubre el envío |
| **Email Address Obfuscation** | Reescribe el correo de la portada y lo decodifica con `/cdn-cgi/.../email-decode.min.js`, que la CSP permite por ser del propio dominio; sin JavaScript el alumno ve «[email protected]» | El correo va entre `<!--email_off-->` y `<!--/email_off-->` ([documentación](https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation/)) y la página no necesita el script |
| **JavaScript detections** (`/cdn-cgi/challenge-platform/`) | Script en línea: la CSP lo bloquea y deja un aviso en la consola | Se queda así: con Bot Fight Mode activo no se puede desactivar por separado ([documentación](https://developers.cloudflare.com/bots/get-started/bot-fight-mode/), consultada el 10 dic 2026), y la protección contra bots vale más que quitar un aviso que no afecta al sitio |

## 5. Repositorio (GitHub)
- [x] Secret scanning + push protection (3 dic 2026)
- [x] Private vulnerability reporting (3 dic 2026)
- [x] Dependency graph, Dependabot alerts, alertas de malware y security updates agrupadas (3 dic 2026)
- [x] CodeQL (code scanning), configuración por defecto de GitHub, para GitHub Actions, JavaScript/TypeScript y Python (activo desde el 5 dic 2026; verificado el 9 dic 2026 con la API de code scanning). Corre en cada PR como check `CodeQL` y `Analyze (…)`
- [x] Dependabot vigila los tres lockfiles de npm (`apps/web`, `packages/motor-valuacion` y `e2e`) y las GitHub Actions (`e2e` agregado el 9 dic 2026)
- [x] Protección de `main`: sin force push ni borrado (3 dic 2026)
- [x] Protección de `main`: PR obligatorio, rama al día y los checks `Engine tests`, `Site build` y `Database migrations` en verde, también para administradores (verificado con la API el 10 dic 2026)
- [ ] Hacer obligatorios también `End-to-end and accessibility` y `Engine mutation testing`: hoy corren en cada PR, pero no impiden fusionar

### Alertas atendidas
- **9 dic 2026** · Dependabot #1, #4, #5 y #6 (severidad media), solo en `packages/motor-valuacion`, de desarrollo: no llegan al sitio. `qs` 6.15.1 (DoS en `stringify` con `arrayFormat: 'comma'`) por `typed-rest-client`, y `minimatch` 10.2.6 (`escape()` y DoS por *globparts*) por `@stryker-mutator/core`. Arreglo: `overrides` acotados a esos dos paquetes, `qs` → 6.17.1 y `minimatch` → 11.0.12 (**salto mayor**: no hay parche en la serie 10). Pruebas del motor (461) y prueba de mutación en verde; `npm audit` sin hallazgos en los tres lockfiles. Retirar los `overrides` cuando Stryker publique una versión con dependencias corregidas.

## 6. Rutina
- Semanal: Security → Events en Cloudflare; alertas de Dependabot.
- Antes de cada release pública: skill `security-audit` + revisión de encabezados (securityheaders.com / Mozilla Observatory).
