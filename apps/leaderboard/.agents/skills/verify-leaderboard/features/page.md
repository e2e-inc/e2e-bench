# Page and data

The hero, the section headings, the evaluation method, the footer, and
the JSON the page is built from.

## Sub-features

- Hero: `a benchmark for agentic testing.`, the scan-line raster of the
  scores, a `[ sample data ]` note when the data is sample data.
- Sections in order: model performance, errors by type, agent efficiency
  (when the data has side-tracking), results by test case, evaluation
  method.
- Evaluation method: the setup list (cases, attempts, sandbox, agent, app
  commit, updated, data) with a link to `/leaderboard.json`.
- `[ try e2e ]`: a copy button for `npx e2e init`.

## How to get to it (user POV)

`/`. The data is at `/leaderboard.json`.

## Driving it with e2e

`tests/page.e2e.ts`. Locators:
`screen.getByRole('heading', <title>, { level: 2 })`, `request.get('/leaderboard.json')`
with `toMatchSchema`. `screens/sections.e2e.ts` captures every section.

## Proof

Every heading is visible, and `/leaderboard.json` returns every model in
`results/leaderboard.json`.

## Charters

```
page-method|web|skeptic|Starting at /#method, read the evaluation method and the setup list; check every count, date and claim against the results, the case matrix and /leaderboard.json
```

## Gotchas

- The copy button needs clipboard permission, which headless Chromium
  denies unless the target grants it.
