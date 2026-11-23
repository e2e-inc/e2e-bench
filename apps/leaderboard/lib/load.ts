import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Leaderboard } from "./leaderboard";

/** results/ at the repo root. `next dev` and `next build` run from apps/leaderboard. */
export const RESULTS_FILE = path.join(process.cwd(), "../../results/leaderboard.json");

export async function loadLeaderboard(): Promise<Leaderboard> {
  const board = JSON.parse(await readFile(RESULTS_FILE, "utf8")) as Leaderboard;
  return { ...board, models: [...board.models].sort((a, b) => b.score.value - a.score.value) };
}
