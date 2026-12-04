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
- [ ] HSTS (activar después de confirmar que todo el sitio carga por HTTPS; empezar con max-age corto)

## 4. Encabezados del sitio (`apps/web/public/_headers`)
`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `frame-ancestors 'none'` (vía CSP). Más `/.well-known/security.txt`.
- [x] Archivos creados (4 dic 2026, rama `feat/scaffold`); el CI comprueba que se publiquen
- [ ] Verificar en producción con `curl -sI` y securityheaders.com (T4/T5)
- [ ] Renovar `security.txt` antes del 4 dic 2027 (campo `Expires`)

## 5. Repositorio (GitHub)
- [x] Secret scanning + push protection (3 dic 2026)
- [x] Private vulnerability reporting (3 dic 2026)
- [x] Dependency graph, Dependabot alerts, alertas de malware y security updates agrupadas (3 dic 2026)
- [ ] CodeQL (code scanning) para TypeScript y Python — activar cuando exista código
- [x] Protección de `main`: sin force push ni borrado (3 dic 2026)
- [ ] Protección de `main`: PR obligatorio y CI en verde — activar cuando exista `ci.yml`

## 6. Rutina
- Semanal: Security → Events en Cloudflare; alertas de Dependabot.
- Antes de cada release pública: skill `security-audit` + revisión de encabezados (securityheaders.com / Mozilla Observatory).
