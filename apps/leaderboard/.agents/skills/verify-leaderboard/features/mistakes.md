# Errors by type

Wrong attempts per model, split into missed bug, false alarm, skipped
steps, and no verdict.

## Sub-features

- One bar per model, segments per kind; hovering a segment shows
  `<kind>: <count> of <total> attempts`.
- Each kind has an info tip explaining it.

## How to get to it (user POV)

Scroll to `[ mistakes ]`.

## Driving it with e2e

No test yet. Start one in `tests/mistakes.e2e.ts`; `locate` the bars and
the info tips first, since the segments have no accessible name of their
own beyond the hover card.

## Proof

A model's segment counts add up to its wrong attempts in
`results/leaderboard.json` (`errors`).

## Charters

```
mistakes-counts|web|skeptic|Starting at the errors by type section, hover each model's segments; check every count against the model's attempts and score in the results table
```

## Gotchas

- On a phone each model's name and share sit on one line with its bar below, by design.
