# Results

The score chart and the results table share one metric and one
highlighted model. The hero's raster links each model to its row.

## Sub-features

- Chart: score against cost, time, tokens, or steps (the
  `Compare score with` toggle); the x axis starts at 0 on the left. Hovering or tapping
  a point shows its numbers; the legend picks a model's best point.
- Table: one row per model and effort, ranked by score.
  Each column header sorts; sorting the same column again reverses it.
  Sorting by cost, time, tokens, or steps moves the chart to that metric.
- Below 1024px the table scrolls sideways under a pinned model column,
  which carries the rank, the model, and its effort on a second line. The headers sort as on a desktop. Once the header row scrolls
  under the navigation, a bar there shows the section's title and a copy
  of the headers until the table ends (`[data-sticky-head]`, with
  `data-stuck` while shown); a header in it sorts too.
- Hero links: each model's best effort in the hero links to its row
  (`#model-<id>`). Below 1024px a tap on a column or its label opens the
  model's numbers in a bottom drawer instead (`heroNumbers(screen,
  model)`); its `see in the table` goes on to the row.

## How to get to it (user POV)

Scroll to `[ results ]`, or `/#results`. The hero is the top of the page.

## Driving it with e2e

`tests/results.e2e.ts`, a `desktop` and a `phone` describe. Locators:
`screen.getByRole('group', 'Compare score with').getByRole('button', 'Time')`,
`screen.getByRole('image', 'Score by average time per attempt')`,
`screen.getByRole('columnheader', 'cost')` with `aria-sort`, its
`getByRole('button')` to sort, `resultsTable(screen)` from
`tests/support/board.ts`, `heroLink(screen, model)`. Live walk:
`open_session`, `navigate /#results`, `tap` a column header, `observe`;
`resize_viewport` 390x844 for the pinned column. Tapping a header that is
off screen scrolls the table to it.

## Proof

The first table row is the model `tests/support/board.ts`
computes for that sort (`top`, `cheapest`, `worst`), the header's
`aria-sort` says the direction, the chart's image name names the metric,
and the URL hash after a hero link is the model's row id.

## Charters

```
results-numbers|web|skeptic|Starting at /#results, switch the chart between cost, time, tokens and steps and sort the table by each column; check that every score, cost and rank agrees between the hero, the chart points, the legend and the table
results-phone|web|phone|Starting at /#results, scroll the table sideways and sort it by every column, twice each; report a model column that scrolls away, a number that slides under the page's edge, rows of unequal height, or a row whose numbers disagree with the hero's drawer
```

## Gotchas

- The chart starts on cost, so sorting the table by cost changes nothing
  on the chart. A test of that sort switches the chart off cost first, or
  its recording can't replay.
- Ties keep rank order in every sort.
- Only one layout carries the row ids the hero links to, the one on
  screen. A link that goes nowhere at one width and works at the other is
  a bug only if the width is the one on screen.
