# Results

The score chart and the results table share one metric and one
highlighted model. The hero's raster links each model to its row.

## Sub-features

- Chart: score against cost, time, tokens, or steps (the
  `Compare score with` toggle); the x axis is reversed. Hovering or tapping
  a point shows its numbers; the legend picks a model's best point.
- Table (from 1024px): one row per model and effort, ranked by score.
  Each column header sorts; sorting the same column again reverses it.
  Sorting by cost, time, tokens, or steps moves the chart to that metric.
- Phone list (below 1024px): a `sort by` picker and a best/worst-first
  button; tapping a row opens every column for it.
- Hero links: each model's best effort in the hero links to its row
  (`#model-<id>`); on a phone the row opens.

## How to get to it (user POV)

Scroll to `[ results ]`, or `/#results`. The hero is the top of the page.

## Driving it with e2e

`tests/results.e2e.ts`, a `desktop` and a `phone` describe. Locators:
`screen.getByRole('group', 'Compare score with').getByRole('button', 'Time')`,
`screen.getByRole('image', 'Score by average time per attempt')`,
`screen.getByRole('columnheader', 'cost')` with `aria-sort`, its
`getByRole('button')` to sort, `resultsTable(screen)` and `listRows(screen)`
from `tests/support/board.ts`, `screen.getByRole('combobox', 'sort by')`,
`heroLink(screen, model)`. Live walk: `open_session`, `navigate /#results`,
`tap` a column header, `observe`; `resize_viewport` 390x844 for the list.

## Proof

The first table row or list row is the model `tests/support/board.ts`
computes for that sort (`top`, `cheapest`, `worst`), the header's
`aria-sort` says the direction, the chart's image name names the metric,
and the URL hash after a hero link is the model's row id.

## Charters

```
results-numbers|web|skeptic|Starting at /#results, switch the chart between cost, time, tokens and steps and sort the table by each column; check that every score, cost and rank agrees between the hero, the chart points, the legend and the table
results-phone|web|phone|Starting at /#results, sort the list by every option, flip best and worst first, and open several rows; check each row's numbers against its details and the hero links
```

## Gotchas

- The chart starts on cost, so sorting the table by cost changes nothing
  on the chart. A test of that sort switches the chart off cost first, or
  its recording can't replay.
- Ties keep rank order in every sort.
- Only one layout carries the row ids the hero links to, the one on
  screen. A link that goes nowhere at one width and works at the other is
  a bug only if the width is the one on screen.
