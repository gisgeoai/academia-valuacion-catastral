# CLAUDE.md · academia-valuacion-catastral

Work language with the user: Spanish. Code, commits and README: English.

## Non-negotiable rules
1. **No institutional data** (internal government systems, real cadastral keys, owner data) anywhere in this repo or in prompts. Only public regulations and synthetic data.
2. **Values are computed only by deterministic, tested code** (`packages/motor-valuacion`). Never let an LLM produce a cadastral value, area or factor.
3. Every formula or factor cites its source (Manual Catastral section and date). Appraiser-judgment topics are labeled "criterio".
4. No secrets in code: `.env` (git-ignored) and GitHub/Cloudflare secrets.
5. Small commits: `feat:`, `fix:`, `docs:`, `chore:`, `test:`.
6. Explain each technical step briefly; when a task is practice, let the maintainer write the Python/TS and then review it.
7. **No personal names or emails** in files, commits or metadata. Commit as `gisgeoai` with the GitHub noreply address.
8. Accessibility WCAG 2.2 AA; e2e + a11y tests with Playwright before merging UI.

## Read first
- @docs/PLAN.md
- @data-pipeline/protocolo_validacion.md
- DESIGN.md (pending, phase 0)

## Skills to use
superpowers (plan/TDD), ub-mode (domain + engine), taste-skill + frontend-design (UI), impeccable + web-design-guidelines (UI review), Playwright MCP (e2e), archify (diagrams), security-audit (before each public release). Do not use caveman when writing lesson content.
