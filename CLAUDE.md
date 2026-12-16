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

## Read when the task needs it
These documents are not imported: together they are about 34,000 tokens, and an import would load
them into every prompt and every subagent. Read the one the task touches, and only the sections it
needs, before changing anything in its area.

| Document | Read it before |
| --- | --- |
| `docs/PLAN.md` | Changing scope, phases, architecture or the screens of the plan |
| `docs/reglas-valuacion.md` | Any formula, factor, citation, "criterio" label or engine change |
| `data-pipeline/protocolo_validacion.md` | Any extraction, validation (V1–V5) or data load |
| `DESIGN.md` | Any visible change: colors, type, spacing, components, step states, accessibility |

## Token guards
Tools are off or listed by name only until a task needs them (`docs/agents.md`, «Token guards»).
If a task needs one that is off (Playwright MCP, superpowers), say which and why, and ask the
maintainer to turn it on; do not work around it.

## Skills and tools
Installed: superpowers (plan/TDD), ub-mode (domain + engine), frontend-design (UI), impeccable (UI critique and audit only), security-audit (before each public release), notebooklm (locate passages, never a source), Playwright MCP (project `.mcp.json`). Not installed but useful: listed per superagent in `docs/agents.md`; never install one without the maintainer's approval, recommend it with its reason instead. Do not use caveman when writing lesson content.

## Agents and responsibilities
Three **superagents** in `.claude/agents/` carry fifteen **role profiles** (fictional codenames, not real people). Each profile is a project skill, `.claude/skills/perfil-<slug>/SKILL.md`, with its scope and rules; the superagent loads the profile of the path or topic it touches. This table is the source of truth for who owns what.

- **`constructor`** writes code, content and tests everywhere except `data-pipeline/` and `data/`.
- **`revisor`** reviews and never edits (`disallowedTools: Edit, Write`).
- **`dani-datos`** owns `data-pipeline/` and `data/`, GIS data and the future RAG corpus.

**Working mode (since 16 Dec 2026): one session, one role at a time.** The main session plays each role itself: it loads the role's profile skill and follows its card in `docs/roles/<slug>.md` (level of intervention, working skills, guard mode, gate). A superagent runs only when the maintainer asks for it by name, never two at once. A review is a separate pass with no edits, from the diff (`docs/roles/README.md`).

A subagent cannot call another subagent: the main session routes reviews. Anything touching a cadastral value is built with **mateo** and reviewed with **vale**; UI is reviewed with **ulises** (in the main session, or by `constructor` and `revisor` when the maintainer asks for them).

| Codename | Slug | Role (seniority it reasons with) | Owns | Skills | Superagent |
| --- | --- | --- | --- | --- | --- |
| Pablo | `pablo-producto` | Education product director (12 y) | Scope, priorities, success criteria (PLAN §1, §7) | superpowers | constructor |
| Vale | `vale-valuadora` | Senior cadastral appraiser, Estado de México (15 y) | Formulas, factors, citations, "criterio" labels; reviews engine tests | — | revisor |
| Regina | `regina-registral` | Property-registry and condominium lawyer (12 y) | Modules 1, 7, 8; regulation validity dates | — | revisor |
| Inés | `ines-instruccional` | Instructional designer (10 y) | `content/`: lessons, quizzes, step feedback | — | constructor |
| Arturo | `arturo-arquitecto` | Web software architect (15 y) | Repo structure, ADRs, package boundaries | superpowers (archify, claude-code-setup: not installed) | constructor |
| Mateo | `mateo-motor` | Domain and calculation-engine engineer (12 y) | `packages/motor-valuacion` (coverage ≥ 90 %, mutation ≥ 80 %) | ub-mode, superpowers | constructor |
| Fede | `fede-frontend` | Frontend developer, React/Astro/XState (8 y) | `apps/web` components and simulators | frontend-design (taste-skill: not installed) | constructor |
| Ulises | `ulises-ux` | UX/UI and accessibility designer (10 y) | `DESIGN.md`, tokens, scroll budget (DESIGN.md §6), UI review on every PR | impeccable, frontend-design (web-design-guidelines: not installed) | revisor |
| Gisela | `gisela-gis` | GIS analyst and cartographer (10 y) | Maps, synthetic cartography (modules 2–3) | — | dani-datos |
| Dani | `dani-datos` | Data engineer, Python (8 y) | `data-pipeline/`, `data/` (validations V1–V5) | notebooklm (V5 only) | dani-datos |
| Quique | `quique-qa` | QA engineer, Playwright (8 y) | `e2e/`, a11y checks, Lighthouse ≥ 90 | Playwright MCP | constructor |
| Sebas | `sebas-seguridad` | DevOps and security engineer (10 y) | `.github/`, `apps/web/public/_headers`, Cloudflare, `docs/seguridad.md` | security-audit | constructor (build) · revisor (audit) |
| Priscila | `priscila-privacidad` | Personal-data lawyer, LFPDPPP (10 y) | Privacy and educational-use notices, licenses, phase-3 accounts | — | revisor |
| Tere | `tere-textos` | Content designer and UX writer, es-MX (8 y) | Every visible text of the site (titles, descriptions, notices, microcopy), lesson wording, docs clarity | — (no caveman) | constructor (write) · revisor (review) |
| Rafa | `rafa-rag` | AI/RAG engineer (8 y, from 2028) | Link to the regulatory assistant; never computes values | — | dani-datos |
