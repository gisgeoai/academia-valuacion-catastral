# @academia/motor-valuacion

Deterministic cadastral valuation engine for the Estado de México: pure functions, no UI, no data
access. It is the only place in the project where a cadastral figure is computed
([CLAUDE.md](../../CLAUDE.md) rule 2, [ADR-03](../../docs/PLAN.md)).

Every rule and constant it applies is written out, with its citation, in
[docs/reglas-valuacion.md](../../docs/reglas-valuacion.md). The engine implements that document and
nothing else: it never infers a judgment input and never invents a factor.

## What it does today

| Module | Contents |
| --- | --- |
| `src/decimal.ts` | Exact decimal arithmetic (fixed point over `bigint`), rounding half away from zero at the steps the Manual fixes |
| `src/area.ts` | Area of a rectangular lot (`AB = FeB × FoB`, Manual IV.4.1) |
| `src/terreno.ts` | The seven land factors, the applicable factor with its 0.50000 floor, the applicable unit value and the VCT |
| `src/vus.ts` | Locating the VUS: the homogeneous area of a block, the band of the main access, the lot base and the state of the edition |
| `src/construccion.ts` | The three construction factors, the applicable factor with its floor, the value of each constructive unit and the VCC |
| `src/vuc.ts` | Locating the VUC: the published value of a typology and the unit its quantity is measured in |
| `src/vida-util.ts` | The cuadro of RCAT art. 48 fr. I and the nine typologies the Manual's cuadro adds: the useful life of each of the 119 priced typologies, with its source |
| `src/catastral.ts` | The total cadastral value: `VCT + VCC`, in pesos with cents and with no minimum |
| `src/condominio.ts` | Condominiums: the indiviso of each unit by the order of precedence, and VCUH or VCUV with the common areas shared out |
| `src/edicion.ts` | One rule for the whole engine: which state of an edition may appraise |
| `src/puertos/publicacion.ts` | What both ports share: the edition of a table and where a record is printed |
| `src/puertos/tablas-construccion.ts` | Port of the statewide table of construction values |
| `src/puertos/tablas-suelo.ts` | Port of the published tables: what a record of area and of band looks like, and the four lookups the engine needs |
| `src/adaptadores/tablas-en-memoria.ts` | Adapter that indexes records already read, and refuses a table that breaks an invariant of V4 |
| `src/adaptadores/csv-tablas.ts` | Adapter that reads the **text** of the published CSV of `data/land_values/<year>/` |

```ts
import { toFixed, valorTerreno } from '@academia/motor-valuacion';

const resultado = valorTerreno({
  superficieM2: '250.00',
  frenteM: '8.00',
  fondoM: '31.25',
  posicion: 'intermedio',
  loteBase: { fondoBaseM: '25.00', areaBaseM2: '200.00' },
}, '1800.00');

toFixed(resultado.factores.aplicable, 5);        // '0.86480'
toFixed(resultado.valorUnitarioAplicable, 2);    // '1556.64'
toFixed(resultado.valorCatastralTerreno, 2);     // '389160.00'
```

The result carries every factor, so a lesson can show the step that went wrong, with its rule.

## Where the VUS comes from

The engine reads no file and no database: it asks a port for the records the decree publishes
(ADR-03). An adapter turns the text of the published CSV into those records, and another one indexes
them.

```ts
import { leerAreasPublicadas, leerBandasPublicadas, tablasEnMemoria, ubicarVus } from '@academia/motor-valuacion';

const tablas = tablasEnMemoria({
  ediciones: [{ ejercicio: 2027, estado: 'in_force' }],
  areas: leerAreasPublicadas(textoDeAreas, 2027),   // the caller reads the files
  bandas: leerBandasPublicadas(textoDeBandas, 2027),
});

const resultado = ubicarVus(
  { municipio: '001', ejercicio: 2027, zona: '01', manzana: '028', calleAccesoPrincipal: 'avenida de los fresnos' },
  tablas,
);
if (resultado.ok) {
  resultado.ubicacion.origen;              // 'banda'
  resultado.ubicacion.valorUnitarioSuelo;  // 3411.00, for the whole surface, with no strip of depth
  resultado.ubicacion.loteBase;            // FoB and AB of the area that contains the block
  resultado.ubicacion.fuente?.pagina;      // 3: the page of the decree the figure is printed on
}
```

Not finding a value is a normal outcome of a lesson, not a programming error, so the result is a
discriminated union: `manzana-fuera-de-tabla`, `sin-valor-publicado`, `edicion-no-vigente` and the
rest come back as data a lesson can explain. Three of them are worth knowing about:

- **It appraises only with an edition `in_force`**, or with a `validated` one in explicit practice
  mode, which the result then flags (section 9 num. 1).
- **It never chooses between two bands.** Where the decree publishes the same street of a block with
  two different values — 8 blocks of the 2027 edition — the answer is `banda-ambigua` with both
  candidates, until the caller picks one (pending num. 4 of the rules).
- **It never guesses a street.** The decree prints the street in a column of 38 bytes, so long names
  arrive truncated and one arrives with a letter cut in half. Published data is never corrected: the
  match ignores case, accents and repeated spaces and nothing else, and a lesson offers the published
  streets of the block instead of asking the student to type one.

## Construction, and the whole parcel

Each constructive unit is valued apart, with its own typology, its own VUC and its own factor of
levels, and the VCC is their sum (Manual IV.4.2). `valorCatastral` appraises a parcel whole.

```ts
import { valorCatastral } from '@academia/motor-valuacion';

const resultado = valorCatastral(predio, '1800.00', [
  {
    cantidad: '120.00',
    unidad: 'M2',
    valorUnitarioConstruccion: '5000.00',
    anios: 20,              // ACI, whole years since the construction or the last remodelling
    vidaUtilAnios: 40,      // AVU, one of the six lives of RCAT art. 48 fr. I
    conservacion: 'normal',
    niveles: 2,
    tipologia: 'HB3',       // carried through for the lesson to cite, never used to infer
  },
]);

toFixed(resultado.valorCatastral, 2); // '821160.00'
```

The VUC is located the same way as the VUS, through a port. The decree publishes **one table of
construction values for the whole state**, so the key is just the fiscal year and the typology — no
municipality, no zone, no block:

```ts
import { leerValoresConstruccion, tablasEnMemoria, ubicarVuc } from '@academia/motor-valuacion';

const tablas = tablasEnMemoria({
  ediciones: [{ ejercicio: 2027, estado: 'in_force' }],
  areas,
  bandas,
  valoresConstruccion: leerValoresConstruccion(textoDelCatalogo, 2027), // the caller reads the file
});

const vuc = ubicarVuc({ ejercicio: 2027, tipologia: 'HB3' }, tablas);
if (vuc.ok) {
  vuc.ubicacion.unidad;      // 'M2': the unit the quantity has to be measured in
  vuc.ubicacion.categoria;   // as published, notes included
  vuc.ubicacion.fuente;      // the page of the decree
}
```

The located unit is the one to pass to `valorUnidadConstructiva`, rather than declaring one: that is
how a quantity in m³ stops being multiplied by a value published per m². `tipologiasPublicadas`
returns the 119 typologies of the edition, so a lesson can offer them instead of asking the student
to type a code.

Three things the norm says that are worth knowing:

- **A bad or ruinous grade cancels age and levels**, and with them the 0.40000 floor: the factor of
  the table applies directly, so a ruinous construction stays at 0.08000 (Manual IV.4.2.1, final
  paragraph).
- **That 0.40000 floor never binds with the published tables.** Age floors at 0.60000, the lowest
  grade outside the two excluded ones is 0.75000 and levels are never below 1.00000, so the lowest
  reachable product is 0.45000. It is implemented because the norm states it.
- **The useful life comes from the typology**, through `vidaUtilDeTipologia`. The cuadro of the
  Reglamento (RCAT art. 48 fr. I) covers **110** typologies; the cuadro of the Manual (IV.4.2.1
  num. 1, folio 61, printed as an image) has the same 110 with the same lives plus nine more — EQ1,
  EQ2, ER1, ER2, ES1, ES2, IK4, IQ2, QE3 — which makes exactly the **119** the 2027 tables price.
  The result says which source gave the life (`fuente: 'reglamento-y-manual' | 'solo-manual'`), and
  a code that is in neither still gets an error, not a number. The age of the construction is still
  a judgment input of the parcel.

## Condominiums

A condominium is not a parcel with the value split up: the common areas are **valued apart and
shared out by indiviso** (RCAT art. 64), so each unit is `VCTP + VCTC + VCCP + VCCC`, and a unit of
the vertical part has no private land area at all.

```ts
import { valorCondominio } from '@academia/motor-valuacion';

const resultado = valorCondominio(
  {
    modalidad: 'mixto',
    superficieTerrenoM2: '3824.80', // TT; TC = TT - ΣTP is derived
    unidades: [
      { identificador: 'A0101', parte: 'vertical', construccionesPrivativas: [departamento] },
      { identificador: 'B0001', parte: 'horizontal', areaPrivativaTerrenoM2: '126.00',
        construccionesPrivativas: [casa] },
    ],
    construccionesComunes: [cisterna, caseta], // each with its own typology and its full area
  },
  '700', // VUS
);
```

What is worth knowing before using it:

- **The indiviso follows the order of precedence of RCAT art. 63 fr. IV.** Declare
  `indivisoPorcentaje` on every unit and that is what appraises, with `origenIndivisos` saying
  whether it comes from the memoria descriptiva or from the assembly. Declare it on none and the
  engine computes method c). Declaring it on some and not others is an error: the engine does not
  mix a declared indiviso with a computed one.
- **The indivisos have to close at 100 %** and the tolerance is a parameter, because no source says
  what to do when they do not (`toleranciaCierre`, one hundredth of a point by default, pending
  num. 11). In practice mode a declaration that does not close falls back to method c) with a
  warning instead of refusing.
- **For a mixed condominium the Reglamento and the Manual give different formulas**, and the
  Manual's own worked example follows the Reglamento's. The engine does that, and
  `indivisoMixtoDelManual` gives the Manual's literal reading (pending num. 21, section 7.2).
- **The land of each unit is valued with the bare VUS**, as RCAT art. 64 and the Manual write it.
  `factoresDeTerreno` applies the factors of the matrix parcel instead, which is the reading of
  CFEM art. 199 (pending num. 12); it needs `predioMatriz`.
- **Each share, rounded to two decimals, does not add up to the whole.** The engine computes every
  unit on its own and does not distribute the residue, because no source says who absorbs it
  (pending num. 22). The Manual's printed example hands it to the last units.
- `indivisosPorValor` computes the check of RCAT art. 63 fr. IV, `PIN = (VCU / ΣVCU) × 100`. It is a
  check: «el indiviso elegido [...] es invariable».

The 25-unit mixed condominium the Manual works out is a test
([`test/condominio-manual.test.ts`](test/condominio-manual.test.ts)). The engine reproduces its
indivisos, surfaces and private construction values exactly; the five figures that differ, by cents,
are each explained in section 5.1 of the rules.

## Why no floating point

The Manual rounds each factor to five decimals and each value to two, and `0.1` does not exist in
binary floating point. Figures enter as text (`'31.25'`), are held as exact decimals and are rendered
with `toFixed`. Measurements are normalized to two decimals before any calculation
([section 5](../../docs/reglas-valuacion.md)).

## Usage

```bash
npm ci
npm test              # vitest with coverage; the gate is 90 % (docs/PLAN.md, phase 2)
npm run typecheck
npm run test:mutation # Stryker; the gate is a mutation score of 80 %, about two minutes
```

## Expected results of the synthetic parcels and condominiums

`scripts/casos-sinteticos.ts` appraises every parcel of `data/synthetic/<year>/parcels.json` with
the public surface of this package (locate the VUS, each VUC and its useful life, then
`valorCatastral`) and writes `expected_results.json` next to it: `npm run casos`, or
`npm run casos -- --check`. It composes and serializes; it computes nothing of its own. It lives in
`scripts/` because it reads files, which `src/` never does.

`test/casos-sinteticos.test.ts` fails when the committed file differs from what the engine computes
today, when a parcel does not end the way its recipe says, or when a result does not show what its
recipe claims to teach. It reads `data/`, so, like `tablas-publicadas.test.ts`, it is left out of
the mutation run.

`scripts/casos-condominios.ts` does the same for `condominiums.json`: it locates the VUS of the
matrix parcel and each VUC and useful life with the same helpers, calls `valorCondominio`, and
writes `expected_condominium_results.json`. The same `npm run casos` writes both files, and
`test/casos-condominios.test.ts` holds the same three promises for the condominiums. In practice
mode — the 2027 edition is `validated` — the indivisos of a memoria that do not close are recomputed
by method c) with a warning, as section 7.2 of the rules says; an incomplete declaration is still an
error.

## The two gates

Coverage says a line ran. **Mutation testing says a test would have noticed if that line were
wrong**, which is the question that matters here: a surviving mutant is a change to a cadastral
figure that the suite lets through.

Current score: **90.08 %** over 1,412 mutants, against the 80 % the plan asks for. It runs as a job
of its own in CI, so a red score can be told apart from a failing test at a glance.

Two kinds of survivor are left, and they mean different things:

- **The wording of error messages**, 68 of the 131. The tests assert that a refusal happens and
  which code it carries, not its prose: the prose is explanatory text for lessons, and asserting it
  everywhere would make the suite brittle without protecting a single figure.
- **Equivalent mutants**, which no test can kill because the mutated code behaves identically. The
  ones found so far are marked in place with `// Stryker disable next-line` and their reason, and
  most say something worth knowing about the norm's formulas: at exactly 3.50 m of frontage, exactly
  the base depth or exactly the base area, the general formula already gives 1.00000, so those
  guards are shortcuts rather than rules.

## Not here yet

