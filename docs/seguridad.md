# Línea base de seguridad · catastroabierto.org
**v0.1 · 3 dic 2026** · Plan gratuito de Cloudflare + GitHub (repo público)

## 1. Cuenta y dominio (Cloudflare)
- [ ] Autenticación de dos factores en la cuenta de Cloudflare (llave de seguridad o app de autenticación)
- [ ] DNSSEC activado (DNS → Settings)
- [ ] Bloqueo de transferencia del dominio y renovación automática (Domain Registration)
- [ ] Email Routing: `security@` y `contacto@catastroabierto.org` reenvían al buzón del mantenedor (nunca se publica el correo personal)

## 2. Tráfico (Security)
- [ ] Bot Fight Mode activado
- [ ] Bloqueo de bots de IA (scrapers) activado
- [ ] Free Managed Ruleset activo (viene por defecto)
- [ ] Protección DDoS (automática)
- [ ] Rate limiting (1 regla en plan gratuito): reservada para `/api/*` o formularios cuando existan
- [ ] Turnstile en todo formulario

## 3. Cifrado (SSL/TLS)
- [ ] Modo Full (strict)
- [ ] Always Use HTTPS
- [ ] TLS mínimo 1.2; TLS 1.3 activado
- [ ] HSTS (activar después de confirmar que todo el sitio carga por HTTPS; empezar con max-age corto)

## 4. Encabezados del sitio (`apps/web/public/_headers`)
`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `frame-ancestors 'none'` (vía CSP). Más `/.well-known/security.txt`.

## 5. Repositorio (GitHub)
- [ ] Secret scanning + push protection
- [ ] Private vulnerability reporting
- [ ] Dependabot alerts y security updates
- [ ] CodeQL (code scanning) para TypeScript y Python
- [ ] Protección de `main`: PR obligatorio, CI en verde, sin force push

## 6. Rutina
- Semanal: Security → Events en Cloudflare; alertas de Dependabot.
- Antes de cada release pública: skill `security-audit` + revisión de encabezados (securityheaders.com / Mozilla Observatory).
