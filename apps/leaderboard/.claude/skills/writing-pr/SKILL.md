---
name: writing-pr
description: Use when writing or editing a pull request title or body for the leaderboard app (apps/leaderboard), and after every push to a branch that has an open leaderboard PR - a fix, a review change, a rebase that changes behavior, new results data - to bring the PR description back in line with the change.
metadata:
  internal: true
---

# Writing a PR title and body

The PR body is the source of truth for the change. A reviewer reads it
before the diff and should finish it knowing what changed, why, how it
works, and what proves it. The diff then confirms what the body already
said.

## Source of truth

- The body describes the head commit, always. A push that changes behavior,
  layout, scope, or a number the page shows updates the body in the same
  step (`gh pr edit --body-file`), before the reply on any review thread.
- The body covers everything the diff does and claims nothing else. A
  reviewer reports a behavior change the body skips, or a claim the diff
  does not back, as a finding.
- Evidence comes from the head. When a push could change a screenshot, a
  recording, or pasted output, capture it again or delete it.
- Nothing a reviewer needs lives only in a review thread, a commit message,
  or a chat. Fold a decision made in review into the body.
- Every edit to the body, the first draft and each later update, gets the
  [unslop](unslop.md) pass before it is posted ("Voice" below).

## After every push to an open PR

This applies to every push, whichever skill or task produced it: a review
fix, a follow-up the human asked for, a babysit round, a rebase that
resolved a conflict by changing code.

1. `body=$(mktemp) && gh pr view --json body -q .body > "$body"`. No PR for
   the branch means nothing to do.
2. Read the body against what the push changed
   (`git diff <previous head>..HEAD`), section by section:
   - `## Why`: still the reason, if the approach changed.
   - `## What`: still what a visitor sees and can do? A new control, a
     changed default metric or sort, a section added or dropped, a
     breakpoint that moved.
   - `## How it works`: a step for each new moving part, steps for removed
     code deleted, code refs still pointing at the right lines.
   - `## Testing`: capture again, or remove, any screenshot, recording, or
     output the push could have changed. Never leave evidence from an
     older head.
   - Title: still names the outcome.
3. Run the [unslop](unslop.md) pass on every sentence you added or changed,
   and on the neighbors it no longer fits with.
4. `gh pr edit <pr> --body-file "$body"`, with `--attach` for new media,
   before replying on review threads.
5. Nothing to change (a typo, a lint fix, a tweak the body does not
   describe)? Leave it. Do not append a changelog or an "Updates" section.
   The body describes the change as it stands.

A change to how the PR works that is not in the body is a defect in the PR,
the same as a failing check.

## Title

- A plain sentence in the imperative that names the outcome, matching
  `git log`: `Make the leaderboard readable and usable on mobile`,
  `Keep model names readable in the results-by-test-case chart`. No
  Conventional Commits prefix. PRs squash-merge with the number appended,
  so the title is the commit.
- Name the outcome, not the activity. "Show every reasoning effort on the
  leaderboard", not "leaderboard changes" or "update score chart".
- e2e team members end the title with the Linear ticket the PR resolves:
  `Keep model names readable in the case matrix (ENG-123)`. Linear links
  the PR from the id and closes the ticket on merge. Finding the ticket:
  - With a Linear tool (plugin, MCP server, CLI), search for it yourself by
    the branch name and the change's keywords. Use a ticket only when it
    clearly covers this change.
  - Without one, or when the search finds nothing or several candidates,
    ask the user for the ticket id. Never guess an id, and do not create a
    ticket unasked. If they say there is none, leave the title without one.

## Body

These sections, in this order. Keep each one short, and drop
`## How it works` and `## Not in this PR` when they would be empty.

### `## Why`

The problem that led here: what a visitor could not see or do, the request,
the number that was wrong. Then what this does about it, in one sentence.

### `## What`

The change as a visitor meets it, by section of the page: hero, score
chart, leaderboard table, mistakes chart, side-tracking, case matrix,
header. Concrete nouns: the control, the metric, the breakpoint, the label.

- Say which layouts change. Phone (below `lg`) and desktop are separate
  layouts in several components; when only one changes, say the other
  looks the same.
- Name changes to `results/leaderboard.json`, its schema, or
  `/leaderboard.json`, since the e2e website reads the same data.
- Name new files a reviewer should know about (a new component or hook)
  with one line on what each is for.

### `## How it works`

Numbered steps a reviewer can follow through the diff, in the order the code
runs (or, for a refactor, the order to read it in).

- One step per moving part: what happens and where, with a code ref
  (`components/score-chart.tsx:142` or a permalink) instead of a
  paraphrase of the code.
- Say what each step replaces when the old behavior matters.
- Name the decision a reviewer would otherwise ask about: the alternative
  you dropped and why, in one line. Common ones here: why not a library
  (the chart is plain SVG on purpose, see the README), why a vendored
  `design-system/` file was not edited (they are copies of e2e-site).
- Scale it to the diff. A one-line fix needs no section. If it needs more
  than about eight steps, the PR is probably two PRs.

### `## Testing`

The evidence that it works, required on every PR.

- What you ran and what you saw. `npm run lint` and `npm run build` passing
  is one line, not a list; the rest of the section is for what a build
  cannot see.
- The `leaderboard e2e` workflow runs `npm run test:e2e` on the PR and
  posts the results as an e2e comment, which it updates on every push. Do
  not copy that comment into the body. Name the tests you added or changed,
  and say why when a flow the PR changes has no e2e test.
- Then the evidence the change calls for:

| The PR | Evidence | How |
| --- | --- | --- |
| Changes how the page looks | Screenshots of the changed sections at desktop (1280px) and phone (390px) width, in a `\| before \| after \|` table | [verify-leaderboard, "Before and after on the PR"](../verify-leaderboard/SKILL.md#before-and-after-on-the-pr) captures `main` and the branch |
| Changes an interaction: hover, tap, sort, a picker, a tooltip | A short recording, or a GIF when it belongs in a table | Mouse on desktop, touch emulation on phone widths |
| Changes motion | A recording, and a line on what reduced motion shows | Toggle reduced motion in the browser |
| Changes `results/leaderboard.json`, its schema, or the scripts that read it | `npm run check-data` output as a fenced `text` block, and the numbers on the page that moved | `npm run check-data` |
| Fixes a bug | The bug and the fix side by side, and an e2e test in `tests/` that fails on `main` | Same view or command on `main` and on the branch |

- Widths you checked, and anything you could not check, in one line each:
  "Checked at 320, 390, 768 and 1280px. Not checked on a real iPhone." A
  row that applies and has no evidence says why; silence is not fine.
- Upload media with `gh` 2.99+ `--attach`: reference images and GIFs in the
  body as markdown (`![after](./after.png)`) and pass each file as
  `--attach`; `gh` uploads them and rewrites those paths. Do not write video
  paths in the body: attached videos are appended at the end and render as
  players.

### `## Not in this PR`

Follow-ups a reviewer would otherwise ask about: what you saw and left, and
why it is out of scope, in a sentence or two each.

### Linear reference

End the body with `Refs ENG-123.` when the PR has a ticket.

## Leave out

- "I ran lint/tests" lists beyond one line. `## Testing` is for what the
  build cannot see.
- Intermediate history. Squashed, refactored twice, renamed midway: none of
  it lands. Only the final squash-merge commit exists, so only that gets
  commentary.
- Line-by-line restating of the diff.
- Checklists nobody asked for, sign-offs, filler.

## Template

A whole body, for a made-up fix (local image paths become uploaded assets
with `--attach`):

````markdown
## Why

On phones the case matrix cut model names to three letters, so you could
not tell `DeepSeek V4.1 high` from `DeepSeek V4.1 low`.

## What

- Case matrix, below `lg`: model names wrap onto two lines in the column
  headers instead of being cut short. From `lg` up it looks the same.

## How it works

1. The header cell drops `truncate` for `line-clamp-2` below `lg`
   (`components/case-matrix.tsx:88`).
2. The effort moves to its own line under the model name
   (`components/case-matrix.tsx:96`), so the two lines break where a
   reader expects.

## Testing

`npm run lint` and `npm run build` pass. Checked at 320, 390 and 1280px.

| before | after |
| --- | --- |
| ![before](./before.png) | ![after](./after.png) |

Refs ENG-123.
````

`gh pr edit <pr> --body-file body.md --attach ./before.png --attach ./after.png`

## Voice

Run the [unslop](unslop.md) pass on the text before posting it, on the
first draft and on every later edit. PR-specific tells to catch:

- "This PR introduces...", "comprehensive", "robust", "seamless", "ensures",
  "leverages", "enhances".
- Bold label lists that restate the line (`**Performance:** Performance...`).
- Em dashes. Use a comma, a colon, or a new sentence.
- Bullets padded to three because three felt right.
- A summary that could be pasted unchanged into another repo's PR.
- A `## How it works` step that says what the code "ensures" or "handles"
  instead of what it does: name the component, the value, the order.
- A `## Why` that sells the change. State the bug or the number.
- An updated body that still reads as two drafts: a new paragraph bolted
  under the old one, or "now", "also", and "additionally" marking what
  changed since the last push.
