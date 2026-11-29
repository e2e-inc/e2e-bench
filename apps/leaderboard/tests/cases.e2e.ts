import { beforeEach, describe, test } from "@e2e-dev/web";
import { expect, type Screen } from "e2e";
import { TRACKS } from "../lib/leaderboard.ts";
import { board, page, ranked, tracks } from "./support/board.ts";

// A case and a model whose buggy and clean results differ, so the cell shows which variant is on.
const pairs = board.cases.flatMap((c) => ranked.map((model, column) => ({ c, model, column })));
const differing = pairs.find(({ c, model }) => {
  const { buggy, clean } = model.cases[c.id] ?? {};
  return buggy?.attempts && clean?.attempts && buggy.correct !== clean.correct;
});
if (!differing) throw new Error("results/leaderboard.json has no case whose buggy and clean results differ");
const { c, model, column } = differing;
const tally = (variant: "buggy" | "clean") => `${model.cases[c.id][variant].correct}/${model.cases[c.id][variant].attempts}`;

/** The case's cell for the model: rows are cases, columns are models in rank order. */
const cell = (screen: Screen) =>
  screen.getByRole("row").filter({ has: screen.getByRole("rowheader", c.title) }).getByRole("cell").nth(column);

describe("results by test case", () => {
  beforeEach(async ({ app }) => {
    await app.open(page("#cases"));
  });

  test("shows each model's buggy runs per case", async ({ screen }) => {
    await expect(screen.getByRole("group", "Variant").getByRole("button", "buggy runs")).toHaveAttribute("aria-pressed", "true");
    await expect(screen.getByRole("rowheader")).toHaveCount(board.cases.length);
    await expect(cell(screen)).toHaveText(tally("buggy"));
  });

  test("groups the cases by track", async ({ screen }) => {
    test.skip(tracks.length < 2, "results/leaderboard.json has one track");
    for (const track of tracks) await expect(screen.getByText(TRACKS[track].heading)).toBeVisible();
  });

  test("shows the clean runs", async ({ agent, screen }) => {
    await agent.act("show the clean runs");

    await expect(screen.getByRole("group", "Variant").getByRole("button", "clean runs")).toHaveAttribute("aria-pressed", "true");
    await expect(cell(screen)).toHaveText(tally("clean"));
  });
});
