#!/usr/bin/env python3
"""Generate the synthetic parcels of the academy from the published 2027 tables.

Usage:
    python3 data-pipeline/generate_synthetic_parcels.py           # write data/synthetic/2027/parcels.json
    python3 data-pipeline/generate_synthetic_parcels.py --check   # fail if the file is not up to date

What it produces: the **inputs** of each exercise (where the parcel is, what was measured and what
the appraiser declared), never a value. The expected result of each parcel is computed afterwards by
packages/motor-valuacion (`npm run casos` in that package), which is the only place a cadastral
value is computed (CLAUDE.md rule 2, ADR-03).

How: each parcel comes from a recipe that says what it teaches (a position, a factor, an access
rule, an edge case). A seeded generator only chooses where the recipe lands (municipality, zone,
block, street) among the published records that fit it, and the measurements inside the ranges the
recipe fixes. Same seed and same tables, same file, byte for byte.

Rules it keeps:
- Fictitious parcels on published blocks: the key starts with SYN- (migration 0002) and nothing in
  the file is a real property, an owner or an institutional record. Published data is used as
  printed: street names are not expanded or corrected.
- The appraiser's judgment inputs (docs/reglas-valuacion.md section 3.5) are declared here, because
  the engine never infers them.
- No geometry yet: synthetic cartography belongs to modules 2-3 and DESIGN.md criterion D-04.
"""

from __future__ import annotations

import argparse
import csv
import json
import random
import sys
import unicodedata
from dataclasses import dataclass, field
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
FISCAL_YEAR = 2027
SEED = 2027
LAND_DIR = REPO / "data" / "land_values" / str(FISCAL_YEAR)
CATALOG_DIR = REPO / "data" / "catalogs" / str(FISCAL_YEAR)
OUTPUT = REPO / "data" / "synthetic" / str(FISCAL_YEAR) / "parcels.json"
SCHEMA_VERSION = 1

CENT = Decimal("0.01")

#: Priced typologies whose useful life only the Manual's cuadro gives (IV.4.2.1 num. 1, folio 61): the
#: Reglamento's cuadro (RCAT art. 48 fr. I) leaves them out. Only the recipe that teaches it uses one.
TYPOLOGIES_ONLY_IN_MANUAL = frozenset({"EQ1", "EQ2", "ER1", "ER2", "ES1", "ES2", "IK4", "IQ2", "QE3"})

#: A street name that no published band carries, for the recipe whose main access has no band.
STREET_WITHOUT_BAND = "CALLE SINTETICA SIN BANDA"

POSITIONS = ("interior", "intermedio", "esquinero", "frentes-no-contiguos", "cabecero", "manzanero")
GRADES = ("bueno", "normal", "regular", "malo", "ruinoso")


# --------------------------------------------------------------------------- published records


@dataclass(frozen=True)
class Area:
    municipality: str
    zone: str
    code: str
    kind: str
    blocks: tuple[str, ...]
    frontage_m: Decimal
    depth_m: Decimal
    lot_area_m2: Decimal
    value_per_m2: Decimal


@dataclass(frozen=True)
class Band:
    municipality: str
    zone: str
    code: str
    street: str
    blocks: tuple[str, ...]
    value_per_m2: Decimal


@dataclass(frozen=True)
class Typology:
    code: str
    unit: str


@dataclass
class Tables:
    municipality_names: dict[str, str]
    areas: list[Area]
    bands: list[Band]
    typologies: dict[str, Typology]
    #: (municipality, zone, block) -> area
    area_of_block: dict[tuple[str, str, str], Area] = field(default_factory=dict)
    #: (municipality, zone, block) -> bands that list the block
    bands_of_block: dict[tuple[str, str, str], list[Band]] = field(default_factory=dict)


def read_rows(path: Path) -> list[dict[str, str]]:
    with path.open(newline="", encoding="utf-8") as handle:
        return list(csv.DictReader(handle))


def load_tables() -> Tables:
    names = {
        row["cadastral_code"]: row["name_inegi"] for row in read_rows(CATALOG_DIR / "municipalities.csv")
    }
    areas: list[Area] = []
    bands: list[Band] = []
    for folder in sorted(p for p in LAND_DIR.iterdir() if (p / "homogeneous_areas.csv").exists()):
        for row in read_rows(folder / "homogeneous_areas.csv"):
            areas.append(
                Area(
                    municipality=row["municipality_code"],
                    zone=row["zone"],
                    code=row["cod"],
                    kind=row["area_type"],
                    blocks=tuple(row["blocks"].split("|")),
                    frontage_m=Decimal(row["frontage_m"]),
                    depth_m=Decimal(row["depth_m"]),
                    lot_area_m2=Decimal(row["lot_area_m2"]),
                    value_per_m2=Decimal(row["value_per_m2"]),
                )
            )
        for row in read_rows(folder / "value_bands.csv"):
            bands.append(
                Band(
                    municipality=row["municipality_code"],
                    zone=row["zone"],
                    code=row["cod"],
                    street=row["street_name"],
                    blocks=tuple(row["blocks"].split("|")),
                    value_per_m2=Decimal(row["value_per_m2"]),
                )
            )
    typologies = {
        row["code"]: Typology(row["code"], row["unit"])
        for row in read_rows(CATALOG_DIR / "construction_unit_values.csv")
    }
    tables = Tables(names, areas, bands, typologies)
    for area in areas:
        for block in area.blocks:
            tables.area_of_block[(area.municipality, area.zone, block)] = area
    for band in bands:
        for block in band.blocks:
            tables.bands_of_block.setdefault((band.municipality, band.zone, block), []).append(band)
    return tables


def normalize_street(street: str) -> str:
    """Same comparison as normalizaCalle in the engine: upper case, no accents, single spaces."""
    without_marks = "".join(
        ch for ch in unicodedata.normalize("NFD", street) if unicodedata.category(ch) != "Mn"
    )
    return " ".join(without_marks.upper().split())


# --------------------------------------------------------------------------- recipes


@dataclass(frozen=True)
class BuildingSpec:
    """One constructive unit: the typologies it may take and the ranges of its judgment inputs."""

    typologies: tuple[str, ...]
    age_years: tuple[int, int]
    conservation: str
    levels: tuple[int, int]
    #: For M2: share of the land surface the footprint covers. Ignored for other units.
    footprint_share: tuple[str, str] = ("0.40", "0.70")
    #: For ML and M3: range of the quantity in its own unit.
    quantity: tuple[str, str] | None = None


@dataclass(frozen=True)
class Recipe:
    slug: str
    difficulty: int
    note: str
    #: First letter of the published area type: H, C, I, A ...
    area_kinds: tuple[str, ...]
    #: How the main access relates to the bands of the block (see `pick_location`).
    access: str
    land: str
    position: str
    shape: str = "regular"
    buildings: tuple[BuildingSpec, ...] = ()
    #: 'ok', or the code of the error the engine must answer with.
    expected_outcome: str = "ok"
    #: What the expected result must show; checked by packages/motor-valuacion/test/casos-sinteticos.test.ts.
    teaches: tuple[str, ...] = ()


HOUSE = BuildingSpec(("HB1", "HB2", "HC1", "HC2"), (5, 30), "normal", (1, 2))

RECIPES: tuple[Recipe, ...] = (
    # Difficulty 1: the general formula with one factor at a time.
    Recipe("lote-tipo", 1,
           "El predio mide lo mismo que el lote base de su área: todos los factores del terreno valen 1.00000.",
           ("H",), "none", "base", "intermedio", teaches=("land-factor-one",)),
    Recipe("casa-intermedia", 1,
           "Predio intermedio con una casa: valor del suelo más valor de la construcción.",
           ("H",), "none", "typical", "intermedio", buildings=(HOUSE,)),
    Recipe("fondo-excedente", 1,
           "El fondo medido supera el fondo base: el factor de fondo baja de 1.00000.",
           ("H",), "none", "deep", "intermedio", teaches=("depth-below-one",)),
    Recipe("frente-angosto", 1,
           "Frente menor de 3.50 m: el factor de frente es Fe / 3.50.",
           ("H",), "none", "narrow", "intermedio", teaches=("frontage-below-one",)),
    Recipe("superficie-excedente", 1,
           "La superficie supera el área base: el factor de área baja de 1.00000.",
           ("H",), "none", "large", "intermedio", teaches=("area-below-one",)),
    # Difficulty 2: the position in the block.
    Recipe("esquinero", 2,
           "Predio en esquina: factor de posición 1.10.",
           ("H",), "none", "typical", "esquinero", buildings=(HOUSE,)),
    Recipe("cabecero-fondo-doble", 2,
           "Cabecero con el doble del fondo base: el fondo se mide al 50 % y el factor de fondo vale 1.00000.",
           ("H",), "none", "double_depth", "cabecero", teaches=("depth-halved-one",)),
    Recipe("manzanero", 2,
           "Predio que ocupa toda la manzana: factor de posición 1.30 y fondo al 50 %.",
           ("H",), "none", "large", "manzanero"),
    Recipe("frentes-no-contiguos", 2,
           "Frentes a dos calles no contiguas: factor de posición 1.10 y fondo al 50 %.",
           ("H",), "none", "deep", "frentes-no-contiguos"),
    Recipe("interior", 2,
           "Predio interior, sin frente a la calle: factor 0.50 exacto, que anula los demás factores del terreno.",
           ("H",), "none", "interior", "interior", buildings=(HOUSE,), teaches=("interior-half",)),
    # Difficulty 3: shape, slope and restriction, all judgment or documented inputs.
    Recipe("irregular", 3,
           "Predio irregular: el factor de irregularidad usa el área inscrita (criterio del valuador).",
           ("H",), "none", "irregular", "intermedio", shape="irregular", teaches=("irregular-below-one",)),
    Recipe("pendiente", 3,
           "Predio con desnivel respecto a la calle: factor de topografía con la altura H.",
           ("H",), "none", "slope", "intermedio", buildings=(HOUSE,), teaches=("slope-below-one",)),
    Recipe("restriccion-parcial", 3,
           "Parte del predio está restringida por dictamen oficial: factor de restricción con el área aprovechable.",
           ("H",), "none", "restricted", "intermedio", teaches=("restriction-below-one",)),
    Recipe("restriccion-total", 3,
           "El dictamen oficial no deja área aprovechable: factor de restricción 0.50.",
           ("H",), "none", "restricted_total", "intermedio", teaches=("restriction-half",)),
    Recipe("piso-del-terreno", 3,
           "Varios deméritos juntos llevan el producto por debajo de 0.50000: se aplica el piso.",
           ("H",), "none", "land_floor", "intermedio", shape="irregular", teaches=("land-floor",)),
    # Difficulty 2-4: where the VUS comes from.
    Recipe("banda", 2,
           "El acceso principal da a una calle con banda de valor: el VUS de la banda aplica a todo el predio.",
           ("H", "C"), "band", "typical", "intermedio", buildings=(HOUSE,), teaches=("from-band",)),
    Recipe("banda-repetida", 3,
           "El decreto publica la calle en dos bandas con el mismo valor: se usa ese valor y se avisa.",
           ("H", "C"), "band_repeated", "typical", "intermedio", teaches=("from-band", "warning:banda-repetida")),
    Recipe("acceso-no-declarado", 3,
           "La manzana tiene bandas pero no se declaró el acceso principal: se usa el área y se avisa qué calles tienen banda.",
           ("H", "C"), "access_undeclared", "typical", "intermedio",
           teaches=("from-area", "warning:acceso-no-declarado")),
    Recipe("calle-sin-banda", 3,
           "El acceso principal da a una calle sin banda en esa manzana: se usa el área de la manzana.",
           ("H", "C"), "street_without_band", "typical", "intermedio",
           teaches=("from-area", "warning:calle-sin-banda")),
    Recipe("banda-ambigua", 4,
           "La misma calle aparece en dos bandas con valores distintos: el motor no elige y pide la banda.",
           ("H", "C"), "band_ambiguous", "typical", "intermedio", expected_outcome="banda-ambigua"),
    Recipe("banda-ambigua-elegida", 4,
           "La banda ambigua, resuelta: el valuador declara el código de la banda que corresponde al predio.",
           ("H", "C"), "band_ambiguous_resolved", "typical", "intermedio", teaches=("from-band",)),
    Recipe("manzana-nueva", 4,
           "Manzana creada durante el ejercicio: toma el VUS del área que la contiene (CFEM art. 198 Bis).",
           ("H",), "new_block", "typical", "intermedio", teaches=("warning:manzana-nueva",)),
    Recipe("manzana-fuera-de-tabla", 4,
           "La manzana no está publicada y no se declaró manzana nueva: no hay valor.",
           ("H",), "block_off_table", "typical", "intermedio", expected_outcome="manzana-fuera-de-tabla"),
    # Difficulty 2-4: the construction.
    Recipe("unidades-de-medida", 3,
           "Tres unidades constructivas, cada una medida en la unidad de su tipología: casa en m², barda en m y cisterna en m³.",
           ("H",), "none", "typical", "intermedio",
           buildings=(
               HOUSE,
               BuildingSpec(("EC2",), (3, 15), "normal", (1, 1), quantity=("20.00", "60.00")),
               BuildingSpec(("EA1",), (3, 15), "normal", (1, 1), quantity=("5.00", "15.00")),
           ),
           teaches=("units-m2-ml-m3",)),
    Recipe("edad-mayor-a-vida-util", 3,
           "Construcción con más años que su vida útil: el factor de edad se queda en el piso de 0.60000.",
           ("H",), "none", "typical", "intermedio",
           buildings=(BuildingSpec(("HA1", "HA2"), (25, 40), "regular", (1, 1)),),
           teaches=("age-floor",)),
    Recipe("edificio-de-niveles", 3,
           "Edificio de varios niveles en buen estado: el factor de niveles crece 0.002 por nivel sobre dos.",
           ("C", "H"), "none", "typical", "intermedio",
           buildings=(BuildingSpec(("CC2", "HD2"), (5, 20), "bueno", (6, 10)),),
           teaches=("levels-above-one",)),
    Recipe("conservacion-mala", 3,
           "Conservación mala: edad y niveles valen 1.00000 y se aplica directo el 0.40 de la tabla.",
           ("H",), "none", "typical", "intermedio",
           buildings=(BuildingSpec(("HB1", "HC1"), (30, 50), "malo", (2, 3)),),
           teaches=("bad-grade-direct",)),
    Recipe("ruinosa", 4,
           "Construcción ruinosa de varios niveles: el factor es 0.08000 sin piso.",
           ("H",), "none", "typical", "intermedio",
           buildings=(BuildingSpec(("HC2", "HD1"), (20, 50), "ruinoso", (5, 8)),),
           teaches=("ruinous-direct",)),
    Recipe("tipologia-solo-en-manual", 4,
           "Tipología que el cuadro del Reglamento no incluye: su vida útil sale del cuadro del Manual Catastral (IV.4.2.1 núm. 1).",
           ("H",), "none", "typical", "intermedio",
           buildings=(HOUSE, BuildingSpec(("EQ1",), (5, 15), "normal", (1, 1))),
           teaches=("useful-life-from-manual",)),
    # Other land uses.
    Recipe("comercial", 2,
           "Local comercial en un área de uso comercial.",
           ("C",), "none", "typical", "esquinero",
           buildings=(BuildingSpec(("CA2", "CB1", "CB2"), (5, 25), "normal", (1, 2)),)),
    Recipe("industrial", 2,
           "Nave industrial en un área de uso industrial.",
           ("I",), "none", "typical", "intermedio",
           buildings=(BuildingSpec(("IB1", "IB2", "IC1"), (5, 30), "normal", (1, 1)),)),
    Recipe("rustico", 2,
           "Predio rústico de uso agrícola: misma fórmula general, sin construcción.",
           ("A",), "none", "rural", "intermedio"),
    # Difficulty 5: everything at once.
    Recipe("integrador", 5,
           "Caso integrador: banda de valor, esquina, forma irregular, desnivel y dos construcciones.",
           ("H", "C"), "band", "irregular_slope", "esquinero", shape="irregular",
           buildings=(HOUSE, BuildingSpec(("EC3",), (5, 20), "regular", (1, 1), quantity=("15.00", "40.00"))),
           teaches=("from-band",)),
)


# --------------------------------------------------------------------------- choosing a location


def lot_fits(area: Area, kinds: tuple[str, ...]) -> bool:
    """Published lots that make a sensible exercise for the kind of area."""
    if area.kind[0] not in kinds or area.value_per_m2 <= 0:
        return False
    if area.kind[0] == "A":
        return area.lot_area_m2 <= Decimal(20000)
    if area.kind[0] == "I":
        return area.lot_area_m2 <= Decimal(5000) and area.frontage_m >= 10
    return Decimal(6) <= area.frontage_m <= Decimal(30) and Decimal(12) <= area.depth_m <= Decimal(60)


@dataclass(frozen=True)
class Location:
    area: Area
    block: str
    street: str | None = None
    band_code: str | None = None
    new_block_area: str | None = None


def street_groups(tables: Tables, key: tuple[str, str, str]) -> dict[str, list[Band]]:
    groups: dict[str, list[Band]] = {}
    for band in tables.bands_of_block.get(key, []):
        groups.setdefault(normalize_street(band.street), []).append(band)
    return groups


def unpublished_block(tables: Tables, area: Area) -> str:
    """The highest three-digit block number the zone of the area does not publish."""
    for number in range(999, 0, -1):
        block = f"{number:03d}"
        if (area.municipality, area.zone, block) not in tables.area_of_block:
            return block
    raise RuntimeError(f"zone {area.zone} of {area.municipality} publishes every block")


def candidates(tables: Tables, recipe: Recipe, used: set[tuple[str, str, str]]) -> list[Location]:
    found: list[Location] = []
    for area in tables.areas:
        if not lot_fits(area, recipe.area_kinds):
            continue
        if recipe.access in ("new_block", "block_off_table"):
            block = unpublished_block(tables, area)
            new = area.code if recipe.access == "new_block" else None
            found.append(Location(area, block, new_block_area=new))
            continue
        for block in area.blocks:
            key = (area.municipality, area.zone, block)
            if key in used:
                continue
            groups = street_groups(tables, key)
            if recipe.access == "none":
                if not groups:
                    found.append(Location(area, block))
            elif recipe.access == "access_undeclared":
                if groups:
                    found.append(Location(area, block))
            elif recipe.access == "street_without_band":
                if groups:
                    found.append(Location(area, block, street=STREET_WITHOUT_BAND))
            else:
                for bands in groups.values():
                    values = {band.value_per_m2 for band in bands}
                    street = bands[0].street
                    if recipe.access == "band" and len(bands) == 1 and bands[0].value_per_m2 > 0:
                        found.append(Location(area, block, street=street))
                    elif recipe.access == "band_repeated" and len(bands) > 1 and len(values) == 1:
                        found.append(Location(area, block, street=street))
                    elif recipe.access == "band_ambiguous" and len(values) > 1:
                        found.append(Location(area, block, street=street))
                    elif recipe.access == "band_ambiguous_resolved" and len(values) > 1:
                        code = sorted(band.code for band in bands)[0]
                        found.append(Location(area, block, street=street, band_code=code))
    return found


# --------------------------------------------------------------------------- measurements


def cents(value: Decimal) -> Decimal:
    return value.quantize(CENT, rounding=ROUND_HALF_UP)


def between(rng: random.Random, low: str | Decimal, high: str | Decimal) -> Decimal:
    """A measurement with two decimals, drawn uniformly in whole cents.

    scaleb keeps the exponent at -2, so 101.60 stays 101.60; dividing by 100 would give 101.6.
    """
    lo = int(Decimal(low) * 100)
    hi = int(Decimal(high) * 100)
    return Decimal(rng.randint(lo, hi)).scaleb(-2)


def scaled(rng: random.Random, base: Decimal, low: str, high: str) -> Decimal:
    return cents(base * between(rng, low, high))


def land_inputs(profile: str, area: Area, rng: random.Random) -> dict[str, str]:
    """Frontage, depth, surface and the optional judgment inputs of one land profile.

    These are survey measurements of a fictitious parcel, chosen inside ranges that make the factor
    the recipe teaches show up. None of them is a value: the engine computes every factor.
    """
    feb, fob = area.frontage_m, area.depth_m
    extra: dict[str, Decimal] = {}
    if profile == "base":
        fe, fo = feb, fob
    elif profile in ("typical", "slope", "restricted", "restricted_total"):
        fe, fo = scaled(rng, feb, "0.90", "1.20"), scaled(rng, fob, "0.80", "1.00")
    elif profile == "deep":
        fe, fo = scaled(rng, feb, "0.90", "1.10"), scaled(rng, fob, "1.30", "1.80")
    elif profile == "narrow":
        fe, fo = between(rng, "2.50", "3.30"), fob
    elif profile == "large":
        fe, fo = scaled(rng, feb, "1.50", "2.00"), scaled(rng, fob, "1.50", "2.00")
    elif profile == "double_depth":
        fe, fo = feb, fob * 2
    elif profile == "interior":
        fe, fo = between(rng, "1.20", "3.00"), scaled(rng, fob, "0.80", "1.00")
    elif profile in ("irregular", "irregular_slope"):
        fe, fo = scaled(rng, feb, "0.90", "1.10"), scaled(rng, fob, "0.80", "1.00")
    elif profile == "land_floor":
        fe, fo = between(rng, "2.00", "2.50"), scaled(rng, fob, "2.50", "3.00")
    elif profile == "rural":
        fe, fo = scaled(rng, feb, "0.80", "1.20"), scaled(rng, fob, "0.80", "1.50")
    else:
        raise ValueError(f"unknown land profile: {profile}")

    if profile == "interior":
        # The frontage of an interior parcel is the width of its passage to the street, not a side
        # of the lot, so the surface is surveyed on its own.
        surface = scaled(rng, area.lot_area_m2, "0.80", "1.00")
    else:
        surface = cents(fe * fo)
    if profile in ("irregular", "irregular_slope", "land_floor"):
        # The measured frontage and depth bound the inscribed rectangle; the rest is the irregular part.
        extra["inscribed_area_m2"] = surface
        share = ("1.60", "2.00") if profile == "land_floor" else ("1.15", "1.35")
        surface = scaled(rng, surface, *share)
    if profile in ("slope", "irregular_slope", "land_floor"):
        extra["slope_height_m"] = between(rng, "1.50", "4.00")
    if profile == "restricted":
        extra["usable_area_m2"] = scaled(rng, surface, "0.50", "0.80")
    if profile == "restricted_total":
        extra["usable_area_m2"] = Decimal("0.00")

    land = {"frontage_m": fe, "depth_m": fo, "area_m2": surface, **extra}
    return {name: str(cents(value)) for name, value in land.items()}


def building_inputs(spec: BuildingSpec, tables: Tables, surface: Decimal, rng: random.Random) -> dict[str, object]:
    typology = tables.typologies[rng.choice(spec.typologies)]
    levels = rng.randint(*spec.levels)
    if typology.unit == "M2":
        footprint = scaled(rng, surface, *spec.footprint_share)
        quantity = cents(footprint * levels)
    else:
        if spec.quantity is None:
            raise ValueError(f"{typology.code} is measured in {typology.unit}: the recipe needs a quantity range")
        quantity = between(rng, *spec.quantity)
    return {
        "typology": typology.code,
        "unit": typology.unit,
        "quantity": str(quantity),
        "age_years": rng.randint(*spec.age_years),
        "conservation": spec.conservation,
        "levels": levels,
    }


# --------------------------------------------------------------------------- the file


def parcel(index: int, recipe: Recipe, location: Location, tables: Tables, rng: random.Random) -> dict[str, object]:
    area = location.area
    land: dict[str, object] = {"position": recipe.position, "shape": recipe.shape}
    land.update(land_inputs(recipe.land, area, rng))
    surface = Decimal(str(land["area_m2"]))
    buildings = [building_inputs(spec, tables, surface, rng) for spec in recipe.buildings]
    return {
        "synthetic_key": f"SYN-{FISCAL_YEAR}-P{index:03d}",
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
        "land": land,
        "buildings": buildings,
    }


def generate(tables: Tables, seed: int = SEED) -> dict[str, object]:
    rng = random.Random(seed)
    used: set[tuple[str, str, str]] = set()
    parcels = []
    for index, recipe in enumerate(RECIPES, start=1):
        pool = candidates(tables, recipe, used)
        if not pool:
            raise RuntimeError(f"no published record fits recipe {recipe.slug}")
        location = rng.choice(pool)
        used.add((location.area.municipality, location.area.zone, location.block))
        parcels.append(parcel(index, recipe, location, tables, rng))
    return {
        "schema_version": SCHEMA_VERSION,
        "fiscal_year": FISCAL_YEAR,
        "seed": seed,
        "generator": "data-pipeline/generate_synthetic_parcels.py",
        "notice": (
            "Predios ficticios para capacitación. No son inmuebles reales ni avalúos. Se ubican en "
            "manzanas publicadas en las Tablas de valores 2027 (Decreto 386) para practicar con datos "
            "públicos; los resultados esperados los calcula packages/motor-valuacion."
        ),
        "parcels": parcels,
    }


def render(document: dict[str, object]) -> str:
    return json.dumps(document, ensure_ascii=False, indent=2) + "\n"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--check", action="store_true", help="fail if parcels.json is not up to date")
    args = parser.parse_args(argv)

    text = render(generate(load_tables()))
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
