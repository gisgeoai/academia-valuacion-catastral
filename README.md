# Academia de Valuación Catastral

Interactive, hands-on training platform for **new cadastral appraisers** in the State of Mexico, covering the full workflow end to end for **parcels and condominiums**: legal framework, cadastral key, boundaries, land value (2027 unit-value tables), construction value, total cadastral value, condominium shares, procedures and integrative cases.

> Educational use only. It does not issue official appraisals. All parcels are **synthetic**; regulations and the 2027 unit-value tables are **public** (Gaceta del Gobierno del Estado de México, Decree 386, 2 Dec 2026).

## Status

Phase 0 — foundations. See the master plan (Spanish): [`docs/PLAN.md`](docs/PLAN.md).

## Stack (planned)

- **Web:** Astro + React islands + TypeScript, MDX lessons, MapLibre GL.
- **Valuation engine:** pure, deterministic TypeScript package with tests (no LLM ever computes values).
- **Data pipeline:** Python extraction of the 2027 tables with a 5-layer validation protocol ([`data-pipeline/protocolo_validacion.md`](data-pipeline/protocolo_validacion.md)).
- **Hosting:** Cloudflare Pages at [catastroabierto.org](https://catastroabierto.org) (coming soon).

## Development setup

Claude Code skills, plugins and MCP servers used in this project: [`scripts/setup_claude_code.sh`](scripts/setup_claude_code.sh) (run in WSL/Linux, Node.js ≥ 22.20).

## License

MIT — see [`LICENSE`](LICENSE).
