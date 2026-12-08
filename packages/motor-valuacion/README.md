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

- Locating the VUS: reading the published tables to find the homogeneous area of a block, or the band
  of the main access. That is a repository port, not a formula.
- Construction (`FEC`, `FGC`, `FN`) and condominiums: rules already documented in sections 4 and 7.
- Mutation testing (the plan asks for ≥ 80 %).
