import { readFileSync } from "node:fs";
import type { Screen } from "e2e";
import { BASE_PATH } from "../../lib/base-path.ts";
import {
  bestPerModel,
  formatMetric,
  percent,
  rowId,
  trackOf,
  tracksOf,
  type Leaderboard,
  type ModelResult,
  type Track,
} from "../../lib/leaderboard.ts";
import { caseRates } from "../../scripts/stats.ts";

/** The page's path under the app's base path, with a hash (`page("#results")`) or a route (`page("/leaderboard.json")`). */
export const page = (rest = "") => `${BASE_PATH}${rest}`;

// The page renders results/leaderboard.json, so the tests read their expectations from it too
// instead of pinning model names that change with every benchmark run.
const file = new URL("../../../../results/leaderboard.json", import.meta.url);
export const board = JSON.parse(readFileSync(file, "utf8")) as Leaderboard;

/** In rank order, as lib/load.ts sorts them. The table and the case matrix both start in this order. */
export const ranked = [...board.models].sort((a, b) => b.score.value - a.score.value);
export const top = ranked[0];
/** The hero's first column: the leading model's best row, which is its cheapest effort when efforts tie. */
export const heroTop = bestPerModel(board.models)[0];

// The table's sort is stable, so ties keep rank order.
export const cheapest = [...ranked].sort((a, b) => a.perAttempt.costUsd - b.perAttempt.costUsd)[0];
export const cheapestCost = formatMetric("costUsd", cheapest.perAttempt.costUsd);
export const worst = [...ranked].sort((a, b) => a.score.value - b.score.value)[0];

export const PHONE = { width: 390, height: 844 };

/** The tracks the cases cover. With more than one, the table has a score column and the case matrix a heading for each. */
export const tracks = tracksOf(board.cases);

/** A model's score on one track, as the table shows it: the overall score's method over that track's cases. */
export const trackScore = (model: ModelResult, track: Track) => {
  const ids = new Set(board.cases.filter((c) => trackOf(c) === track).map((c) => c.id));
  const own = Object.fromEntries(Object.entries(model.cases).filter(([id]) => ids.has(id)));
  return percent(caseRates(own, board.setup.attemptsPerVariant).score.value);
};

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
