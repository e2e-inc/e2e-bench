# Feature map

One file per part of the page, from the reader's point of view. Each names
the test that pins it, the locators that matter, the proof, and its
bug-bash charters. The page is one route, `/`; each part has its own
section and heading. The header is a copy of e2e.com's navigation and is
not mapped.

| Feature | Where | Test | Status |
| --- | --- | --- | --- |
| [Results: chart, table, phone list, hero links](results.md) | `/#results`, the hero | `tests/results.e2e.ts` | tested |
| [Results by test case](cases.md) | `/#cases` | `tests/cases.e2e.ts` | tested |
| [Page and data](page.md) | `/`, `/leaderboard.json` | `tests/page.e2e.ts` | tested |
| [Errors by type](mistakes.md) | `[ mistakes ]` section | none | untested |
| [Agent efficiency](side-tracking.md) | `[ side-tracking ]` section | none | untested |
