# Agents and responsibilities

This project is built by one maintainer working with [Claude Code](https://claude.com/claude-code).
The work is split among **three superagents** that carry **fifteen role profiles** with fictional
codenames. They are not people. Every change still goes through a pull request that the maintainer
reviews and merges, and every formula still needs review by a **certified appraiser** before it is
published (`docs/PLAN.md` section 8).

The table of owners in [`CLAUDE.md`](../CLAUDE.md) is the source of truth. Status as of
**16 Dec 2026**.

## Working mode: one session, one role at a time

Since 16 Dec 2026 the main session plays every role itself, one after the other, by loading the
role's profile skill. The superagents below stay defined but run only when the maintainer asks for
one by name, and never two at once: each one starts cold at about 16,000 tokens and does not see the
conversation. Each role has a **reference card** in [`docs/roles/`](roles/README.md) with its level
of intervention (owner, gate, decides, dormant), when it intervenes, the skills, tools and guard
mode it needs, what must be true before the work moves on, and whom it hands off to. Reviews keep
the builder and reviewer apart by rule: a review pass is announced, edits nothing and reads the diff.

## Why superagents

Until 9 Dec 2026 the plan was one subagent per role. Seven were defined, and in practice only the data
agent was called often: one agent per role split the work into parts that were rarely used. Since
14 Dec 2026:

- A **role profile** is a project skill, [`.claude/skills/perfil-<slug>/SKILL.md`](../.claude/skills/),
  with the scope, rules and hand-offs of that role. A skill enters the context only when it is
  needed, and the main session can use it too.
- A **superagent** is a subagent in [`.claude/agents/`](../.claude/agents/) that carries several
  profiles and loads the one for the path or topic it touches.
- The builder and the reviewer are **separate agents** on purpose: `revisor` has no Edit or Write
  tool, so whoever reviews a figure or a screen cannot change it. A subagent cannot call another
  subagent, so the main session routes each review. In the single-session mode the same
  separation is a rule of the review pass ([`docs/roles/README.md`](roles/README.md)).

## Superagents

| Superagent | Can edit | Profiles it carries | Typical work |
| --- | --- | --- | --- |
| [`constructor`](../.claude/agents/constructor.md) | Yes | fede, ines, tere, mateo, quique, sebas, arturo, pablo | Pages, simulators, lessons and wording, the engine, e2e tests, CI and dependencies, ADRs and migrations |
| [`revisor`](../.claude/agents/revisor.md) | **No** | vale, ulises, regina, priscila; tere and sebas in review mode | Valuation review, UI and accessibility review, validity of regulations, notices and licenses, security review |
| [`dani-datos`](../.claude/agents/dani-datos.md) | Yes | dani, gisela, rafa | Extraction and validation V1–V5, catalogs, database loads, synthetic data and cartography, the future RAG corpus |

Mandatory routes: a figure, formula or expected result goes `constructor` (mateo) → `revisor` (vale);
a UI change goes `constructor` (fede) → e2e and axe → `revisor` (ulises); visible wording goes
`constructor` (ines, tere), and to `revisor` (vale or priscila) when it carries a figure, a rule or a
legal meaning.

## Profiles

Each codename links to its reference card.

| Codename | Profile skill | Role | Owns | Superagent |
| --- | --- | --- | --- | --- |
| [Pablo](roles/pablo-producto.md) | `perfil-pablo-producto` | Education product director | Scope, priorities, success criteria | constructor |
| [Vale](roles/vale-valuadora.md) | `perfil-vale-valuadora` | Senior cadastral appraiser, State of Mexico | Formulas, factors, citations, "criterio" labels; reviews the engine tests. Never produces a value | revisor |
| [Regina](roles/regina-registral.md) | `perfil-regina-registral` | Property-registry and condominium lawyer | Modules 1, 7, 8; validity dates of the regulations | revisor |
| [Inés](roles/ines-instruccional.md) | `perfil-ines-instruccional` | Instructional designer | Lessons, quizzes, step feedback | constructor |
| [Arturo](roles/arturo-arquitecto.md) | `perfil-arturo-arquitecto` | Web software architect | Repo structure, ADRs, package boundaries, database design | constructor |
| [Mateo](roles/mateo-motor.md) | `perfil-mateo-motor` | Domain and calculation-engine engineer | `packages/motor-valuacion` (coverage ≥ 90 %, mutation ≥ 80 %) | constructor |
| [Fede](roles/fede-frontend.md) | `perfil-fede-frontend` | Frontend developer, React/Astro/XState | `apps/web` components and simulators | constructor |
| [Ulises](roles/ulises-ux.md) | `perfil-ulises-ux` | UX/UI and accessibility designer | `DESIGN.md`, tokens, UI review on every PR. Reviews; does not edit | revisor |
| [Gisela](roles/gisela-gis.md) | `perfil-gisela-gis` | GIS analyst and cartographer | Maps and synthetic cartography | dani-datos |
| [Dani](roles/dani-datos.md) | `perfil-dani-datos` | Data engineer, Python | `data-pipeline/`, `data/`, validation layers V1–V5 | dani-datos |
| [Quique](roles/quique-qa.md) | `perfil-quique-qa` | QA engineer, Playwright | `e2e/`, accessibility checks, Lighthouse ≥ 90 | constructor |
| [Sebas](roles/sebas-seguridad.md) | `perfil-sebas-seguridad` | DevOps and security engineer | `.github/`, security headers, Cloudflare, `docs/seguridad.md`, dependencies | constructor (build) · revisor (audit) |
| [Priscila](roles/priscila-privacidad.md) | `perfil-priscila-privacidad` | Personal-data lawyer (LFPDPPP) | Privacy and educational-use notices, licenses | revisor |
| [Tere](roles/tere-textos.md) | `perfil-tere-textos` | Content designer and UX writer, es-MX | Every visible text, lesson wording | constructor (write) · revisor (review) |
| [Rafa](roles/rafa-rag.md) | `perfil-rafa-rag` | AI/RAG engineer (from 2028) | Link to the regulatory assistant. Never computes values | dani-datos |

Rules every agent shares (from `CLAUDE.md`): no institutional or personal data, only public
regulations and synthetic parcels; **cadastral values are computed only by deterministic, tested
code**, never by a language model; every formula cites its source; accessibility WCAG 2.2 AA is a
merge gate; the maintainer approves every push and merges every pull request.

## Tools

### Installed (14 Dec 2026)

| Tool | Kind | Used by | Notes |
| --- | --- | --- | --- |
| superpowers | Plugin (pinned local marketplace) | constructor | Planning and TDD |
| frontend-design | Plugin (official) | constructor, revisor | Method for UI work; `DESIGN.md` is the brief |
| ub-mode | Skill | constructor (mateo) | Engine and domain |
| security-audit | Skill | constructor, revisor (sebas) | Before each public release |
| notebooklm | Skill | dani-datos, revisor (vale) | Locates passages; never a source |
| impeccable 4.13.8 | Skill, from `pbakaus/impeccable` at commit `c68ec86`; engine 0.1.42 checked by sha256 | revisor (ulises) | `critique` and `audit` only. Its hooks, `init` and `document` write settings, `PRODUCT.md` or `.impeccable/` and need the maintainer's approval |
| Playwright MCP 0.0.86 | MCP server, project [`.mcp.json`](../.mcp.json) | constructor (quique, fede), revisor (ulises) | Headless and isolated. Blocks `file:` URLs: serve the build and open localhost. Output in `.playwright-mcp/` (git-ignored). It uses its own Chromium build: `npx @playwright/mcp@0.0.86 install-browser chrome-for-testing` |
| Figma connector | claude.ai connector | revisor (ulises) | Layouts before building; the file link is not written in this repo |

### Useful, not installed

None of these is installed. A superagent that would use one does not install it: it finishes the
task without it and recommends it in its report with the reason, the source, the license and the
risk, and the maintainer approves or declines.

| Tool | Superagent (profile) | What it would add | Recommend it when |
| --- | --- | --- | --- |
| web-design-guidelines (`vercel-labs/agent-skills`) | revisor (ulises) | UI and accessibility review as `file:line` findings against a published checklist | UI reviews keep missing issues that axe and impeccable do not catch |
| taste-skill (`Leonxlnx/taste-skill`) | constructor (fede) | Visual judgment to avoid a templated look | A new screen with no `DESIGN.md` precedent (condominium editor, instructor panel) |
| archify (`tt-a1i/archify`) | constructor (arturo) | Interactive architecture diagrams in `docs/` | A milestone needs an architecture diagram beyond Mermaid |
| claude-code-setup (official plugin) | constructor (arturo) | Recommends hooks, skills and MCP servers for the repo | Reviewing this agent setup again |
| Lighthouse CLI or Lighthouse CI | constructor (quique) | Measures the Lighthouse ≥ 90 gate, which today has no tool | Before the first release that claims that gate |
| GDAL (`ogr2ogr`), shapely, pyproj | dani-datos (gisela) | Reprojection, geometry validity and areas in a projected CRS | Modules 2–3 need real geometry beyond what the standard library does today |
| PostGIS | dani-datos (gisela), constructor (arturo) | Spatial queries in the lab database (ADR-09) | Synthetic cartography is loaded into the database |

The `claude-api` skill comes with Claude Code and covers the model and API questions of the RAG
(rafa); it needs no installation.

## Token guards

Everything that Claude Code loads at the start of a prompt is paid again on every prompt and in
every subagent. Measured on 14 Dec 2026 with `claude -p` and a one-word answer:

| What was measured | Input tokens |
| --- | ---: |
| Main session, before the guards (`CLAUDE.md` imported four documents) | 86,166 |
| Main session, after the guards | 19,282 |
| Starting `revisor` with a minimal task, on top of the main session | ~16,300 |

The guards, from the largest saving down:

1. **No imports in `CLAUDE.md`.** `PLAN.md`, `reglas-valuacion.md`, `protocolo_validacion.md` and
   `DESIGN.md` add up to about 34,000 tokens. `CLAUDE.md` lists them with when to read them, and
   each profile names the sections it needs.
2. **Profiles and working skills listed by name only** (`skillOverrides: "name-only"`). The
   superagents call them by name from their routing tables, so the descriptions are not needed in
   every prompt. Skills unrelated to this project are `off`.
3. **Plugins and MCP servers off until a task needs them**: superpowers adds a session-start
   context and fifteen skills; Playwright MCP starts a browser server. A superagent that needs one
   says so in its report instead of working around it.
4. **A cost notice before each subagent or skill** (a `PreToolUse` hook on `Agent|Task|Skill`): it
   shows the estimated startup tokens (bytes / 4 of the agent and its preloaded skills, plus the
   measured base) and logs the call.

These settings are personal: they live in `.claude/settings.local.json`, which is not versioned.
To reproduce them, start from this table:

| Setting | Default in this project | Turn on for |
| --- | --- | --- |
| `disabledMcpjsonServers: ["playwright"]` | Off | Screenshots, e2e exploration, UI review |
| `enabledPlugins["superpowers@…"]: false` | Off | Planning and TDD in the engine |
| `enabledPlugins["frontend-design@claude-plugins-official"]` | On, name only | — |
| `skillOverrides["perfil-*"]: "name-only"` | Name only | — (called by name) |
| `skillOverrides` for impeccable, notebooklm, security-audit, ub-mode | Name only | `"on"` while UI review, V5, a release audit or engine work runs |

A change takes effect in the next Claude Code session (`/reload-plugins` for plugins, `/mcp` for
MCP servers).

## What has been delivered, by area

Pull request numbers link to the history on GitHub.

| Area (owner) | Delivered | Evidence |
| --- | --- | --- |
| Data (Dani) | Land values of the 2027 tables (Decree 386) for the **125 municipalities**: 9,092 homogeneous areas and 2,987 value bands, extracted with deterministic Python and checked by five validation layers, V1–V5, with 0 differences against the page images | [#15](https://github.com/gisgeoai/academia-valuacion-catastral/pull/15)–[#25](https://github.com/gisgeoai/academia-valuacion-catastral/pull/25), [`protocolo_validacion.md`](../data-pipeline/protocolo_validacion.md) |
| Regulation (Vale) | Valuation rules of land, construction and condominiums with their legal citations, and 18 open questions (of 22 raised), each addressed to the authority that can answer it | [#26](https://github.com/gisgeoai/academia-valuacion-catastral/pull/26), [#43](https://github.com/gisgeoai/academia-valuacion-catastral/pull/43), [`reglas-valuacion.md`](reglas-valuacion.md) |
| Engine (Mateo, reviewed by Vale) | Land value with its seven factors, construction value, total value and condominiums, in exact decimal arithmetic. 459 tests; mutation score above the 80 % gate | [#28](https://github.com/gisgeoai/academia-valuacion-catastral/pull/28)–[#34](https://github.com/gisgeoai/academia-valuacion-catastral/pull/34), [#38](https://github.com/gisgeoai/academia-valuacion-catastral/pull/38), [#44](https://github.com/gisgeoai/academia-valuacion-catastral/pull/44) |
| Database (Arturo) | PostgreSQL schemas `catalog` and `synthetic`, 12 migrations, 102 SQL checks in CI | [#7](https://github.com/gisgeoai/academia-valuacion-catastral/pull/7)–[#10](https://github.com/gisgeoai/academia-valuacion-catastral/pull/10), [#27](https://github.com/gisgeoai/academia-valuacion-catastral/pull/27), [#39](https://github.com/gisgeoai/academia-valuacion-catastral/pull/39), [#42](https://github.com/gisgeoai/academia-valuacion-catastral/pull/42) |
| Synthetic cases (Dani, Mateo) | 33 synthetic parcels and 11 condominiums, whose expected results the engine writes | [#36](https://github.com/gisgeoai/academia-valuacion-catastral/pull/36), [#40](https://github.com/gisgeoai/academia-valuacion-catastral/pull/40) |
| Design (Ulises) | `DESIGN.md` v0.1 and the tokens generated from it; CI fails if they drift apart, and `scripts/check_contrast.py` measures the contrast of every promised pair | [#35](https://github.com/gisgeoai/academia-valuacion-catastral/pull/35), [#37](https://github.com/gisgeoai/academia-valuacion-catastral/pull/37) |
| Web (Fede, Quique) | Parcel simulator, step 1 of 5, live at [catastroabierto.org/simulador](https://catastroabierto.org/simulador/); end-to-end and accessibility tests under the real Content-Security-Policy | [#41](https://github.com/gisgeoai/academia-valuacion-catastral/pull/41), [#45](https://github.com/gisgeoai/academia-valuacion-catastral/pull/45), [#46](https://github.com/gisgeoai/academia-valuacion-catastral/pull/46) |
| Security (Sebas) | Cloudflare hardening, security headers and a strict CSP, CodeQL, Dependabot | [#1](https://github.com/gisgeoai/academia-valuacion-catastral/pull/1), [#2](https://github.com/gisgeoai/academia-valuacion-catastral/pull/2), [#12](https://github.com/gisgeoai/academia-valuacion-catastral/pull/12), [#13](https://github.com/gisgeoai/academia-valuacion-catastral/pull/13) |

**Next:** steps 2 to 5 of the simulator (measure, land, construction, total), the review of the
student-facing texts, and the 2027 edition entering into force on 1 Jan 2027.

## Using the agents

Clone the repository, open Claude Code **from its root folder** and run `/agents`: the three
superagents are listed there, and the profiles appear as project skills. Install the tools with
[`scripts/setup_claude_code.sh`](../scripts/setup_claude_code.sh). A superagent whose skill is
missing still works, without that guidance. Changes to a profile or a superagent are welcome by pull
request, with the reason in its description. Changes to `.claude/`, `.mcp.json` and `CLAUDE.md` are
reviewed with special care, because they instruct the agents of everyone who opens the project.
