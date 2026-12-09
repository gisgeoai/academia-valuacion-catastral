# @academia/ui

Shared design tokens of the academy. Today it holds one file, `src/tokens.css`, **generated** from
the front matter of [`DESIGN.md`](../../DESIGN.md) by `scripts/build_tokens.py`. Do not edit it by
hand: change `DESIGN.md` and regenerate.

```bash
python3 scripts/build_tokens.py           # regenerate
python3 scripts/build_tokens.py --check   # CI: fail if the file is out of date
python3 scripts/check_contrast.py         # after any color change (CLAUDE.md rule 8)
```

| Custom property | From `DESIGN.md` |
| --- | --- |
| `--color-<token>` | `colors` (light, in `:root`) and `colors-dark` (under `prefers-color-scheme: dark`) |
| `--tipo-<token>-{familia,tamano,peso,interlinea,tracking}` and `.tipo-<token>` | `typography` |
| `--radio-<token>` | `rounded` |
| `--espacio-<token>` | `spacing` |

Components (`components:` in `DESIGN.md`) are implemented by the site and consume these properties.
Inter and IBM Plex Mono, named first in the stacks, are served from the site's own domain (the CSP
is `font-src 'self'`): `apps/web/src/styles/fonts.css` declares them under the same family names from
the woff2 files of `@fontsource-variable/inter` and `@fontsource/ibm-plex-mono` (DESIGN.md section 4).
