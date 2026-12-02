---
name: verify-leaderboard
description: Launch, check, drive, prove, and bug bash the e2e bench leaderboard (apps/leaderboard, a static Next.js page) with e2e, and capture main-vs-branch screenshots for the PR. Use before claiming a leaderboard change works, when asked to verify, screenshot, or show a before/after of the page, or to bug bash it.
---

# Verify the leaderboard

Read the e2e skill first ([../e2e/SKILL.md](../e2e/SKILL.md), or
`npx e2e guide`). This skill only says what is true of this app. Run every
command from `apps/leaderboard`. The config is `e2e.config.ts` (target
`web`, tests `tests/**/*.e2e.ts`); the screenshots use
`e2e.screens.config.ts` (`screens/**/*.e2e.ts`); the bug bash uses an
untracked `e2e.bugbash.config.ts` (below).

## Launch

The target's `app.command` starts the app on `http://localhost:3100`, where
the page is `/bench` (the base path in `lib/base-path.ts`; tests open it
with `page()` from `tests/support/board.ts`, and `/` redirects to it):
`npm run dev` locally (`reuseExisting: true`, so a dev server you already
run is used), `npm run start` when `CI` is set, which serves the last
`npm run build`. The runner waits for the URL and stops what it started.

- The page is static: it renders `../../results/leaderboard.json` at build
  time and serves it at `/bench/leaderboard.json`. No env, database, or account.
  `GITHUB_TOKEN` only lifts GitHub's rate limit on the header's star count.
- Prefer the production build for anything you look at:
  `npm run build && CI=1 npx e2e run ...`. The dev server shows the
  Next.js badge in the corner and compiles on first visit.
- `APP_URL=<url>` points the config at a leaderboard that is already
  running and starts nothing. That is how main's build is driven for a
  before/after.
- The port is fixed. Another checkout's run on 3100 fails this one with
  `APP_ALREADY_RUNNING`; wait for it, never stop a process you did not
  start.

## Doctor

```bash
npx e2e list                          # loads the config, starts nothing; exit 0 and 14 test-target pairs
npx e2e run tests/page.e2e.ts         # starts the app, pins the hero heading and every section; exit 0
```

`list` failing is the config or a dependency. `LOCATOR_NOT_FOUND` on a
heading is the page itself, or a `results/leaderboard.json` that no longer
has what the section needs (`npm run check-data`). Run Doctor first
whenever anything looks off.

## Drive

Live, over the registered `e2e mcp` server: `open_session`, then
`observe`, the verbs, and `locate` before writing any locator (topic
`mcp`). There are no credentials and no project tools. Resize with the
agent's `resize_viewport`: below 1024px (`lg`) the results table becomes a
list and side-tracking shows one measure.

Scripted: a test under `tests/`, one file per feature in the
[feature map](features/README.md), written to the e2e skill's rules.
`agent.act` drives a flow, locator checks pin its outcome, and every test
reads its expectations from `tests/support/board.ts`, which loads
`results/leaderboard.json`, so no test names a model. Commit the
recordings a run writes under `.e2e/cache/`: CI replays them with no model
call.

## Evidence

Every run writes `.e2e/report.json`. `--trace on` writes
`.e2e/results/<test>/trace.md` for passing tests too, `--video` records
each attempt under the test's `attempt-<n>/`, and `app.screenshot('<name>')`
saves a named frame. The next run clears `.e2e/results/`, Doctor included,
so a proof that must outlive it runs with `--output .e2e/proof/<name>`.

A proof drives the page as a reader does (the column header, the toggle,
the list row, the hero link) and captures the state after it, at desktop
and phone width when the change touches a layout. The page keeps no
state: a sort or a toggle is gone after a reload, and that is correct.

### Before and after on the PR

A visual change gets a `| before | after |` table in `## Testing`
(`writing-pr`): `main` and the branch, same section, same width.
`screens/sections.e2e.ts` captures every section (hero, results, mistakes,
side-tracking, cases, method) at 1280x900 and 390x844.

1. After, from the branch:

   ```bash
   npm run build && CI=1 npx e2e run --config e2e.screens.config.ts --output .e2e/proof/after
   ```

2. Before, from `main`'s production build on another port. Main may have
   no e2e, so the branch's capture drives it through `APP_URL`:

   ```bash
   main=$(mktemp -d)/leaderboard-main
   git worktree add --detach "$main" origin/main
   (cd "$main/apps/leaderboard" && npm ci && npm run build)
   (cd "$main/apps/leaderboard" && npx next start -p 3101) &
   APP_URL=http://localhost:3101 npx e2e run --config e2e.screens.config.ts --output .e2e/proof/before
   ```

3. Name the files by section:

   ```bash
   for side in before after; do
     for f in .e2e/proof/$side/results/*/attempt-1/screenshots/*.png; do
       cp "$f" ".e2e/proof/$side/$(basename "$f" | sed 's/^[0-9]*-//')"
     done
   done
   cmp -s .e2e/proof/before/desktop-results.png .e2e/proof/after/desktop-results.png && echo unchanged
   ```

   The capture is deterministic: reduced motion, UTC, `en-US`, and the
   same data give byte-identical files. `cmp` picks the sections the
   change touched; leave the unchanged ones out of the PR. The header's GitHub star
   count is fetched at build time, so build both sides close together, or
   a new star shows as a change in every section with the header.

4. Put the changed sections in the body and attach each file (`gh` 2.99+
   uploads them and rewrites the paths):

   ```markdown
   | | before | after |
   | --- | --- | --- |
   | desktop | ![before](./.e2e/proof/before/desktop-results.png) | ![after](./.e2e/proof/after/desktop-results.png) |
   | phone | ![before](./.e2e/proof/before/phone-results.png) | ![after](./.e2e/proof/after/phone-results.png) |
   ```

   `gh pr edit <pr> --body-file body.md --attach .e2e/proof/before/desktop-results.png --attach ...`

   An interaction (a sort, a tap, a hover card) is a still of the state
   after it, or a video: `--video` on the test that drives it.

5. Stop the `next start` you started (its pid from `lsof -ti tcp:3101`)
   and `git worktree remove --force "$main"`.

A section that `screens/` does not reach yet (an open hover card, a sorted
table) gets a test there in the same shape.

## Bug bash

Write `e2e.bugbash.config.ts` and leave it untracked. `.e2e/bugbash/` is
already ignored by the root `.gitignore`. Explore the production build:
start it once and let every charter reuse it.

```ts
// e2e.bugbash.config.ts
import type { E2EConfig } from "e2e";
import { web } from "@e2e-dev/web";
import { gateway } from "ai";
import base from "./e2e.config.ts";

const shared: E2EConfig = base;
const context =
  "This is the public e2e bench leaderboard, a static page built from one JSON file. Nothing can be saved, signed in to, or submitted. " +
  "Not bugs: a sort or toggle resets on reload; the header's links leave for e2e.com; scores in the hero are rounded on narrow screens (85% for 85.0%); models with the same score keep rank order; the x axis starts at 0 on the left, so the best models sit top left; cells with no attempts are empty.";
const persona = { model: gateway("openai/gpt-6-luna-fast"), maxSteps: 40, maxModelCalls: 40, context };

export default {
  ...shared,
  tests: [...[shared.tests ?? "tests/**/*.e2e.ts"].flat(), "tests/bugbash/**/*.e2e.ts"],
  // Start it once: npm run build && npx next start -p 3100
  targets: [{ name: "web", engine: web({ reducedMotion: "reduce", locale: "en-US", timezoneId: "UTC" }), app: { url: "http://localhost:3100" } }],
  retries: 0,
  reporters: ["list"],
  agents: {
    default: persona,
    skeptic: { ...persona, system: "Distrust every number, rank, and label on screen; cross-check each against every other place it appears: the hero, the chart, the table, the case matrix, and /leaderboard.json." },
    phone: { ...persona, system: "Resize the viewport to 390 by 844 before anything else, then use the page as a phone reader would: tap, scroll sideways, open rows." },
  },
} satisfies E2EConfig;
```

The charters are in [features/](features/), one block per feature, in the
`slug|target|agent|charter` format topic `bug-bash` step 3 reads. A
finding is a bug once `tests/bugbash/<slug>.e2e.ts` fails on the reported
defect, as topic `bug-bash` step 6 reads it; anything else is the
explorer's claim. The repro tests stay untracked until the bug is fixed.

## Cleanup

The runner stops the app it started; `close_session` stops a session's; a
`next start` or `npm run dev` you started is yours to stop, by its pid,
never `pkill node`. Remove a `main` worktree with `git worktree remove`.
Remove `.e2e/bugbash/<slug>/` for a charter whose findings were all
rejected. Keep `.e2e/proof/`, `.e2e/results/`, `.e2e/report.json`, and
the videos: that is the evidence, and all of it is gitignored except
`.e2e/cache/`.

## Helpers

None beyond `e2e.screens.config.ts` and `screens/sections.e2e.ts`, run as
above. The e2e CLI is the helper.
