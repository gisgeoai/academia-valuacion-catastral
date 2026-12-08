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
| `src/vida-util.ts` | The cuadro of RCAT art. 48 fr. I: the useful life of each typology, and a refusal for the nine it leaves out |
| `src/catastral.ts` | The total cadastral value: `VCT + VCC`, in pesos with cents and with no minimum |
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
- **The useful life comes from the typology**, through `vidaUtilDeTipologia`. The cuadro is in the
  Reglamento (RCAT art. 48 fr. I), not in the Manual, which only says to look the CDA up «en el
  cuadro de tipologías de construcción». It covers **110** typologies and the 2027 tables price
  **119**: for the nine it leaves out — EQ1, EQ2, ER1, ER2, ES1, ES2, IK4, IQ2, QE3 — the factor of
  age has no basis in the norm, so the lookup answers with an error rather than a number (pending
  num. 20, for the IGECEM). The age of the construction is still a judgment input of the parcel.

## Why no floating point

The Manual rounds each factor to five decimals and each value to two, and `0.1` does not exist in
binary floating point. Figures enter as text (`'31.25'`), are held as exact decimals and are rendered
with `toFixed`. Measurements are normalized to two decimals before any calculation
([section 5](../../docs/reglas-valuacion.md)).

## Usage

```bash
npm ci
npm test          # vitest with coverage; the gate is 90 % (docs/PLAN.md, phase 2)
npm run typecheck
```

## Not here yet

- Condominiums: rules already documented in section 7.
- Mutation testing (the plan asks for ≥ 80 %).
