#!/usr/bin/env bash
# Instala las skills, plugins y MCP del proyecto en Claude Code (correr en WSL Ubuntu).
# Requisitos: Node.js >= 22.20 (lo pide el CLI de skills), git y Claude Code instalado.
set -euo pipefail

node -v
echo "== Skills con el CLI 'skills' (globales, para Claude Code) =="
npx -y skills add https://github.com/cloudflare/security-audit-skill --skill security-audit -a claude-code -g

echo "== impeccable, fijado al commit revisado (solo la skill; sus hooks NO se activan) =="
IMPECCABLE_COMMIT=c68ec86a0140088ade5e7317ba49b520f8e31f74
tmp=$(mktemp -d)
git clone -q https://github.com/pbakaus/impeccable.git "$tmp/impeccable"
git -C "$tmp/impeccable" checkout -q "$IMPECCABLE_COMMIT"
rm -rf ~/.claude/skills/impeccable
cp -r "$tmp/impeccable/.claude/skills/impeccable" ~/.claude/skills/impeccable
rm -rf "$tmp"
# Descarga el motor de impeccable y lo verifica contra engine-checksums.txt (sha256).
~/.claude/skills/impeccable/scripts/impeccable engine-probe

echo "== ub-mode (Uncle Bob): copia directa del SKILL.md =="
mkdir -p ~/.claude/skills/ub-mode
curl -fsSL https://raw.githubusercontent.com/unclebob/ub-mode/master/SKILL.md -o ~/.claude/skills/ub-mode/SKILL.md

echo "== Plugins (marketplaces) =="
claude plugin marketplace add obra/superpowers-marketplace && claude plugin install superpowers@superpowers-marketplace
claude plugin install frontend-design@claude-plugins-official || echo "frontend-design: búscalo en /plugin > Discover"

echo "== Playwright MCP (Microsoft): lo declara .mcp.json del repo, fijado en 0.0.86 =="
# Claude Code pide aprobar el servidor la primera vez que abres el proyecto.
npx -y @playwright/mcp@0.0.86 install-browser chrome-for-testing

# Útiles pero NO instaladas (docs/agents.md, «Useful, not installed»): taste-skill,
# web-design-guidelines, archify, claude-code-setup, Lighthouse, GDAL/shapely/pyproj, PostGIS.
# Se instalan solo con la aprobación del mantenedor.

echo "== awesome-design-md (referencias para DESIGN.md) =="
mkdir -p ~/design-refs && cd ~/design-refs
[ -d awesome-design-md ] || git clone --depth 1 https://github.com/VoltAgent/awesome-design-md.git
ls awesome-design-md
echo "Elige 5 referencias y cópialas a docs/design-refs/ del repo."

echo "== Verificación =="
ls ~/.claude/skills
claude plugin list || true
claude mcp list || true
