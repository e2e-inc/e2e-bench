import { readFileSync } from "node:fs";
import type { Screen } from "e2e";
import { BASE_PATH } from "../../lib/base-path.ts";
import { bestPerModel, formatMetric, percent, ranked as rankByScore, rowId, tracksOf, type Leaderboard, type ModelResult } from "../../lib/leaderboard.ts";

/** The page's path under the app's base path, with a hash (`page("#results")`) or a route (`page("/leaderboard.json")`). */
export const page = (rest = "") => `${BASE_PATH}${rest}`;

// The page renders results/leaderboard.json, so the tests read their expectations from it too
// instead of pinning model names that change with every benchmark run.
const file = new URL("../../../../results/leaderboard.json", import.meta.url);
export const board = JSON.parse(readFileSync(file, "utf8")) as Leaderboard;

/**
 * The page's one ranking: both tracks combined when there are two, with the combined numbers. The hero, the table and
 * the case matrix all start in this order. The rows go in as lib/load.ts sorts them.
 */
export const ranked = rankByScore([...board.models].sort((a, b) => b.score.value - a.score.value));
export const top = ranked[0];
/** The hero's first column: the leading model's best row, which is its cheapest effort when efforts tie. */
export const heroTop = bestPerModel(ranked)[0];

// The table's sort is stable, so ties keep rank order.
export const cheapest = [...ranked].sort((a, b) => a.perAttempt.costUsd - b.perAttempt.costUsd)[0];
export const cheapestCost = formatMetric("costUsd", cheapest.perAttempt.costUsd);
export const worst = [...ranked].sort((a, b) => a.score.value - b.score.value)[0];

export const PHONE = { width: 390, height: 844 };

/** The tracks the cases cover. With more than one, the case matrix has a heading for each. */
export const tracks = tracksOf(board.cases);


/** A model's name as the table shows it below `lg`, with the reasoning effort on the line under it. */
export const shortName = (model: ModelResult) => model.name.replace(` (${model.reasoningEffort})`, "");

/** The hero's link to a model's row. */
export const heroLink = (screen: Screen, model: ModelResult) =>
  screen.getByRole("link", `${model.name}: score ${percent(model.score.value)}. Go to its row in the table.`);
/** The same label on a phone, where it opens the model's numbers in a drawer instead. */
export const heroNumbers = (screen: Screen, model: ModelResult) =>
  screen.getByRole("link", `${model.name}: score ${percent(model.score.value)}. Show its numbers.`);
export const score = (model: ModelResult) => percent(model.score.value);
export const rowHash = (model: ModelResult) => page(`#${rowId(model.id)}`);

/** The results table. The case matrix is a table too. */
export const resultsTable = (screen: Screen) =>
  screen.getByRole("table").filter({ has: screen.getByRole("columnheader", "cost") });
