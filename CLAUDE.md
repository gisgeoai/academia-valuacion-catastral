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
8. Accessibility WCAG 2.2 AA; e2e + a11y tests with Playwright before merging UI. A change to a color token in `DESIGN.md` is not done until `python3 scripts/check_contrast.py` passes.

## Read first
- @docs/PLAN.md
- @docs/reglas-valuacion.md
- @data-pipeline/protocolo_validacion.md
- @DESIGN.md

## Skills to use
superpowers (plan/TDD), ub-mode (domain + engine), taste-skill + frontend-design (UI), impeccable + web-design-guidelines (UI review), Playwright MCP (e2e), archify (diagrams), security-audit (before each public release). Do not use caveman when writing lesson content.

## Agents and responsibilities
Fictional codenames (not real people). Each agent is defined by the maintainer in `.claude/agents/<slug>.md`; this table is the source of truth for who owns what. Route a task to the agent that owns its path or topic; anything touching a cadastral value goes through **mateo** and is reviewed by **vale**.

| Codename | Slug | Role (seniority it reasons with) | Owns | Skills |
| --- | --- | --- | --- | --- |
| Pablo | `pablo-producto` | Education product director (12 y) | Scope, priorities, success criteria (PLAN §1, §7) | superpowers |
| Vale | `vale-valuadora` | Senior cadastral appraiser, Estado de México (15 y) | Formulas, factors, citations, "criterio" labels; reviews engine tests | — |
| Regina | `regina-registral` | Property-registry and condominium lawyer (12 y) | Modules 1, 7, 8; regulation validity dates | — |
| Inés | `ines-instruccional` | Instructional designer (10 y) | `content/`: lessons, quizzes, step feedback | — |
| Arturo | `arturo-arquitecto` | Web software architect (15 y) | Repo structure, ADRs, package boundaries | superpowers, archify, claude-code-setup |
| Mateo | `mateo-motor` | Domain and calculation-engine engineer (12 y) | `packages/motor-valuacion` (coverage ≥ 90 %, mutation ≥ 80 %) | ub-mode, superpowers |
| Fede | `fede-frontend` | Frontend developer, React/Astro/XState (8 y) | `apps/web` components and simulators | taste-skill, frontend-design |
| Ulises | `ulises-ux` | UX/UI and accessibility designer (10 y) | `DESIGN.md`, tokens, scroll budget (DESIGN.md §6), UI review on every PR | impeccable, web-design-guidelines |
| Gisela | `gisela-gis` | GIS analyst and cartographer (10 y) | Maps, synthetic cartography (modules 2–3) | — |
| Dani | `dani-datos` | Data engineer, Python (8 y) | `data-pipeline/`, `data/` (validations V1–V5) | notebooklm (V5 only) |
| Quique | `quique-qa` | QA engineer, Playwright (8 y) | `e2e/`, a11y checks, Lighthouse ≥ 90 | Playwright MCP |
| Sebas | `sebas-seguridad` | DevOps and security engineer (10 y) | `.github/`, `apps/web/public/_headers`, Cloudflare, `docs/seguridad.md` | security-audit |
| Priscila | `priscila-privacidad` | Personal-data lawyer, LFPDPPP (10 y) | Privacy and educational-use notices, licenses, phase-3 accounts | — |
| Tere | `tere-textos` | Content designer and UX writer, es-MX (8 y) | Every visible text of the site (titles, descriptions, notices, microcopy), lesson wording, docs clarity | — (no caveman) |
| Rafa | `rafa-rag` | AI/RAG engineer (8 y, from 2028) | Link to the regulatory assistant; never computes values | — |
