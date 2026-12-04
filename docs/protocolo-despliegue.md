# Protocolo de despliegue de un sitio · de cero a producción
**Proyecto de referencia:** `gisgeoai/academia-valuacion-catastral` → `catastroabierto.org` · **v0.1 · 3 dic 2026**

Manual reutilizable: cada paso trae la ruta de clics en el navegador y, cuando existe, el comando equivalente en consola (WSL/Ubuntu). Estado en este proyecto: ✅ hecho · ⏳ pendiente.

> **Reglas de privacidad:** ningún nombre ni correo personal en archivos, commits o metadatos. Se commitea con la cuenta de GitHub y su dirección *noreply*. Los correos públicos del sitio son alias del dominio (`security@`, `contacto@`).

## Índice
0. Herramientas locales · 1. Identidad de Git · 2. Repositorio · 3. Seguridad del repositorio · 4. Dominio · 5. Seguridad en Cloudflare · 6. Email Routing · 7. Esqueleto del sitio · 8. Cloudflare Pages · 9. Dominio propio en Pages · 10. CI y protección de rama · 11. Verificación final · 12. Problemas que encontramos

---

## 0. Herramientas locales ✅
| Herramienta | Para qué | Instalación (Ubuntu/WSL) | Verificar |
| --- | --- | --- | --- |
| Node.js ≥ 22.20 | Astro, Wrangler, CLI de skills | `nvm install --lts` (o el instalador de NodeSource) | `node -v` |
| Git | Control de versiones | `sudo apt install -y git` | `git --version` |
| GitHub CLI (`gh`) | Repos, PRs, API de GitHub | repositorio apt oficial de cli.github.com (ver abajo) | `gh --version` |
| Wrangler | CLI de Cloudflare (Pages, Workers) | `npm install -g wrangler` | `wrangler --version` |

```bash
# gh desde el repositorio oficial
(type -p wget >/dev/null || sudo apt install -y wget) && sudo mkdir -p -m 755 /etc/apt/keyrings \
&& wget -qO- https://cli.github.com/packages/githubcli-archive-keyring.gpg | sudo tee /etc/apt/keyrings/githubcli-archive-keyring.gpg >/dev/null \
&& sudo chmod go+r /etc/apt/keyrings/githubcli-archive-keyring.gpg \
&& echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | sudo tee /etc/apt/sources.list.d/github-cli.list >/dev/null \
&& sudo apt update && sudo apt install -y gh
```

**Iniciar sesión:**
- `gh auth login` → GitHub.com → HTTPS → *Login with a web browser* → pega el código de un solo uso en `github.com/login/device` → autoriza **GitHub CLI**. Comprueba con `gh auth status` que la cuenta sea la correcta.
- `wrangler login` → se abre Cloudflare → **Allow**. Comprueba con `wrangler whoami`.

## 1. Identidad de Git ⏳ (en tu WSL)
1. Obtén el ID numérico de tu cuenta: `gh api user --jq .id`.
2. Configura la identidad *noreply* (formato `ID+usuario@users.noreply.github.com`):
```bash
git config --global user.name "gisgeoai"
git config --global user.email "$(gh api user --jq .id)+gisgeoai@users.noreply.github.com"
git config --global init.defaultBranch main
```
**Por qué:** si la cuenta tiene activada la privacidad del correo (*Block command line pushes that expose my email*), GitHub rechaza cualquier push con el correo personal. Ver §12.

## 2. Repositorio ✅
**Navegador:** `github.com/new` →
1. Owner: **gisgeoai** · Repository name: `academia-valuacion-catastral` (debe salir "is available").
2. Description: una línea en inglés.
3. Visibility: **Public**.
4. Add README / .gitignore / license: **Off / None**. Se suben desde local; un repo vacío evita conflictos en el primer push.
5. Hash algorithm: **SHA-1**. SHA-256 sigue en vista previa, muchas integraciones aún no lo soportan, y **no se puede cambiar después**.
6. Copilot (paso 3): omitir → **Create repository**.

**Consola:**
```bash
gh repo create gisgeoai/academia-valuacion-catastral --public \
  --description "Interactive training platform for new cadastral appraisers..." --clone
```

**Primer commit:** `README.md`, `CLAUDE.md`, `LICENSE` (copyright a nombre de la cuenta, no de la persona), `.gitignore`, `docs/`, `scripts/`. Mensajes con formato `docs:`/`feat:`/`fix:`/`chore:`.

## 3. Seguridad del repositorio ✅ (excepto CodeQL y reglas de CI)
**Navegador:** repo → **Settings** → *Security and quality* → **Advanced Security**:
1. *Private vulnerability reporting* → **Enable**.
2. *Dependency graph* → **On**.
3. *Dependabot alerts* → **On** · *Malware alerts* → **On**.
4. *Grouped security updates* → **On** (pide activar también *Dependabot security updates* → **Enable**).
5. *Secret Protection* y *Push protection*: ya vienen **On** en repos públicos; solo verificar.
6. *CodeQL analysis* → **Set up** → *Default* ⏳ (cuando exista código TS/Python).

Repo → **Settings** → **Branches** → **Add rule** (*branch protection rule*):
1. Branch name pattern: `main`.
2. Dejar sin marcar *Allow force pushes* y *Allow deletions* → **Create**.
3. ⏳ Cuando exista CI: editar la regla → *Require a pull request before merging* + *Require status checks to pass* (elegir el job de `ci.yml`).

**Consola (con tu `gh`, que sí tiene permisos de administración):**
```bash
R=repos/gisgeoai/academia-valuacion-catastral
gh api -X PUT $R/private-vulnerability-reporting
gh api -X PUT $R/vulnerability-alerts            # Dependabot alerts
gh api -X PUT $R/automated-security-fixes        # Dependabot security updates
echo '{"security_and_analysis":{"secret_scanning":{"status":"enabled"},"secret_scanning_push_protection":{"status":"enabled"}}}' \
  | gh api -X PATCH $R --input -
echo '{"required_status_checks":null,"enforce_admins":false,"required_pull_request_reviews":null,"restrictions":null,"allow_force_pushes":false,"allow_deletions":false}' \
  | gh api -X PUT $R/branches/main/protection --input -
```
Verificar: `gh api $R --jq .security_and_analysis` y `gh api $R/branches/main/protection --jq .allow_force_pushes`.

Archivo `SECURITY.md` en la raíz: canal de reporte (`security@dominio` + reporte privado de GitHub), alcance y política de datos.

## 4. Dominio ✅
**Navegador:** `dash.cloudflare.com` → **Domain Registration** → **Register Domains** → buscar → comprar (el pago lo hace el titular).
- Criterios: corto, sin palabras que lo hagan parecer oficial (gob, nombres de dependencias), con una terminación que soporte el Registrar.
- Al comprarlo en Cloudflare, la zona DNS queda creada en la misma cuenta y no hay que cambiar *nameservers*.
- Después: **Domain Registration** → dominio → **Auto-renew: On**; el bloqueo de transferencia queda activo por defecto (verificar).

## 5. Seguridad en Cloudflare ✅ (excepto 2FA y HSTS, que activa el mantenedor)
Todo en `dash.cloudflare.com` → seleccionar la cuenta → **catastroabierto.org**. El menú puede cambiar de nombre; busca la opción con el buscador del panel si no la encuentras.

| # | Qué | Clics | Valor |
| --- | --- | --- | --- |
| 5.1 | 2FA en la cuenta | Ícono de perfil → **My Profile** → **Authentication** → **Two-Factor Authentication** / Security keys | Activado (llave o app); guardar los códigos de respaldo fuera de la computadora |
| 5.2 | DNSSEC | **DNS** → **Settings** → **DNSSEC** → **Enable DNSSEC** | Activo (con el Registrar de Cloudflare se publica solo) · ✅ 3 dic 2026 (DS publicado: key tag 2371, algoritmo 13, digest 2) |
| 5.3 | SSL/TLS | **SSL/TLS** → **Overview** → **Configure** → **Full (Strict)** → **Save** | Full (strict) · ✅ 3 dic 2026 |
| 5.4 | HTTPS obligatorio | **SSL/TLS** → **Edge Certificates** → **Always Use HTTPS** | On · ✅ 3 dic 2026 |
| 5.5 | TLS mínimo | misma página → **Minimum TLS Version** | TLS 1.2 · **TLS 1.3**: On · ✅ 3 dic 2026 |
| 5.6 | Bot Fight Mode | **Security** → **Settings** (grupo *Bot traffic*) → **Bot fight mode** | On · ✅ 3 dic 2026 (ya venía encendido) |
| 5.7 | Bots de IA | misma sección → **AI Crawler and Agent access policies** (antes *Block AI bots*) | *Training*: **Block** · *Search* y *Agents*: Allow · **Bot Preference Sync**: On · ✅ 3 dic 2026 |
| 5.8 | WAF gratuito | **Security** → **Settings** (grupo *Bot traffic*) → **Cloudflare managed ruleset** (antes **Security** → **WAF** → *Managed rules*) | Activo por defecto · ✅ 3 dic 2026 («Always active») |
| 5.9 | Rate limiting | **Security** → **WAF** → *Rate limiting rules* | Reservada (1 regla gratis) para `/api/*` o formularios |
| 5.10 | HSTS | **SSL/TLS** → **Edge Certificates** → **HSTS** | ⏳ Solo cuando todo el sitio cargue por HTTPS; empezar con max-age corto |

### Registro de ejecución en el panel (catastroabierto.org)
Lo que se vio y se pulsó, en orden. Sirve para repetirlo en otro dominio y para saber qué cambió y cuándo.

| Fecha | Paso | Quién | Ruta real de clics (panel de dic 2026) | Qué se vio | Resultado |
| --- | --- | --- | --- | --- | --- |
| 2026-12-03 | Acceso | Mantenedor | `dash.cloudflare.com` → iniciar sesión (contraseña y 2FA las teclea el mantenedor) → **Domains** → **catastroabierto.org** | Menú lateral: Overview, DNS, Email, SSL/TLS, Security, AI Crawl Control… | Zona abierta (plan Free) |
| 2026-12-03 | 5.2 DNSSEC | Mantenedor | **DNS** → **Settings** → tarjeta **DNSSEC** | *"DNSSEC is pending while we automatically add the DS record on your domain"* y un botón rojo **Cancel Setup** | Ya estaba activado. **No pulsar Cancel Setup** (lo desactiva). Verificar después con `dig DS catastroabierto.org +short` hasta que aparezca el registro DS. **El mismo día apareció** (key tag 2371, algoritmo 13 = ECDSA P-256, digest 2 = SHA-256), unos 20 minutos después |
| 2026-12-03 | 5.3 SSL/TLS | Mantenedor | **SSL/TLS** → **Overview** → **Configure** → elegir **Full (Strict)** → **Save** | El modo por defecto era **Automatic SSL/TLS** («Currently running: Full»), que no valida el certificado del origen | *Current encryption mode: Full (strict)* |
| 2026-12-03 | 5.4 y 5.5 | Mantenedor | **SSL/TLS** → **Edge Certificates** → interruptor **Always Use HTTPS** → On · selector **Minimum TLS Version** → **TLS 1.2** | Estado inicial: Always Use HTTPS apagado, TLS mínimo **1.0 (default)**, TLS 1.3 y Opportunistic Encryption ya encendidos, HSTS sin activar | Aplicado (confirmado por el mantenedor). Se comprueba con `curl` cuando el sitio exista (§9 y §11). HSTS sigue sin activar a propósito (5.10) |
| 2026-12-03 | 5.6 y 5.8 | Mantenedor | **Security** → **Settings** → grupo **Bot traffic** | *Bot fight mode*: **On** (ya venía encendido) · *Cloudflare managed ruleset*: **Always active** · *AI Labyrinth (Beta)*: apagado · *Email Address Obfuscation*: encendido | Sin cambios: ya cumplían la línea base |
| 2026-12-03 | 5.7 Bots de IA | Mantenedor | **Security** → **Settings** → **Bot traffic** → clic en **AI Crawler and Agent access policies** (o ⚙ 4) → *Training*: **Block** → **Enable Bot Preference Sync**: On → **Save** | El panel separa por categoría: *Search*, *Training*, *Agents* y *Personal Agents* (Claude, OpenAI, Gemini, Meta); todas venían en **Allow**. Opciones de *Training*: Block · Block on pages with ads · Disallow · Allow | Se bloquea solo el **entrenamiento** (Block = corte en el borde; Disallow solo avisa en `robots.txt`). *Search* y *Agents* quedan en Allow: buscadores y asistentes que actúan a nombre de una persona. Verificar `robots.txt` cuando exista el sitio (§11) |
| 2026-12-03 | AI Labyrinth (Beta) | Mantenedor | **Security** → **Settings** → **Bot traffic** → interruptor **AI Labyrinth** → Off | Se encendió por accidente al buscar «AI» en el filtro de ajustes | Apagado de nuevo. Fuera de la línea base: está en beta e inserta enlaces ocultos en el HTML; se evaluará cuando el sitio sea estable |

**Consola (API de Cloudflare):** crea un token en **My Profile → API Tokens → Create Token** con permisos *Zone Settings: Edit*, *DNS: Edit*, *Bot Management: Edit* y *Email Routing Rules: Edit*, limitado a la zona. Guárdalo solo en una variable de entorno, nunca en el repo.
```bash
export CF_API_TOKEN=...            # no lo escribas en archivos versionados
Z=$(curl -s -H "Authorization: Bearer $CF_API_TOKEN" "https://api.cloudflare.com/client/v4/zones?name=catastroabierto.org" | jq -r '.result[0].id')
cf(){ curl -s -X "$1" -H "Authorization: Bearer $CF_API_TOKEN" -H "Content-Type: application/json" "https://api.cloudflare.com/client/v4/zones/$Z/$2" ${3:+--data "$3"} | jq '.success'; }
cf PATCH settings/ssl '{"value":"strict"}'
cf PATCH settings/always_use_https '{"value":"on"}'
cf PATCH settings/min_tls_version '{"value":"1.2"}'
cf PATCH settings/tls_1_3 '{"value":"on"}'
cf PATCH dnssec '{"status":"active"}'
cf PUT bot_management '{"fight_mode":true,"ai_bots_protection":"block"}'
```
> Verifica los nombres de los endpoints en la documentación de la API de Cloudflare antes de usarlos en otro proyecto; el panel es la referencia si algo cambia.

## 6. Email Routing ✅
Correos públicos del proyecto sin exponer el buzón personal.

**Navegador:** zona → **Email** → **Email Routing** →
> **Panel de dic 2026:** Email Routing se movió al nivel de cuenta: menú lateral **Compute** → **Email Service** → **Email Routing** → **Onboard Domain** → *Zone*: el dominio → **Continue** → *Verify and activate*.

1. **Get started / Enable Email Routing** (hoy **Onboard Domain**) → acepta que Cloudflare agregue los registros **MX** y **SPF** (TXT) en DNS.
2. **Destination addresses** → **Add destination address** → tu buzón real → Cloudflare manda un correo de verificación → abre el enlace (lo haces tú).
3. **Routing rules** → **Create address**:
   - `security@catastroabierto.org` → *Send to an email* → buzón verificado.
   - `contacto@catastroabierto.org` → igual.
4. **Catch-all**: dejarlo desactivado (o en *Drop*) para no recibir spam a direcciones inventadas.
5. Prueba: manda un correo a `security@catastroabierto.org` desde otra cuenta y confirma que llega.

### Registro de ejecución (catastroabierto.org)
| Fecha | Paso | Quién | Ruta real de clics (panel de dic 2026) | Qué se vio | Resultado |
| --- | --- | --- | --- | --- | --- |
| 2026-12-03 | Activar | Mantenedor | **Compute** → **Email Service** → **Email Routing** → **Onboard Domain** → *Zone*: `catastroabierto.org` → **Continue** → aceptar registros | 3 × MX `route1/2/3.mx.cloudflare.net` (prioridad 76, 88, 98), TXT DKIM en `cf2024-1._domainkey`, TXT SPF `v=spf1 include:_spf.mx.cloudflare.net ~all`; los MX y DKIM aparecen *Locked* | Activado. Ningún registro A/AAAA/CNAME: el sitio no se toca. **No pulsar Unlock**. Verificado con `dig`/`Resolve-DnsName` (MX, SPF y DKIM públicos) |
| 2026-12-03 | Destino | Mantenedor | **Email Routing** → **Destination addresses** → escribir el buzón → **Add address** → abrir el correo de verificación | Estado **Verified** | Buzón del mantenedor verificado (no se escribe en el repo) |
| 2026-12-03 | Direcciones | Mantenedor | **Routing rules** → **Create routing rule** → *Email pattern*: `security` @ dominio → *Action*: **Send to an email** → *Destination*: buzón verificado → **Save** · repetir con `contacto` | Lista: `security@` y `contacto@` **Active**; **Catch-all**: *Drop*, **Disabled** | Listo; sin reglas extra |
| 2026-12-03 | Prueba | Mantenedor | Desde otra cuenta: un correo a `security@` y otro a `contacto@` | Llegaron los dos, en **Spam** | Entrega ✅. Para Spam ver §12 |

**Consola (API):**
```bash
A=$(wrangler whoami 2>/dev/null | grep -oE '[0-9a-f]{32}' | head -1)   # Account ID
curl -s -X POST -H "Authorization: Bearer $CF_API_TOKEN" "https://api.cloudflare.com/client/v4/zones/$Z/email/routing/enable" | jq .success
curl -s -X POST -H "Authorization: Bearer $CF_API_TOKEN" -H "Content-Type: application/json" \
  "https://api.cloudflare.com/client/v4/accounts/$A/email/routing/addresses" --data '{"email":"TU_BUZON"}' | jq .success
for a in security contacto; do
curl -s -X POST -H "Authorization: Bearer $CF_API_TOKEN" -H "Content-Type: application/json" \
  "https://api.cloudflare.com/client/v4/zones/$Z/email/routing/rules" \
  --data "{\"name\":\"$a\",\"enabled\":true,\"matchers\":[{\"type\":\"literal\",\"field\":\"to\",\"value\":\"$a@catastroabierto.org\"}],\"actions\":[{\"type\":\"forward\",\"value\":[\"TU_BUZON\"]}]}" | jq .success
done
```

## 7. Esqueleto del sitio ✅ (4 dic 2026, rama `feat/scaffold`)
```bash
cd ~ && gh repo clone gisgeoai/academia-valuacion-catastral && cd academia-valuacion-catastral
mkdir -p apps packages
npm create astro@latest apps/web -- --template minimal --install --no-git --skip-houston --yes
(cd apps/web && npx astro add react --yes && npm run build && ls dist)
```
- `--no-git`: no crear un repo dentro del repo.
- `npm run build` genera `apps/web/dist`, la carpeta que publica Pages.
- Agregar `apps/web/public/_headers` (encabezados de seguridad) y `apps/web/public/.well-known/security.txt`.

**Lo que se hizo en este proyecto (4 dic 2026):**
| Pieza | Archivo | Nota |
| --- | --- | --- |
| Node 22 | `nvm install 22 && nvm alias default 22` | Astro 7 pide Node ≥ 22.23.4 (`engines` en `apps/web/package.json`) |
| Sitio | `apps/web` (Astro 7 + `@astrojs/react`) | Página «próximamente» en es-MX con el aviso de uso educativo |
| CSS sin estilos en línea | `astro.config.mjs` → `build.inlineStylesheets: 'never'` | Permite un CSP con `style-src 'self'` |
| Encabezados | `apps/web/public/_headers` | CSP estricto (`'self'`, `frame-ancestors 'none'`), `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`, COOP |
| security.txt | `apps/web/public/.well-known/security.txt` | RFC 9116; vence el 4 dic 2027 (renovar antes) |
| Motor | `packages/motor-valuacion` (TypeScript + Vitest) | `areaRectangular(frente, fondo)`; rechaza ≤ 0, NaN e infinito; caso de control 7 × 15 = 105. Escrito con TDD: 9 pruebas en rojo → verde |
| CI | `.github/workflows/ci.yml` | Dos trabajos: pruebas y tipos del motor; build del sitio y revisión de que `_headers` y `security.txt` se publiquen. Permisos de solo lectura |
| Dependabot | `.github/dependabot.yml` | npm (sitio y motor) y GitHub Actions, semanal |

> **Pendiente para cuando haya islas de React:** Astro inserta scripts en línea para hidratarlas; habrá que ajustar el CSP (hashes) o usar el soporte de CSP de Astro. Responsable: sebas-seguridad.

**Problema encontrado:** `npx astro check` pide instalar `@astrojs/check` de forma interactiva; se omitió por ahora (agregarlo como dependencia de desarrollo cuando haya más páginas).

## 8. Cloudflare Pages ✅ (4 dic 2026)
Integración con GitHub: despliegue en cada push a `main` y preview por PR.

1. **Workers & Pages** → **Create** (asistente «Create an app»). Ese asistente crea un **Worker**: no usar **Continue with GitHub**. Al pie: «Need to use the legacy Pages workflow? **Continue to Pages**» → **Import an existing Git repository**.
2. La app de Cloudflare en GitHub, limitada a este repo: github.com → Settings → Applications → **Cloudflare Workers and Pages** → Configure → **Only select repositories**.
3. Configuración:

| Campo | Valor |
| --- | --- |
| Project name | `academia-valuacion-catastral` → `academia-valuacion-catastral.pages.dev` |
| Production branch | `main` |
| Framework preset | Astro |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | `apps/web` |
| Variable de entorno | `NODE_VERSION` = `22.23.4` (versión de parche exacta) |

4. **Save and Deploy**. En el log del primer build: `nodejs@22.23.4, npm@10.9.9`, `npm clean-install`, «Parsed 2 valid header rules», 6 archivos publicados.

**Previews:** cada PR recibe una URL `<rama>.academia-valuacion-catastral.pages.dev`, **pública** por defecto. Si algún día una rama contiene algo que no deba verse, protegerlas con Cloudflare Access. Pages ya envía `X-Robots-Tag: noindex` en las previews, y `_headers` lo agrega a todo `*.pages.dev`.

**404 real:** sin `404.html` en la raíz, Pages sirve `index.html` con 200 para cualquier ruta inexistente (modo SPA). `src/pages/404.astro` lo evita ([documentación](https://developers.cloudflare.com/pages/configuration/serving-pages/)).

## 9. Dominio propio en Pages ✅ (4 dic 2026)
1. Proyecto de Pages → **Custom domains** → **Set up a custom domain** → `catastroabierto.org` → **Activate domain**. Como la zona está en la misma cuenta, Cloudflare crea el `CNAME` del apex hacia `academia-valuacion-catastral.pages.dev` (proxied) y emite el certificado (Let's Encrypt).
2. **`www` → apex con Bulk Redirects** (no agregar `www` como dominio de Pages: crearía una segunda copia del sitio):
   - DNS: `A` `www` → `192.0.2.1`, **Proxied** (dirección reservada para documentación; solo sirve para que el proxy reciba la petición).
   - Panel de la cuenta → **Bulk Redirects** → lista `redirects_www`: `www.catastroabierto.org` → `https://catastroabierto.org`, **301**, con *Preserve query string*, *Subpath matching*, *Preserve path suffix* e *Include subdomains*.
   - Regla `www a dominio principal` con esa lista → **Save and Deploy**.

**Verificación (4 dic 2026):**

| Prueba | Resultado |
| --- | --- |
| `https://catastroabierto.org/` | 200, encabezados de `_headers` |
| `/no-existe-xyz` | 404 |
| `/robots.txt`, `/.well-known/security.txt` | 200 `text/plain` |
| `http://catastroabierto.org/` | 301 a https |
| `https://www.catastroabierto.org/algo?x=1` | 301 → `https://catastroabierto.org/algo?x=1` |
| `*.pages.dev` | igual que el apex, más `x-robots-tag: noindex` |
| Certificados | apex: Let's Encrypt, SAN `catastroabierto.org` y `*.catastroabierto.org`; pages.dev: Google Trust Services |

**robots.txt administrado:** la zona tiene activo el *robots.txt* administrado de Cloudflare: antepone *Content-Signal* (`search=yes, ai-train=no`) y bloquea los rastreadores de entrenamiento de IA antes de nuestro `robots.txt`. En `*.pages.dev` se ve solo el nuestro. Decisión pendiente del mantenedor: conservarlo o apagarlo.

## 10. CI y protección de rama ⏳
1. `.github/workflows/ci.yml`: instalar, lint, pruebas y build en cada push y PR.
2. Después del primer CI en verde: editar la regla de `main` (§3) para exigir PR y status checks.
3. Activar CodeQL (§3.6).

## 11. Verificación final ⏳
| Comprobación | Cómo |
| --- | --- |
| Sitio por HTTPS y redirección desde HTTP | `curl -sI http://catastroabierto.org` → 301 a https |
| Encabezados de seguridad | securityheaders.com y Mozilla Observatory: calificación A |
| DNSSEC | `dig +dnssec catastroabierto.org` o dnssec-analyzer.verisignlabs.com |
| Correo | Mandar prueba a `security@` y `contacto@` |
| Bots | **Security → Events**: ver desafíos de Bot Fight Mode |
| Accesibilidad | Playwright + axe; Lighthouse ≥ 90 |
| Auditoría | skill `security-audit` antes de anunciar el sitio |

## 12. Problemas que encontramos y cómo se resolvieron
| Problema | Causa | Solución |
| --- | --- | --- |
| La app de GitHub no veía el repo | La sesión estaba ligada a otra cuenta de GitHub | Instalar la app / reconectar GitHub con la cuenta correcta |
| `push declined due to email privacy restrictions` | Commit con el correo personal y privacidad activada | Commitear con `ID+usuario@users.noreply.github.com` (§1) |
| Correo de autor mal formado en un commit | Se usó la salida de un comando que falló al armar el correo | Validar que el ID sea numérico antes de usarlo; reescribir el commit (`--amend --reset-author`) y *force push* **antes** de proteger `main` |
| No se pudo hacer *force push* después | Regla de `main` sin force push (§3) | Es lo esperado: corregir con un commit nuevo |
| El panel muestra **Automatic SSL/TLS (recommended)** en lugar de los modos de la guía | Cloudflare activa por defecto el modo automático, que escanea el origen y hoy aplicaba *Full* (sin validar certificado) | **SSL/TLS** → **Overview** → **Configure** → elegir **Full (Strict)** explícitamente → **Save** |
| Un interruptor cambió solo al usar el buscador de **Security → Settings** | Al filtrar por texto, un clic de más activó *AI Labyrinth* | Revisar la captura de toda la sección antes de salir y revertir lo que no estaba en el plan |
| DNSSEC aparece «pending» con un botón **Cancel Setup** | Con Cloudflare Registrar el DS se publica solo y tarda en propagarse | Esperar; no cancelar. Verificar con `dig DS dominio +short` |
| Los correos reenviados por Email Routing llegan a **Spam** en Gmail | Dominio recién creado y sin reputación; el reenvío cambia el servidor que entrega el mensaje | En Gmail: abrir el mensaje → **No es spam**. Crear un filtro: buscar `to:(@catastroabierto.org)` → **Crear filtro** → **Nunca enviar a spam**. Si persiste, revisar **Mostrar original** (resultados SPF, DKIM, ARC) |
| «Create an app» lleva a configurar un Worker (`npx wrangler deploy`) | El asistente nuevo crea Workers; Pages quedó como «legacy Pages workflow» | Enlace **Continue to Pages** al pie del primer paso |
| Toda ruta inexistente respondía 200 con la portada | Sin `404.html`, Pages usa el modo SPA | `src/pages/404.astro` (PR #12) |
| `www` no respondía tras crear el registro | El resolvedor local guardó la respuesta negativa anterior | Probar con `curl --resolve` hacia la IP que da `1.1.1.1`, o esperar a que caduque la caché |
| `curl` en PowerShell: `CRYPT_E_REVOCATION_OFFLINE` | schannel de Windows no alcanzó el servidor de revocación | Probar desde Ubuntu, o `curl --ssl-no-revoke` solo para diagnóstico |
| PDF grande no se importa en NotebookLM | Tamaño y estructura interna dañada | Dividir y reparar con `qpdf` + `pypdf` en partes de < 100 págs. |
