import { readFileSync } from "node:fs";
import type { Screen } from "e2e";
import { formatMetric, type Leaderboard } from "../../lib/leaderboard.ts";

// The page renders results/leaderboard.json, so the tests read their expectations from it too
// instead of pinning model names that change with every benchmark run.
const file = new URL("../../../../results/leaderboard.json", import.meta.url);
export const board = JSON.parse(readFileSync(file, "utf8")) as Leaderboard;

/** In rank order, as lib/load.ts sorts them. */
export const ranked = [...board.models].sort((a, b) => b.score.value - a.score.value);
export const top = ranked[0];

/** The first model when the table is sorted by cost, best first. The sort is stable, so ties keep rank order. */
export const cheapest = [...ranked].sort((a, b) => a.perAttempt.costUsd - b.perAttempt.costUsd)[0];
export const cheapestCost = formatMetric("costUsd", cheapest.perAttempt.costUsd);

export const PHONE = { width: 390, height: 844 };

/** The wide results table, from the `lg` breakpoint up. The case matrix is a table too. */
export const resultsTable = (screen: Screen) =>
  screen.getByRole("table").filter({ has: screen.getByRole("columnheader", "cost") });
