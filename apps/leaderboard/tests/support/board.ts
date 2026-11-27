import { readFileSync } from "node:fs";
import type { Screen } from "e2e";
import { formatMetric, percent, rowId, type Leaderboard, type ModelResult } from "../../lib/leaderboard.ts";

// The page renders results/leaderboard.json, so the tests read their expectations from it too
// instead of pinning model names that change with every benchmark run.
const file = new URL("../../../../results/leaderboard.json", import.meta.url);
export const board = JSON.parse(readFileSync(file, "utf8")) as Leaderboard;

/** In rank order, as lib/load.ts sorts them. The table, the list and the case matrix all start in this order. */
export const ranked = [...board.models].sort((a, b) => b.score.value - a.score.value);
export const top = ranked[0];

// The table's sort is stable, so ties keep rank order.
export const cheapest = [...ranked].sort((a, b) => a.perAttempt.costUsd - b.perAttempt.costUsd)[0];
export const cheapestCost = formatMetric("costUsd", cheapest.perAttempt.costUsd);
export const worst = [...ranked].sort((a, b) => a.score.value - b.score.value)[0];

export const PHONE = { width: 390, height: 844 };

/** A model's name as the phone list shows it, with the reasoning effort on its own line. */
export const shortName = (model: ModelResult) => model.name.replace(` (${model.reasoningEffort})`, "");

/** The hero's link to a model's row. */
export const heroLink = (screen: Screen, model: ModelResult) =>
  screen.getByRole("link", `${model.name}: score ${percent(model.score.value)}. Go to its row in the table.`);
export const rowHash = (model: ModelResult) => `/#${rowId(model.id)}`;

/** The wide results table, from the `lg` breakpoint up. The case matrix is a table too. */
export const resultsTable = (screen: Screen) =>
  screen.getByRole("table").filter({ has: screen.getByRole("columnheader", "cost") });

/** The phone list's rows, in the order shown. Each row is a button that starts with the model's two-digit rank. */
export const listRows = (screen: Screen) => screen.getByRole("button", /^\d{2} /);
export const listRow = (screen: Screen, model: ModelResult) =>
  screen.getByRole("button", new RegExp(`^${String(ranked.indexOf(model) + 1).padStart(2, "0")} `));
