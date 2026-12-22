---
name: add-model
description: Add a new Vercel AI Gateway model to e2e bench, test one attempt at low effort, then automatically run the full scored benchmark for that model alone.
---

# Add a model to e2e bench

Use the exact new Gateway ID in place of `<model-id>` in every command. Always pass **one** ID to `--models`, including on resume. Omitting the filter can schedule other models.

## Check for existing work first

For each requested model, complete both checks before editing files, loading API keys or starting any attempts.

1. Fetch the latest `main` with `git fetch origin main` and inspect `git show origin/main:apps/runner/src/models.ts` for the exact Gateway ID in `MODELS`. The local checkout may be stale.
2. List open PRs in this repository. Check titles and descriptions for the model name and ID, and inspect diffs touching `apps/runner/src/models.ts` for additions even when the title names no models.

If the model is already on `main` or an open PR adds it, skip that model and report the existing entry or link the PR. If either check cannot be completed, stop for that model and report why. Continue only with models confirmed missing from both.

## Register the model

1. Verify the ID, display name, available upstream provider and supported efforts against the Gateway catalog (`GET https://ai-gateway.vercel.sh/v1/models`, field `reasoning_options`). If `low` is unavailable, stop and report it. Never silently substitute another effort.
2. Add one entry to `MODELS` in `apps/runner/src/models.ts`. Follow the provider pinning guidance there and list all supported efforts, with `low` first. Avoid duplicate IDs. If the maker is new, map the ID prefix to the maker's name in `MAKERS`.
3. Run commands from `apps/runner` with Node.js 24+. Run `npm ci` if needed, then `npm run typecheck`. Live runs need `E2B_API_KEY` and `AI_GATEWAY_API_KEY` in the environment or the repository root `.env`.

## Test exactly one attempt

```bash
npm run pilot -- --models '<model-id>' --efforts low --cases pipeline-stage --variants clean --repeats 1 --max-reruns 0 --no-leaderboard
```

Inspect `results/<run-id>/attempts.jsonl` in the runner directory even if the command exits successfully. Require exactly one record for the requested model and provider at `low`, a `PASS` or `FAIL` verdict and an outcome other than `invalid`. A wrong answer can still demonstrate a working integration.

If the test fails to run or fails these checks, remove only the `MODELS` entry and any `MAKERS` mapping you added for this model. Preserve pre-existing entries and unrelated edits. Report the failure and stop before the scored run.

## Run the full benchmark automatically

After the test succeeds, preview the scored run.

```bash
npm run pilot -- --models '<model-id>' --dry-run
```

Check that every row under `By model` belongs to the new ID and that the plan covers all configured efforts, accounting for current results skipped by the ledger. If the scope is correct and attempts remain, immediately start the run without waiting for confirmation.

```bash
npm run pilot -- --models '<model-id>'
```

This covers both tracks, all scored cases, every variant and the standard repeats. Leave off `--all` so current results are reused.

## Recover and verify

- **Interrupted run.** If the scored run's `results/<run-id>/run.json` exists, repeat the same filtered command with `--resume results/<run-id>`. If setup stopped before writing it, fix the setup issue and restart the filtered command without `--resume`.
- **Completed run.** Check the logs for `leaderboard not updated` even on exit code zero. If the ledger import failed, recover the scored run with `npm run leaderboard -- results/<run-id>` before scheduling more attempts. Never import the single test.
- **Missing attempts.** Repeat the filtered dry run. If invalid attempts exhausted their retries, `--resume` treats them as finished. Run the filtered pilot once more without `--resume` to fill only the gaps, lowering `--concurrency` if throttled. Recheck the logs and dry run. If gaps remain, stop and report them.
- **Zero pending attempts.** Even if the initial dry run found nothing to run, check the repository's `results/leaderboard.json`. Each configured effort needs a `<model-id>:<effort>` row with dashboard results at the top level and `tracks["real-world"]` populated. If the rebuild failed or the file is stale, run `npm run leaderboard` from the ledger and recheck both tracks.

Run `npm run check-data`. Report the run directory, results and any unresolved errors. Never fill gaps for other models.
