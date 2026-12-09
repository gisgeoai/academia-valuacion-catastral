# Agents and responsibilities

This project is built by one maintainer working with [Claude Code](https://claude.com/claude-code).
The work is split among **AI agents with fictional codenames**: each one is a role with a scope, rules
it cannot break and the agents it hands work to. They are not people. Every change still goes
through a pull request that the maintainer reviews and merges, and every formula still needs review
by a **certified appraiser** before it is published (`docs/PLAN.md` section 8).

The table of owners in [`CLAUDE.md`](../CLAUDE.md) is the source of truth. An agent is **defined**
when its file exists in [`.claude/agents/`](../.claude/agents/); until then it is **planned**: the
role and its rules are fixed, and the main Claude Code session follows them when it works in that
area.

Status as of **9 Dec 2026**.

## Who owns what

| Codename | Agent | Role | Owns | Skills | Status |
| --- | --- | --- | --- | --- | --- |
| Pablo | `pablo-producto` | Education product director | Scope, priorities, success criteria | superpowers | Planned |
| Vale | [`vale-valuadora`](../.claude/agents/vale-valuadora.md) | Senior cadastral appraiser, State of Mexico | Formulas, factors, citations, "criterio" labels; reviews the engine tests. Never produces a value | notebooklm | **Defined** (#18) |
| Regina | `regina-registral` | Property-registry and condominium lawyer | Modules 1, 7, 8; validity dates of the regulations | — | Planned |
| Inés | `ines-instruccional` | Instructional designer | Lessons, quizzes, step feedback | — | Planned |
| Arturo | `arturo-arquitecto` | Web software architect | Repo structure, ADRs, package boundaries | superpowers, archify | Planned |
| Mateo | `mateo-motor` | Domain and calculation-engine engineer | `packages/motor-valuacion` (coverage ≥ 90 %, mutation ≥ 80 %) | ub-mode, superpowers | Planned |
| Fede | [`fede-frontend`](../.claude/agents/fede-frontend.md) | Frontend developer, React/Astro/XState | `apps/web` components and simulators | frontend-design | **Defined** (#47) |
| Ulises | [`ulises-ux`](../.claude/agents/ulises-ux.md) | UX/UI and accessibility designer | `DESIGN.md`, tokens, UI review on every PR. Reviews; does not edit | frontend-design | **Defined** (#47) |
| Gisela | `gisela-gis` | GIS analyst and cartographer | Maps and synthetic cartography | — | Planned |
| Dani | [`dani-datos`](../.claude/agents/dani-datos.md) | Data engineer, Python | `data-pipeline/`, `data/`, validation layers V1–V5 | notebooklm | **Defined** (#11) |
| Quique | `quique-qa` | QA engineer, Playwright | `e2e/`, accessibility checks, Lighthouse ≥ 90 | Playwright | Planned |
| Sebas | [`sebas-seguridad`](../.claude/agents/sebas-seguridad.md) | DevOps and security engineer | `.github/`, security headers, Cloudflare, `docs/seguridad.md`, dependencies of every lockfile | security-audit | **Defined** (#52) |
| Priscila | `priscila-privacidad` | Personal-data lawyer (LFPDPPP) | Privacy and educational-use notices, licenses | — | Planned |
| Tere | `tere-textos` | Technical writer, es-MX | Lesson wording, docs clarity | — | Planned |
| Rafa | `rafa-rag` | AI/RAG engineer (from 2028) | Link to the regulatory assistant. Never computes values | — | Planned |

Rules every agent shares (from `CLAUDE.md`): no institutional or personal data, only public
regulations and synthetic parcels; **cadastral values are computed only by deterministic, tested
code**, never by a language model; every formula cites its source; accessibility WCAG 2.2 AA is a
merge gate; the maintainer approves every push and merges every pull request.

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

Clone the repository, open Claude Code **from its root folder** and run `/agents`: the defined
agents are listed there. Their skills are installed with
[`scripts/setup_claude_code.sh`](../scripts/setup_claude_code.sh); an agent whose skill is missing
still works, without that guidance. Changes to an agent's rules are welcome by pull request, with
the reason in its description. Changes to `.claude/` and `CLAUDE.md` are reviewed with special care,
because they instruct the agents of everyone who opens the project.
