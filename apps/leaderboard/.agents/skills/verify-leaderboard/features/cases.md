# Results by test case

Every case against every model, for buggy, clean, or decoy runs.

## Sub-features

- The `Variant` toggle: buggy runs, clean runs, decoy runs (decoy only
  when a run has decoys).
- Rows are cases grouped by module (`[ finance ]`, ...); columns are models
  in rank order. A cell reads `correct/attempts` and is coloured all
  correct, flaky, or none correct; hovering shows the model and count.
- On a phone the case column stays pinned while the table scrolls
  sideways.

## How to get to it (user POV)

Scroll to `[ cases ]`, or `/#cases`.

## Driving it with e2e

`tests/cases.e2e.ts`. Locators:
`screen.getByRole('group', 'Variant').getByRole('button', 'clean runs')`
with `aria-pressed`, a case's row as
`screen.getByRole('row').filter({ has: screen.getByRole('rowheader', <case title>) })`,
and its cells by model rank with `getByRole('cell').nth(i)`.

## Proof

The cell for a case and model reads that variant's
`correct/attempts` from `results/leaderboard.json`, and the pressed toggle
names the variant.

## Charters

```
cases-tallies|web|skeptic|Starting at /#cases, switch between buggy, clean and decoy runs; check that each cell's count, colour and hover card agree, and that a model with a high score in the results table is mostly green here
cases-phone|web|phone|Starting at /#cases, scroll the matrix sideways and switch variants; report a case name that scrolls away, a model column you cannot reach, or a cell you cannot read
```

## Gotchas

- An empty cell is a case the model has no attempts for, not a failure.
