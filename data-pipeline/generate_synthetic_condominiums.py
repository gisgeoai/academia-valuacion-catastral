#!/usr/bin/env python3
"""Generate the synthetic condominiums of the academy from the published 2027 tables.

Usage:
    python3 data-pipeline/generate_synthetic_condominiums.py           # write data/synthetic/2027/condominiums.json
    python3 data-pipeline/generate_synthetic_condominiums.py --check   # fail if the file is not up to date

The second batch of synthetic exercises, after the parcels (generate_synthetic_parcels.py, whose
tables, locations and measurement helpers it reuses). It produces the **inputs** of each
condominium, never a value: the modality, the surveyed land surface (TT), each privative unit with
its part, its private land area (TP) and its private constructions, the common constructions, and,
when the exercise says so, the indivisos declared in a memoria descriptiva or agreed by an assembly
(RCAT art. 63 fr. IV a) and b)), which are figures of a document, not a calculation. The indivisos the
cadastral authority computes (method c)), the common areas TC and CC and every value come from
packages/motor-valuacion (`npm run casos`), the only place a cadastral value is computed (CLAUDE.md
rule 2, ADR-03).

Rules it keeps:
- Fictitious condominiums on published blocks: the key starts with SYN- and nothing in the file is
  a real property, a real condominium regime or an owner.
- The judgment inputs (modality, the part of each unit, whether an element is private or common, age
  and conservation) are declared here, because the engine infers none of them (docs/reglas-valuacion.md
  sections 3.5 and 7.3).
- Units of one prototype share their measurements, as the units of a real development do; that is what
  makes repeated indivisos, like the 3.47826 % of the Manual's worked example.
"""

from __future__ import annotations

import argparse
import json
import random
import sys
from dataclasses import dataclass
from decimal import Decimal
from pathlib import Path

# `python3 -I` leaves the script's folder out of sys.path; the parcel generator lives next to this file.
sys.path.insert(0, str(Path(__file__).resolve().parent))

import generate_synthetic_parcels as parcels  # noqa: E402
from generate_synthetic_parcels import (  # noqa: E402
    FISCAL_YEAR, REPO, Location, Recipe, Tables, between, candidates, cents, scaled,
)

SEED = 2027
OUTPUT = REPO / "data" / "synthetic" / str(FISCAL_YEAR) / "condominiums.json"
SCHEMA_VERSION = 1

MODALITIES = ("horizontal", "vertical", "mixto")
PARTS = ("horizontal", "vertical")
UNDIVIDED_SOURCES = ("authority", "memoria", "asamblea", "not_closing", "incomplete")
#: Indivisos are written to five decimals, the precision of the Manual's worked example.
UNDIVIDED_STEP = Decimal("0.00001")
HUNDRED_IN_STEPS = 10_000_000


# --------------------------------------------------------------------------- recipes


@dataclass(frozen=True)
class Construction:
    """A construction with its quantity in the unit its typology is published in."""

    typologies: tuple[str, ...]
    quantity: tuple[str, str]
    age_years: tuple[int, int]
    conservation: str
    levels: tuple[int, int]


@dataclass(frozen=True)
class UnitGroup:
    """`count` units built from one prototype: same part, same private land, same construction."""

    count: int
    part: str
    prefix: str
    #: TP as a share of the lot base area of the area; None in the vertical part, where TP does not exist.
    private_land: tuple[str, str] | None
    construction: Construction | None
    #: Weight of each unit in a declared indiviso: an assembly may agree on shares unlike the areas.
    weight: int = 1


@dataclass(frozen=True)
class CondominiumRecipe:
    slug: str
    difficulty: int
    note: str
    modality: str
    groups: tuple[UnitGroup, ...]
    commons: tuple[Construction, ...] = ()
    access: str = "none"
    #: How the indivisos arrive: computed by the authority, or declared (see `declared_shares`).
    undivided: str = "authority"
    #: Common land as a share of ΣTP (horizontal and mixed) or TT as a multiple of the lot base area (vertical).
    land: tuple[str, str] = ("0.18", "0.30")
    #: Declare TT below ΣTP, for the exercise where TC = TT - ΣTP is negative.
    land_short: bool = False
    #: Declare CT: None, 'consistent' (CC = CT - ΣCP holds) or 'inconsistent'.
    total_construction: str | None = None
    expected_outcome: str = "ok"
    teaches: tuple[str, ...] = ()


HOUSE = Construction(("HB2", "HC1", "HC2"), ("70.00", "140.00"), (3, 20), "normal", (1, 2))
LARGE_HOUSE = Construction(("HC2", "HC3"), ("150.00", "220.00"), (3, 15), "bueno", (2, 2))
APARTMENT = Construction(("HC1", "HC2", "HD1"), ("55.00", "95.00"), (5, 25), "normal", (4, 5))
#: Perimeter wall, published per linear metre («Tabique o similar»).
WALL = Construction(("EC2",), ("60.00", "160.00"), (5, 25), "normal", (1, 1))
#: Cistern, published per cubic metre.
CISTERN = Construction(("II1",), ("12.00", "40.00"), (5, 25), "normal", (1, 1))
#: Guard house, a small common construction measured in square metres.
GUARD_HOUSE = Construction(("HB1", "HB2"), ("8.00", "20.00"), (5, 25), "normal", (1, 1))

HOUSES = UnitGroup(4, "horizontal", "CASA", ("0.85", "1.10"), HOUSE)
APARTMENTS = UnitGroup(6, "vertical", "DEPTO", None, APARTMENT)

RECIPES: tuple[CondominiumRecipe, ...] = (
    CondominiumRecipe(
        "horizontal-por-autoridad", 2,
        "Cuatro casas iguales sin memoria descriptiva: la autoridad calcula el indiviso con TP / ΣTP "
        "y cada casa recibe la cuarta parte del terreno común y de la barda.",
        "horizontal", (HOUSES,), commons=(WALL,),
        teaches=("undivided-by-authority", "equal-undivided", "common-areas-shared"),
    ),
    CondominiumRecipe(
        "horizontal-dos-prototipos", 3,
        "Tres casas chicas y dos grandes: el indiviso sigue al terreno privativo de cada una, no al "
        "número de casas.",
        "horizontal",
        (UnitGroup(3, "horizontal", "CASA", ("0.80", "0.95"), HOUSE),
         UnitGroup(2, "horizontal", "CASA-G", ("1.40", "1.80"), LARGE_HOUSE)),
        commons=(WALL, GUARD_HOUSE),
        teaches=("undivided-by-authority", "unequal-undivided", "common-areas-shared"),
    ),
    CondominiumRecipe(
        "vertical-por-autoridad", 3,
        "Seis departamentos iguales: el indiviso es CP / ΣCP. A cinco decimales cada uno es 16.66667 % "
        "y suman 100.00002 %, dentro de la tolerancia de cierre.",
        "vertical", (APARTMENTS,), commons=(CISTERN, GUARD_HOUSE), land=("2.00", "3.50"),
        teaches=("undivided-by-authority", "equal-undivided", "undivided-closes-within-tolerance",
                 "no-private-land"),
    ),
    CondominiumRecipe(
        "horizontal-memoria-descriptiva", 2,
        "Los indivisos vienen de la memoria descriptiva autorizada, inciso a): el motor los toma "
        "tal como se declaran y solo comprueba que sumen 100 %.",
        "horizontal", (HOUSES,), commons=(WALL,), undivided="memoria",
        teaches=("declared-undivided-memoria", "common-areas-shared"),
    ),
    CondominiumRecipe(
        "vertical-asamblea", 3,
        "La asamblea de condóminos acordó, con acta, un indiviso mayor para el departamento de la "
        "azotea, inciso b): pesa más que su superficie.",
        "vertical",
        (UnitGroup(5, "vertical", "DEPTO", None, APARTMENT),
         UnitGroup(1, "vertical", "PH", None, APARTMENT, weight=2)),
        commons=(CISTERN,), land=("2.00", "3.50"), undivided="asamblea",
        teaches=("declared-undivided-asamblea", "unequal-undivided"),
    ),
    CondominiumRecipe(
        "mixto-formula-del-reglamento", 4,
        "Tres casas con terreno privativo y ocho departamentos: el indiviso de las casas sale de su "
        "TP y el de los departamentos de su CP, sobre ΣTP + ΣCP (RCAT art. 63 fr. IV inciso c) "
        "núm. 3), como en el ejemplo resuelto del Manual. Primero se valúan las casas.",
        "mixto",
        (UnitGroup(3, "horizontal", "CASA", ("0.85", "1.10"), HOUSE),
         UnitGroup(8, "vertical", "DEPTO", None, APARTMENT)),
        commons=(WALL, CISTERN), land=("0.60", "0.90"),
        teaches=("undivided-by-authority", "mixed-formula-reglamento", "horizontal-first",
                 "common-areas-shared"),
    ),
    CondominiumRecipe(
        "indivisos-no-cierran", 4,
        "La memoria declara indivisos que suman 98 %. Fuera de práctica es un error; en modo de "
        "práctica el motor los recalcula por el método c) y lo avisa.",
        "horizontal", (HOUSES,), commons=(WALL,), undivided="not_closing",
        teaches=("undivided-recomputed",),
    ),
    CondominiumRecipe(
        "indivisos-incompletos", 3,
        "Una casa no trae indiviso y las demás sí: el motor no inventa el que falta.",
        "horizontal", (HOUSES,), commons=(WALL,), undivided="incomplete",
        expected_outcome="indivisos-incompletos",
    ),
    CondominiumRecipe(
        "terreno-comun-negativo", 3,
        "Las áreas privativas suman más que el terreno del condominio: TC = TT − ΣTP sería negativo "
        "y el levantamiento debe revisarse.",
        "horizontal", (HOUSES,), commons=(WALL,), land_short=True,
        expected_outcome="area-comun-terreno-negativa",
    ),
    CondominiumRecipe(
        "construccion-comun-no-cuadra", 4,
        "La superficie construida total declarada no cumple CC = CT − ΣCP con las construcciones "
        "comunes declaradas: una de las dos medidas está mal.",
        "vertical", (APARTMENTS,), commons=(GUARD_HOUSE,), land=("2.00", "3.50"),
        total_construction="inconsistent", expected_outcome="area-comun-construccion-no-cuadra",
    ),
    CondominiumRecipe(
        "integrador-condominio", 5,
        "Condominio mixto con acceso por una calle con banda de valor: VUS de la banda, indivisos "
        "por autoridad, superficie construida total que cuadra y tres construcciones comunes.",
        "mixto",
        (UnitGroup(4, "horizontal", "CASA", ("0.90", "1.20"), HOUSE),
         UnitGroup(10, "vertical", "DEPTO", None, APARTMENT)),
        commons=(WALL, CISTERN, GUARD_HOUSE), land=("0.60", "0.90"), access="band", total_construction="consistent",
        teaches=("band-land-value", "mixed-formula-reglamento", "horizontal-first",
                 "construction-total-checked", "common-areas-shared"),
    ),
)


# --------------------------------------------------------------------------- inputs


def construction_inputs(spec: Construction, tables: Tables, rng: random.Random) -> dict[str, object]:
    typology = tables.typologies[rng.choice(spec.typologies)]
    return {
        "typology": typology.code,
        "unit": typology.unit,
        "quantity": str(between(rng, *spec.quantity)),
        "age_years": rng.randint(*spec.age_years),
        "conservation": spec.conservation,
        "levels": rng.randint(*spec.levels),
    }


def split_hundred(weights: list[int]) -> list[Decimal]:
    """Shares of 100 % in proportion to whole weights, to five decimals, closing at exactly 100.

    This is how the fictitious memoria descriptiva or assembly records its indivisos: a document
    figure the exercise declares, not a computation of the cadastral authority (that one is the
    engine's, method c)). The remainder of the division goes to the first units, one step each.
    """
    total = sum(weights)
    steps = [HUNDRED_IN_STEPS * weight // total for weight in weights]
    for index in range(HUNDRED_IN_STEPS - sum(steps)):
        steps[index] += 1
    return [Decimal(step) * UNDIVIDED_STEP for step in steps]


def declared_shares(recipe: CondominiumRecipe, weights: list[int]) -> list[Decimal | None]:
    if recipe.undivided == "authority":
        return [None] * len(weights)
    shares: list[Decimal | None] = list(split_hundred(weights))
    if recipe.undivided == "not_closing":
        shares[-1] = shares[-1] - Decimal("2.00000")
    elif recipe.undivided == "incomplete":
        shares[-1] = None
    return shares


def units_of(recipe: CondominiumRecipe, location: Location, tables: Tables, rng: random.Random) -> list[dict[str, object]]:
    units: list[dict[str, object]] = []
    weights: list[int] = []
    for group in recipe.groups:
        private_land = None
        if group.private_land is not None:
            private_land = str(scaled(rng, location.area.lot_area_m2, *group.private_land))
        prototype = construction_inputs(group.construction, tables, rng) if group.construction else None
        for number in range(1, group.count + 1):
            unit: dict[str, object] = {
                "unit_code": f"{group.prefix}-{number:02d}" if group.part == "horizontal" else f"{group.prefix}-{100 + number}",
                "part": group.part,
                "private_land_m2": private_land,
                "undivided_share_pct": None,
                "buildings": [dict(prototype)] if prototype else [],
            }
            units.append(unit)
            weights.append(group.weight)
    for unit, share in zip(units, declared_shares(recipe, weights)):
        unit["undivided_share_pct"] = None if share is None else f"{share:.5f}"
    return units


def land_area(recipe: CondominiumRecipe, location: Location, units: list[dict[str, object]], rng: random.Random) -> Decimal:
    """TT, the surveyed land surface of the whole condominium."""
    private = sum((Decimal(str(u["private_land_m2"])) for u in units if u["private_land_m2"] is not None), Decimal(0))
    if recipe.land_short:
        return scaled(rng, private, "0.90", "0.97")
    if private == 0:
        return scaled(rng, location.area.lot_area_m2, *recipe.land)
    return cents(private + scaled(rng, private, *recipe.land))


def total_construction(recipe: CondominiumRecipe, units: list[dict[str, object]], commons: list[dict[str, object]]) -> str | None:
    """CT as the survey would declare it: every square metre built, private and common.

    Only square metres count, as in the engine: a cistern in cubic metres or a wall in linear metres
    is not a built surface (RCAT art. 63 fr. III). The inconsistent exercise adds 5.00 m2 that no
    declared construction accounts for.
    """
    if recipe.total_construction is None:
        return None
    built = [b for u in units for b in u["buildings"]] + commons  # type: ignore[union-attr]
    total = sum((Decimal(str(b["quantity"])) for b in built if b["unit"] == "M2"), Decimal(0))
    if recipe.total_construction == "inconsistent":
        total += Decimal("5.00")
    return str(cents(total))


def condominium(index: int, recipe: CondominiumRecipe, location: Location, tables: Tables, rng: random.Random) -> dict[str, object]:
    area = location.area
    units = units_of(recipe, location, tables, rng)
    commons = [construction_inputs(spec, tables, rng) for spec in recipe.commons]
    declared = recipe.undivided != "authority"
    return {
        "synthetic_key": f"SYN-{FISCAL_YEAR}-C{index:03d}",
        "recipe": recipe.slug,
        "difficulty": recipe.difficulty,
        "educational_note": recipe.note,
        "expected_outcome": recipe.expected_outcome,
        "teaches": list(recipe.teaches),
        "location": {
            "municipality_code": area.municipality,
            "municipality_name": tables.municipality_names[area.municipality],
            "zone": area.zone,
            "block": location.block,
            "area_code": area.code,
            "main_access_street": location.street,
            "band_code": location.band_code,
            "new_block_containing_area": location.new_block_area,
        },
        "modality": recipe.modality,
        "land_area_m2": str(land_area(recipe, location, units, rng)),
        "total_construction_m2": total_construction(recipe, units, commons),
        "undivided_source": ("asamblea" if recipe.undivided == "asamblea" else "memoria-descriptiva") if declared else None,
        "units": units,
        "common_buildings": commons,
    }


def location_recipe(recipe: CondominiumRecipe) -> Recipe:
    """The parcel recipe whose location rules fit the matrix parcel: a residential area, its access."""
    return Recipe(recipe.slug, recipe.difficulty, recipe.note, ("H",), recipe.access, "typical", "intermedio")


def generate(tables: Tables, seed: int = SEED) -> dict[str, object]:
    rng = random.Random(seed)
    used: set[tuple[str, str, str]] = set()
    condominiums = []
    for index, recipe in enumerate(RECIPES, start=1):
        pool = candidates(tables, location_recipe(recipe), used)
        if not pool:
            raise RuntimeError(f"no published record fits recipe {recipe.slug}")
        location = rng.choice(pool)
        used.add((location.area.municipality, location.area.zone, location.block))
        condominiums.append(condominium(index, recipe, location, tables, rng))
    return {
        "schema_version": SCHEMA_VERSION,
        "fiscal_year": FISCAL_YEAR,
        "seed": seed,
        "generator": "data-pipeline/generate_synthetic_condominiums.py",
        "notice": (
            "Condominios ficticios para capacitación. No son inmuebles ni regímenes reales ni avalúos. "
            "Se ubican en manzanas publicadas en las Tablas de valores 2027 (Decreto 386) para practicar "
            "con datos públicos; los indivisos por autoridad, las áreas comunes y los valores los calcula "
            "packages/motor-valuacion."
        ),
        "condominiums": condominiums,
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--check", action="store_true", help="fail if condominiums.json is not up to date")
    args = parser.parse_args(argv)

    text = parcels.render(generate(parcels.load_tables()))
    if args.check:
        current = OUTPUT.read_text(encoding="utf-8") if OUTPUT.exists() else ""
        if current != text:
            print(f"{OUTPUT.relative_to(REPO)} is out of date: run the generator", file=sys.stderr)
            return 1
        print(f"{OUTPUT.relative_to(REPO)} is up to date")
        return 0
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(text, encoding="utf-8")
    print(f"wrote {OUTPUT.relative_to(REPO)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
