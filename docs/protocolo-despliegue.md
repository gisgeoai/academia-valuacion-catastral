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

## 5. Seguridad en Cloudflare ⏳
Todo en `dash.cloudflare.com` → seleccionar la cuenta → **catastroabierto.org**. El menú puede cambiar de nombre; busca la opción con el buscador del panel si no la encuentras.

| # | Qué | Clics | Valor |
| --- | --- | --- | --- |
| 5.1 | 2FA en la cuenta | Ícono de perfil → **My Profile** → **Authentication** → **Two-Factor Authentication** / Security keys | Activado (llave o app); guardar los códigos de respaldo fuera de la computadora |
| 5.2 | DNSSEC | **DNS** → **Settings** → **DNSSEC** → **Enable DNSSEC** | Activo (con el Registrar de Cloudflare se publica solo) |
| 5.3 | SSL/TLS | **SSL/TLS** → **Overview** → **Full (strict)** | Full (strict) |
| 5.4 | HTTPS obligatorio | **SSL/TLS** → **Edge Certificates** → **Always Use HTTPS** | On |
| 5.5 | TLS mínimo | misma página → **Minimum TLS Version** | TLS 1.2 · **TLS 1.3**: On |
| 5.6 | Bot Fight Mode | **Security** → **Settings** (filtro *Bot traffic*) → **Bot fight mode** | On |
| 5.7 | Bots de IA | misma sección → **Block AI bots** | Bloquear en todas las páginas |
| 5.8 | WAF gratuito | **Security** → **WAF** → *Managed rules* | Free Managed Ruleset activo (por defecto) |
| 5.9 | Rate limiting | **Security** → **WAF** → *Rate limiting rules* | Reservada (1 regla gratis) para `/api/*` o formularios |
| 5.10 | HSTS | **SSL/TLS** → **Edge Certificates** → **HSTS** | ⏳ Solo cuando todo el sitio cargue por HTTPS; empezar con max-age corto |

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

## 6. Email Routing ⏳
Correos públicos del proyecto sin exponer el buzón personal.

**Navegador:** zona → **Email** → **Email Routing** →
1. **Get started / Enable Email Routing** → acepta que Cloudflare agregue los registros **MX** y **SPF** (TXT) en DNS.
2. **Destination addresses** → **Add destination address** → tu buzón real → Cloudflare manda un correo de verificación → abre el enlace (lo haces tú).
3. **Routing rules** → **Create address**:
   - `security@catastroabierto.org` → *Send to an email* → buzón verificado.
   - `contacto@catastroabierto.org` → igual.
4. **Catch-all**: dejarlo desactivado (o en *Drop*) para no recibir spam a direcciones inventadas.
5. Prueba: manda un correo a `security@catastroabierto.org` desde otra cuenta y confirma que llega.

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

## 7. Esqueleto del sitio ⏳
```bash
cd ~ && gh repo clone gisgeoai/academia-valuacion-catastral && cd academia-valuacion-catastral
mkdir -p apps packages
npm create astro@latest apps/web -- --template minimal --install --no-git --skip-houston --yes
(cd apps/web && npx astro add react --yes && npm run build && ls dist)
```
- `--no-git`: no crear un repo dentro del repo.
- `npm run build` genera `apps/web/dist`, la carpeta que publica Pages.
- Agregar `apps/web/public/_headers` (encabezados de seguridad) y `apps/web/public/.well-known/security.txt`.

## 8. Cloudflare Pages ⏳
**Opción A · Despliegue directo (prueba rápida):**
```bash
wrangler pages project create academia-valuacion-catastral --production-branch main
wrangler pages deploy apps/web/dist --project-name academia-valuacion-catastral
```
Devuelve una URL `*.pages.dev` para comprobar.

**Opción B · Integración con GitHub (recomendada, despliegue en cada push y preview por PR):**
**Workers & Pages** → **Create** → **Pages** → **Connect to Git** → autoriza la app de Cloudflare solo para el repo → elige el repo →
- Production branch: `main`
- Framework preset: **Astro**
- Build command: `npm run build` · Build output: `dist` · Root directory: `apps/web`
- Variable de entorno `NODE_VERSION` = `22`
→ **Save and Deploy**.

## 9. Dominio propio en Pages ⏳
Proyecto de Pages → **Custom domains** → **Set up a custom domain** → `catastroabierto.org` → **Activate domain** (como la zona está en la misma cuenta, Cloudflare crea el CNAME solo). Repetir con `www.catastroabierto.org` y redirigirlo al dominio raíz (**Rules → Redirect Rules**).
Verificar: `curl -sI https://catastroabierto.org | head -5` → `HTTP/2 200` y `server: cloudflare`.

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
| PDF grande no se importa en NotebookLM | Tamaño y estructura interna dañada | Dividir y reparar con `qpdf` + `pypdf` en partes de < 100 págs. |
