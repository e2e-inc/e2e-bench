# e2e bench leaderboard

The public leaderboard for e2e bench. It reads [`results/leaderboard.json`](../../results/leaderboard.json) at build time and renders a static page:

- A score chart against cost, time, tokens or steps. The x axis is reversed, so the best models sit top right. Each model has its own colour, and a line joins its reasoning efforts, from least to most. Hover or tap a point for its effort and numbers. The dotted line joins the best-value models.
- A sortable table that shares the chart's selected metric and hover state
- Wrong attempts by kind of mistake
- Results per case and model, for buggy and clean runs

Below the `lg` breakpoint, the wide tables give way to phone layouts. The leaderboard becomes a list you can sort and tap to open each row. Side-tracking shows one measure at a time. On the chart, tapping a point shows its numbers under the chart. The case matrix keeps the case names pinned while it scrolls sideways.

The same data is served at `/leaderboard.json`.

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3100.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server on port 3100 |
| `npm run build` | Builds the static site |
| `npm run check-data` | Validates `results/leaderboard.json` against its schema and checks that its numbers add up |
| `npm run sample-data` | Overwrites `results/leaderboard.json` with made-up results, marked `"sample": true` |
| `npm run test:e2e` | Runs the e2e tests in `tests/`, starting the dev server if it isn't running |

## Tests

The e2e tests in [`tests/`](tests) run the page in Chromium with [e2e](https://e2e.com/docs). They read their expectations from `results/leaderboard.json`, so they keep passing when the results change.

One file per part of the page, one test per behavior. The agent drives the flows (`agent.act`), and locator checks pin the outcome:

- [`tests/results.e2e.ts`](tests/results.e2e.ts): the ranking, sorting the table, the chart's metric and the hero's links on a desktop, and the list that replaces the table on a phone.
- [`tests/cases.e2e.ts`](tests/cases.e2e.ts): the case matrix's buggy and clean runs.
- [`tests/page.e2e.ts`](tests/page.e2e.ts): the hero and the sections, and `/leaderboard.json`.

The first time, install Chromium with `npx e2e-web install chromium`.

The agent's recordings in `.e2e/cache/` are committed, so a run replays each agent step instead of asking the model again. With every recording in place, a run makes no model calls and needs no `AI_GATEWAY_API_KEY`. A local run records a step that's new or changed, and re-records one that stopped replaying: commit those files with the change. CI only reads them.

`npx e2e run --config e2e.screens.config.ts` screenshots every section at desktop and phone width. The `verify-leaderboard` skill in `.agents/skills/` runs it on `main` and on a branch for a PR's before/after table.

On a pull request that touches this app or `results/leaderboard.json`, [`.github/workflows/leaderboard-e2e.yml`](../../.github/workflows/leaderboard-e2e.yml) builds the site, runs the tests against `next start`, and reruns the ones that failed once. The [`@e2e-dev/github`](https://e2e.com/docs/github) reporter posts the results as one comment on the pull request and updates it on every run. Traces, screenshots and videos are in the run's `e2e-artifacts`.

## Design

The page uses the e2e design system from e2e-site (`apps/design-system`): Cassette type, the e2e colour tokens, no radii or shadows, lowercase UI and bracketed labels. It's dark only, like e2e.com.

Motion follows e2e.com and the design system's motion page:

- The hero draws the scores as a raster: one column of horizontal scan lines per model, as tall as its score, that drifts and lights up around the mouse. The renderer in [`components/motion/`](components/motion) is adapted from e2e.com's hero field.
- Section openers play the eyebrow reveal, the headline line reveal and the fade up as they scroll into view. Rows, bars and matrix cells follow in a stagger. Re-sorting the table slides rows to their new places.
- With reduced motion, everything renders in its end state and the raster is a still frame.

The header is e2e-site's navigation bar, copied into [`components/site/`](components/site) so the page already looks like part of e2e.com. Its links go to e2e.com, and the GitHub star count is fetched at build time (set `GITHUB_TOKEN` to avoid GitHub's rate limit). When e2e-site's navigation changes, copy it again.

[`design-system/`](design-system) is a vendored copy of the tokens, type styles, fonts and the few component classes this app uses. `theme.css` and `typography.css` are verbatim copies. To update them, copy them again from e2e-site rather than editing them here. [`components/logo.tsx`](components/logo.tsx) is the e2e logo from the same package.

## Moving it to the e2e website

The page has no dependencies beyond Next.js, React, Tailwind, the e2e design system and Base UI (`@base-ui/react`, the version e2e-site uses), and it draws the chart in plain SVG. Base UI provides the segmented controls (`components/segmented.tsx`) and the tooltips and infotips (`components/hint.tsx`). To move it:

1. Copy [`lib/leaderboard.ts`](lib/leaderboard.ts) (types and formatting), the files in [`components/`](components) except `logo.tsx` and `site/` (the site's layout renders its own header), and the `--cell-*` variables and motion rules from [`app/globals.css`](app/globals.css). The site already has the design system and the raster helpers in `components/motion/raster.ts`.
2. Load `leaderboard.json` from this repo, or from this site's `/leaderboard.json`.
3. Pass `models` to `<Leaderboard>`, `<ErrorTypes>` and `<CaseMatrix>`. `<CaseMatrix>` also takes `cases`.
