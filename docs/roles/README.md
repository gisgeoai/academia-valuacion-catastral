# Role reference cards

One card per role profile. Each says **what the role is for, how far it intervenes, and how the main
Claude Code session takes the role**: which profile skill to load, which working skills, tools and
connectors it needs, which guard mode turns them on and what must be true before the work moves on.
The profile skill (`.claude/skills/perfil-<slug>/SKILL.md`) keeps the role's detailed rules; a card
never repeats them, it says when and how to use them. Status as of **16 Dec 2026**.

## Working mode: one session, one role at a time

Since 16 Dec 2026 the **main session plays every role itself**, one after the other, by loading the
role's profile skill. The three superagents (`constructor`, `revisor`, `dani-datos`) stay defined
but **are not started unless the maintainer asks for one by name**, and never two at once.

Why: a subagent starts cold (about 16,000 tokens before it reads anything, `docs/agents.md`), does
not see the conversation and repeats reading the main session already did. Running several in
parallel multiplied that cost and produced overlapping changes. Session 14 showed that reviews by
vale, ulises and tere work in the main session with the profile loaded.

### The sequence for a change

1. **Decide** (only if scope, priority or structure changes): Pablo, then Arturo.
2. **Build**: the owner role of the path (table below). One role edits at a time.
3. **Verify**: Quique's gates for UI; Mateo's gates for the engine; Dani's V1–V5 for data.
4. **Review pass**: each gate role the change triggers, in this order: Vale (figures, citations),
   Regina (validity of regulations), Priscila (notices, licenses, data collection), Ulises (UI),
   Tere (visible wording), Sebas (CI, headers, dependencies).
5. **Fix**: back to the owner role for each finding, then repeat only the review that found it.
6. **Pull request**: its description lists the roles applied and the review findings with their fix.

### Review discipline without a separate agent

The `revisor` agent had no Edit or Write tool, so a reviewer could not change what it reviewed. In
the main session that separation is kept by rule:

- Say the role switch out loud: «Rol: Vale (revisión)». While a review role is active, **no file is
  edited**.
- Review from the diff (`git diff main...HEAD`), not from memory of having written it.
- Report findings as `file:line` plus the rule (DESIGN.md section, WCAG criterion, Manual section,
  article). Then switch to the owner role and fix them.
- If the maintainer wants an independent review of a high-stakes change (a formula before release,
  a security header), that is when `revisor` is called, with the maintainer's approval.

### Levels of intervention

| Level | Meaning | Roles |
| --- | --- | --- |
| **Owner** | Writes the files of its area; nobody else edits them without loading this role | Mateo, Fede, Inés, Tere (write), Quique, Sebas (build), Arturo, Dani, Gisela |
| **Gate** | Must pass before merge when its trigger applies; reviews, never edits | Vale, Ulises, Regina, Priscila, Tere (review), Sebas (audit) |
| **Decides** | Sets scope and priority; consulted before new work, not on every change | Pablo |
| **Dormant** | No work until its phase starts | Rafa (2028) |

### Who takes over, by path or topic

| Path or topic | Owner role | Gate roles |
| --- | --- | --- |
| `packages/motor-valuacion`, expected results, any figure | [Mateo](mateo-motor.md) | [Vale](vale-valuadora.md) |
| `apps/web` pages, components, simulator | [Fede](fede-frontend.md) | [Ulises](ulises-ux.md), [Quique](quique-qa.md) gates |
| What a lesson or step teaches, feedback | [Inés](ines-instruccional.md) | [Tere](tere-textos.md); Vale if it states a rule |
| Any visible text | [Tere](tere-textos.md) | Vale (figures, rules), Priscila (notices) |
| `e2e/`, accessibility, Lighthouse | [Quique](quique-qa.md) | Ulises |
| `.github/`, `_headers`, CSP, dependencies, `docs/seguridad.md` | [Sebas](sebas-seguridad.md) | Sebas audit before a release |
| Repo structure, ADRs, `db/` migrations | [Arturo](arturo-arquitecto.md) | Vale if a migration holds figures |
| `data-pipeline/`, `data/`, V1–V5 | [Dani](dani-datos.md) | Vale (figures), Regina (dates) |
| Maps, synthetic cartography | [Gisela](gisela-gis.md) | Ulises (map design) |
| Validity of a law, decree or manual; modules 1, 7, 8 | — | [Regina](regina-registral.md) |
| Privacy, educational-use notice, licenses | — | [Priscila](priscila-privacidad.md) |
| Scope, priorities, success criteria | [Pablo](pablo-producto.md) | — |
| Regulatory assistant (2028) | [Rafa](rafa-rag.md) | Vale, Priscila |

### Tools by guard mode

Tools stay off until a role needs them (`docs/agents.md`, «Token guards»). The maintainer switches
the mode in personal settings; the change counts from the next Claude Code session. When a role
needs something that is off, the session says which and why, and does not work around it.

| Mode | Turns on | Roles that ask for it |
| --- | --- | --- |
| base | Nothing beyond the profiles and frontend-design (name only) | Pablo, Inés, Tere, Regina, Priscila, Arturo, Rafa |
| ui | Playwright MCP, impeccable | Ulises, Quique, Fede (screenshots) |
| motor | superpowers, ub-mode | Mateo; Arturo or Pablo for a large plan |
| datos | notebooklm | Dani, Vale, Regina (to locate passages) |
| seguridad | security-audit | Sebas, before a public release |

Every card also names the documents and sections to read: read only those sections.
