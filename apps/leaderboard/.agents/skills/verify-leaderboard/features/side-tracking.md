# Agent efficiency

How far each model's agent strayed from the shortest path: off-path
pages, extra actions, extra calls, reasoning tokens.

## Sub-features

- The `Attempts` toggle: all, correct, incorrect.
- A table with every measure. Below 1024px it scrolls sideways under a
  pinned model column; a measure's header opens its explanation. Below
  1024px, a bar under the navigation keeps the title and the headers in
  view while the table scrolls up the screen.

## How to get to it (user POV)

Scroll to `[ side-tracking ]`. The section shows only when the data has
side-tracking.

## Driving it with e2e

No test yet. Start one in `tests/side-tracking.e2e.ts`:
`screen.getByRole('group', 'Attempts')`, and the table with the
`attempts` column header.

## Proof

The values for a model match its `sideTracking` in
`results/leaderboard.json` for the selected attempts.

## Charters

```
side-tracking-measures|web|phone|Starting at the agent efficiency section, switch between all, correct and incorrect attempts and scroll the table sideways to every measure; report a model column that scrolls away, a value that does not change when it should or a model missing from a view
```

## Gotchas

- Medians can be 0 for a model that never strayed; that is not missing
  data.
