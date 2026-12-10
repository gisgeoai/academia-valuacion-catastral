#!/usr/bin/env python3
"""Generate packages/ui/src/tokens.css from the front matter of DESIGN.md.

Usage:
    python3 scripts/build_tokens.py           # write the stylesheet
    python3 scripts/build_tokens.py --check   # fail if the committed stylesheet is out of date

DESIGN.md is the single source of the colors, type, radii and spacing of the site (CLAUDE.md imports
it). This script turns its front matter into CSS custom properties, so a value cannot exist in the
code without existing in the document: the stylesheet is generated, committed and never edited by
hand, and CI runs --check. Standard library only, like scripts/check_contrast.py.

What it emits:
- `--color-<token>` for the light theme in :root and the dark theme twice: under prefers-color-scheme,
  and under data-tema="oscuro", which the theme button sets (DESIGN.md section 11, D-01).
- `--tipo-<token>-{familia,tamano,peso,interlinea,tracking}` and one `.tipo-<token>` class per type
  style, which also carries tabular figures and upper case where the document asks for them.
- `--radio-<token>`, `--espacio-<token>` and `--opacidad-<token>` (translucent fills of the drawings).
Components are not emitted: they are implementations, and they consume these properties.
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
DESIGN = REPO / "DESIGN.md"
OUTPUT = REPO / "packages" / "ui" / "src" / "tokens.css"

#: Font stacks: the family DESIGN.md names, then the fallbacks of its section 4.
STACKS = {
    "Inter": "Inter, system-ui, 'Segoe UI', Roboto, sans-serif",
    "IBM Plex Mono": "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
}
TYPE_FIELDS = {
    "fontFamily": "familia",
    "fontSize": "tamano",
    "fontWeight": "peso",
    "lineHeight": "interlinea",
    "letterSpacing": "tracking",
}
TOKEN = re.compile(r"[a-z][a-z0-9-]*")
LENGTH = re.compile(r"-?(0|[0-9]+(\.[0-9]+)?)(px|rem|em)?")


def front_matter(path: Path) -> str:
    text = path.read_text(encoding="utf-8")
    if not text.startswith("---\n"):
        raise SystemExit(f"{path} does not start with a front matter block")
    return text[4:].split("\n---", 1)[0] + "\n"


def block(front: str, key: str) -> str:
    match = re.search(rf"^{re.escape(key)}:\n((?:  .*\n)+)", front, re.MULTILINE)
    if not match:
        raise SystemExit(f"DESIGN.md has no '{key}:' block in its front matter")
    return match.group(1)


def scalar(value: str) -> str:
    return value.strip().strip('"').strip("'")


def flat(front: str, key: str) -> dict[str, str]:
    """A block of `  token: value` lines."""
    entries: dict[str, str] = {}
    for line in block(front, key).splitlines():
        token, _, value = line.strip().partition(":")
        if not TOKEN.fullmatch(token):
            raise SystemExit(f"{key}.{token}: not a token name")
        entries[token] = scalar(value)
    return entries


def nested(front: str, key: str) -> dict[str, dict[str, str]]:
    """A block of `  token:` headers, each with `    field: value` lines."""
    entries: dict[str, dict[str, str]] = {}
    current: dict[str, str] | None = None
    for line in block(front, key).splitlines():
        if line.startswith("    "):
            if current is None:
                raise SystemExit(f"{key}: a field comes before any token")
            field, _, value = line.strip().partition(":")
            current[field] = scalar(value)
        else:
            token = line.strip().rstrip(":")
            if not TOKEN.fullmatch(token):
                raise SystemExit(f"{key}.{token}: not a token name")
            current = entries.setdefault(token, {})
    return entries


def colors(front: str, key: str) -> dict[str, str]:
    palette = flat(front, key)
    for token, value in palette.items():
        if not re.fullmatch(r"#[0-9a-fA-F]{6}", value):
            raise SystemExit(f"{key}.{token}: '{value}' is not a six-digit hex color")
    return {token: value.lower() for token, value in palette.items()}


def length(key: str, token: str, value: str) -> str:
    if not LENGTH.fullmatch(value):
        raise SystemExit(f"{key}.{token}: '{value}' is not a length")
    return value


def opacity(token: str, value: str) -> str:
    if not re.fullmatch(r"0\.[0-9]+", value):
        raise SystemExit(f"opacity.{token}: '{value}' is not between 0 and 1")
    return value


def render(front: str) -> str:
    light = colors(front, "colors")
    dark = colors(front, "colors-dark")
    if set(light) != set(dark):
        raise SystemExit(f"the two themes name different tokens: {sorted(set(light) ^ set(dark))}")
    typography = nested(front, "typography")
    radii = {t: length("rounded", t, v) for t, v in flat(front, "rounded").items()}
    opacities = {t: opacity(t, v) for t, v in flat(front, "opacity").items()}
    spacing = {t: length("spacing", t, v) for t, v in flat(front, "spacing").items()}

    out = [
        "/*",
        " * Design tokens of the academy. GENERATED from the front matter of DESIGN.md by",
        " * scripts/build_tokens.py: do not edit by hand. Change DESIGN.md, run the script, and run",
        " * scripts/check_contrast.py when a color changes (CLAUDE.md rule 8).",
        " */",
        "",
        ":root {",
        "  color-scheme: light dark;",
    ]
    out += [f"  --color-{token}: {value};" for token, value in light.items()]
    out.append("")
    for token, fields in typography.items():
        for field, suffix in TYPE_FIELDS.items():
            if field not in fields:
                raise SystemExit(f"typography.{token}: missing {field}")
            value = fields[field]
            if field == "fontFamily":
                if value not in STACKS:
                    raise SystemExit(f"typography.{token}: no font stack for '{value}'")
                value = STACKS[value]
            out.append(f"  --tipo-{token}-{suffix}: {value};")
    out.append("")
    out += [f"  --radio-{token}: {value};" for token, value in radii.items()]
    out.append("")
    out += [f"  --espacio-{token}: {value};" for token, value in spacing.items()]
    out.append("")
    out += [f"  --opacidad-{token}: {value};" for token, value in opacities.items()]
    out += ["}", "", ":root[data-tema='claro'] {", "  color-scheme: light;", "}"]
    out += ["", "@media (prefers-color-scheme: dark) {", "  :root:not([data-tema='claro']) {"]
    out += [f"    --color-{token}: {value};" for token, value in dark.items()]
    out += ["  }", "}", "", ":root[data-tema='oscuro'] {", "  color-scheme: dark;"]
    out += [f"  --color-{token}: {value};" for token, value in dark.items()]
    out.append("}")

    for token, fields in typography.items():
        out += [
            "",
            f".tipo-{token} {{",
            f"  font-family: var(--tipo-{token}-familia);",
            f"  font-size: var(--tipo-{token}-tamano);",
            f"  font-weight: var(--tipo-{token}-peso);",
            f"  line-height: var(--tipo-{token}-interlinea);",
            f"  letter-spacing: var(--tipo-{token}-tracking);",
        ]
        if fields.get("fontVariantNumeric"):
            out.append(f"  font-variant-numeric: {fields['fontVariantNumeric']};")
        if fields.get("textTransform"):
            out.append(f"  text-transform: {fields['textTransform']};")
        out.append("}")
    return "\n".join(out) + "\n"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--check", action="store_true", help="fail if tokens.css is out of date")
    args = parser.parse_args(argv)

    text = render(front_matter(DESIGN))
    relative = OUTPUT.relative_to(REPO)
    if args.check:
        current = OUTPUT.read_text(encoding="utf-8") if OUTPUT.exists() else ""
        if current != text:
            print(f"{relative} is out of date: run python3 scripts/build_tokens.py", file=sys.stderr)
            return 1
        print(f"{relative} is up to date")
        return 0
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(text, encoding="utf-8")
    print(f"wrote {relative}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
