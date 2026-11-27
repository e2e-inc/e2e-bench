## Tests

Run `npm run test:e2e` after changing the page, and add or update a test in `tests/` for a flow you add or change. The README's "Tests" section says what each file covers. To prove a change, capture main-vs-branch screenshots, or bug bash the page, use the `verify-leaderboard` skill in [`.agents/skills/verify-leaderboard/SKILL.md`](.agents/skills/verify-leaderboard/SKILL.md).

## Pull requests

Write and update PR titles and bodies with the `writing-pr` skill in [`.claude/skills/writing-pr/SKILL.md`](.claude/skills/writing-pr/SKILL.md), including after every push to a branch with an open PR.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

End-to-end tests use e2e; read .agents/skills/e2e/SKILL.md before writing or running one.
