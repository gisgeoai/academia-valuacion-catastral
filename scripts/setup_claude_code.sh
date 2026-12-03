#!/usr/bin/env bash
# Instala las skills, plugins y MCP del proyecto en Claude Code (correr en WSL Ubuntu).
# Requisitos: Node.js >= 22.20 (lo pide el CLI de skills), git y Claude Code instalado.
set -euo pipefail

node -v
echo "== Skills con el CLI 'skills' (globales, para Claude Code) =="
npx -y skills add https://github.com/cloudflare/security-audit-skill --skill security-audit -a claude-code -g
npx -y skills add https://github.com/Leonxlnx/taste-skill --skill design-taste-frontend -a claude-code -g
npx -y skills add pbakaus/impeccable --skill impeccable -a claude-code -g
npx -y skills add https://github.com/vercel-labs/agent-skills --skill web-design-guidelines -a claude-code -g
npx -y skills add tt-a1i/archify --skill archify -a claude-code -g

echo "== ub-mode (Uncle Bob): copia directa del SKILL.md =="
mkdir -p ~/.claude/skills/ub-mode
curl -fsSL https://raw.githubusercontent.com/unclebob/ub-mode/master/SKILL.md -o ~/.claude/skills/ub-mode/SKILL.md

echo "== Plugins (marketplaces) =="
claude plugin marketplace add JuliusBrussee/caveman && claude plugin install caveman@caveman
claude plugin marketplace add obra/superpowers-marketplace && claude plugin install superpowers@superpowers-marketplace
claude plugin install claude-code-setup@claude-plugins-official
claude plugin install frontend-design@claude-plugins-official || echo "frontend-design: búscalo en /plugin > Discover"

echo "== Playwright MCP (Microsoft) =="
claude mcp add playwright -- npx @playwright/mcp@latest

echo "== awesome-design-md (referencias para DESIGN.md) =="
mkdir -p ~/design-refs && cd ~/design-refs
[ -d awesome-design-md ] || git clone --depth 1 https://github.com/VoltAgent/awesome-design-md.git
ls awesome-design-md
echo "Elige 5 referencias y cópialas a docs/design-refs/ del repo."

echo "== Verificación =="
ls ~/.claude/skills
claude plugin list || true
claude mcp list || true
