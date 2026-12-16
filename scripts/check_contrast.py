#!/usr/bin/env python3
"""Check the contrast of the design-system colors against WCAG 2.2 AA.

Usage:
    python3 scripts/check_contrast.py
    python3 scripts/check_contrast.py --quiet     # only the verdict and the failures

The color tokens are read from the front matter of DESIGN.md, which is the single source of truth for
them: the pairs below name tokens, never hex values, so a color cannot be changed in the document
without this check following it. Standard library only, no dependency.

What it does NOT do: it does not look at the built site, so it cannot see a component that picked the
wrong token (that is the axe pass in e2e/), and it does not judge decorative pairs - those are printed
without a threshold, as evidence.

Thresholds (WCAG 2.2, level AA):
    4.5  text below 24px, or below 19px when bolder than 600 (1.4.3)
    3.0  large text, borders of controls, informative icons (1.4.3, 1.4.11)
         and the focus ring against what sits next to it (1.4.11, 2.4.7)
Exit status: 0 when every required pair clears its threshold, 1 otherwise.
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
DESIGN = REPO / "DESIGN.md"

TEXT = 4.5
COMPONENT = 3.0

# (foreground token, background token, threshold, what it is for)
REQUIRED: list[tuple[str, str, float, str]] = [
    ("texto", "fondo", TEXT, "texto corrido sobre el papel"),
    ("texto", "superficie", TEXT, "texto en tarjeta"),
    ("texto", "superficie-hundida", TEXT, "texto en renglon alterno"),
    ("texto-suave", "fondo", TEXT, "texto secundario"),
    ("texto-suave", "superficie", TEXT, "texto secundario en tarjeta"),
    ("texto-suave", "superficie-hundida", TEXT, "secundario en renglon alterno"),
    ("texto-tenue", "fondo", TEXT, "ayuda, pie, estado bloqueado"),
    ("texto-tenue", "superficie", TEXT, "ayuda en tarjeta"),
    ("texto-tenue", "superficie-hundida", TEXT, "nombres de los estados colindantes en el mapa"),
    ("acento", "fondo", TEXT, "enlace y etiqueta de accion"),
    ("acento", "superficie", TEXT, "enlace en tarjeta"),
    ("acento", "superficie-hundida", TEXT, "enlace en renglon alterno"),
    ("acento", "fondo", COMPONENT, "anillo de foco sobre el papel"),
    ("acento-activo", "fondo", TEXT, "enlace activo o boton presionado"),
    ("borde-control", "fondo", COMPONENT, "borde de campo y de boton"),
    ("borde-control", "superficie", COMPONENT, "borde de campo en tarjeta"),
    ("exito", "fondo", TEXT, "paso valido"),
    ("exito", "superficie", TEXT, "paso valido en tarjeta"),
    ("error", "fondo", TEXT, "paso con error"),
    ("error", "superficie", TEXT, "error en tarjeta"),
    ("exito", "acento-lavado", TEXT, "marca correcta en la opcion elegida"),
    ("error", "acento-lavado", TEXT, "marca incorrecta en la opcion elegida"),
    ("criterio", "fondo", TEXT, "etiqueta criterio"),
    ("criterio", "superficie", TEXT, "criterio en tarjeta"),
    ("texto", "acento-lavado", TEXT, "texto del chip de fuente"),
    ("acento", "acento-lavado", TEXT, "enlace dentro del chip de fuente"),
    ("sobre-acento", "acento", TEXT, "etiqueta del boton primario"),
    # The focus ring needs 3:1 against what it touches, so on a filled action it cannot be the accent.
    ("sobre-acento", "acento", COMPONENT, "anillo de foco sobre relleno de accion"),
    # Symbology of the block sketch: the outlines must be seen without their fills.
    ("mapa-area", "fondo", COMPONENT, "contorno del area en el papel"),
    ("mapa-area", "superficie", COMPONENT, "contorno del area en tarjeta"),
    ("mapa-banda", "fondo", COMPONENT, "filete de la banda en el papel"),
    ("mapa-banda", "superficie", COMPONENT, "filete de la banda en tarjeta"),
]

# What sits over the translucent fills of the sketch, painted in this order on the card.
# (foreground token, background token, fills on top of it, threshold, what it is for)
COMPOSITED: list[tuple[str, str, tuple[str, ...], float, str]] = [
    ("texto", "superficie", ("mapa-area",), TEXT, "codigo de manzana en el area"),
    ("texto-suave", "superficie", ("mapa-area",), TEXT, "calle sin nombre en el area"),
    ("texto", "superficie", ("mapa-area", "mapa-banda"), TEXT, "nombre de calle en la banda"),
    ("mapa-banda", "superficie", ("mapa-area",), COMPONENT, "filete de la banda dentro del area"),
]

# Printed as evidence, with no threshold: these pairs carry no information by themselves.
DECORATIVE: list[tuple[str, str, str]] = [
    ("borde", "fondo", "divisor de tabla y filete de tarjeta"),
    ("acento-lavado", "fondo", "relleno del chip de fuente contra el papel"),
    ("superficie-hundida", "fondo", "renglon alterno contra el papel"),
    ("superficie", "fondo", "tarjeta contra el papel"),
]

THEMES = {"claro": "colors", "oscuro": "colors-dark"}


def read_palettes(path: Path) -> dict[str, dict[str, str]]:
    """Return {theme name: {token: hex}} from the front matter of DESIGN.md."""
    text = path.read_text(encoding="utf-8")
    if not text.startswith("---\n"):
        raise SystemExit(f"{path} does not start with a front matter block")
    front = text.split("\n---", 1)[0]
    palettes: dict[str, dict[str, str]] = {}
    for theme, key in THEMES.items():
        block = re.search(rf"^{re.escape(key)}:\n((?:  \S.*\n)+)", front, re.MULTILINE)
        if not block:
            raise SystemExit(f"{path} has no '{key}:' block in its front matter")
        colors: dict[str, str] = {}
        for line in block.group(1).splitlines():
            token, _, value = line.strip().partition(":")
            value = value.strip().strip('"').strip("'")
            if not re.fullmatch(r"#[0-9a-fA-F]{6}", value):
                raise SystemExit(f"{key}.{token}: '{value}' is not a six-digit hex color")
            colors[token] = value.lower()
        palettes[theme] = colors
    return palettes


def read_opacities(path: Path) -> dict[str, float]:
    """Return {token: opacity} from the front matter of DESIGN.md."""
    front = path.read_text(encoding="utf-8").split("\n---", 1)[0]
    block = re.search(r"^opacity:\n((?:  \S.*\n)+)", front, re.MULTILINE)
    if not block:
        raise SystemExit(f"{path} has no 'opacity:' block in its front matter")
    entries = (line.strip().partition(":") for line in block.group(1).splitlines())
    return {token: float(value) for token, _, value in entries}


def composite(over: str, under: str, alpha: float) -> str:
    """The opaque color seen where a translucent fill covers another color."""
    pairs = ((int(over[i : i + 2], 16), int(under[i : i + 2], 16)) for i in (1, 3, 5))
    return "#" + "".join(f"{round(o * alpha + u * (1 - alpha)):02x}" for o, u in pairs)


def _channel(value: int) -> float:
    s = value / 255
    return s / 12.92 if s <= 0.03928 else ((s + 0.055) / 1.055) ** 2.4


def luminance(color: str) -> float:
    h = color.lstrip("#")
    r, g, b = (int(h[i : i + 2], 16) for i in (0, 2, 4))
    return 0.2126 * _channel(r) + 0.7152 * _channel(g) + 0.0722 * _channel(b)


def contrast(a: str, b: str) -> float:
    la, lb = luminance(a), luminance(b)
    high, low = max(la, lb), min(la, lb)
    return (high + 0.05) / (low + 0.05)


def self_check() -> None:
    """The two ratios WCAG itself fixes, so a broken formula never passes silently."""
    for a, b, expected in (("#000000", "#ffffff", 21.0), ("#ffffff", "#ffffff", 1.0)):
        got = contrast(a, b)
        if abs(got - expected) > 0.005:
            raise SystemExit(f"the contrast formula is wrong: {a} on {b} gave {got:.3f}, not {expected}")


def check_theme(theme: str, colors: dict[str, str], opacities: dict[str, float], quiet: bool) -> list[str]:
    failures: list[str] = []
    if not quiet:
        print(f"\n=== Tema {theme} ===")
        print(f"{'par':62} {'razon':>6}  {'umbral':>6}  estado")
    for fg, bg, threshold, purpose in REQUIRED:
        for token in (fg, bg):
            if token not in colors:
                raise SystemExit(f"tema {theme}: el token '{token}' no esta en DESIGN.md")
        ratio = contrast(colors[fg], colors[bg])
        ok = ratio >= threshold
        label = f"{fg} sobre {bg} - {purpose}"
        if not ok:
            failures.append(f"{theme}: {label} = {ratio:.2f}, necesita {threshold}")
        if not quiet:
            print(f"{label:62} {ratio:6.2f}  {threshold:6.1f}  {'OK' if ok else 'FALLA'}")
    for fg, bg, fills, threshold, purpose in COMPOSITED:
        seen = colors[bg]
        for fill in fills:
            seen = composite(colors[fill], seen, opacities[fill])
        ratio = contrast(colors[fg], seen)
        ok = ratio >= threshold
        label = f"{fg} sobre {' + '.join((bg, *fills))} - {purpose}"
        if not ok:
            failures.append(f"{theme}: {label} = {ratio:.2f}, necesita {threshold}")
        if not quiet:
            print(f"{label:62} {ratio:6.2f}  {threshold:6.1f}  {'OK' if ok else 'FALLA'}")
    for fg, bg, purpose in DECORATIVE:
        ratio = contrast(colors[fg], colors[bg])
        if not quiet:
            print(f"{fg + ' sobre ' + bg + ' - ' + purpose:62} {ratio:6.2f}  {'-':>6}  decorativo")
    exercised = {t for pair in REQUIRED for t in pair[:2]} | {t for pair in DECORATIVE for t in pair[:2]}
    unchecked = sorted(set(colors) - exercised)
    if unchecked:
        failures.append(f"{theme}: tokens sin ningun par que los verifique: {', '.join(unchecked)}")
    return failures


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--quiet", action="store_true", help="print only the verdict and the failures")
    parser.add_argument("--design", type=Path, default=DESIGN, help="path to DESIGN.md")
    args = parser.parse_args()

    self_check()
    palettes = read_palettes(args.design)
    opacities = read_opacities(args.design)
    failures: list[str] = []
    for theme, colors in palettes.items():
        failures += check_theme(theme, colors, opacities, args.quiet)

    pairs = (len(REQUIRED) + len(COMPOSITED)) * len(palettes)
    if failures:
        print(f"\nFALLA: {len(failures)} de {pairs} comprobaciones no cumplen")
        for line in failures:
            print(f"  - {line}")
        return 1
    print(f"\nOK: los {pairs} pares exigidos cumplen su umbral en los {len(palettes)} temas")
    return 0


if __name__ == "__main__":
    sys.exit(main())
