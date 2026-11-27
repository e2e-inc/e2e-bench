import { test } from "@e2e-dev/web";
import { expect } from "e2e";
import { board, cheapest, cheapestCost, PHONE, ranked, resultsTable, top } from "./support/board.ts";

test("shows the hero and every section", async ({ app, screen }) => {
  await app.open("/");

  await expect(screen.getByRole("heading", "a benchmark for agentic testing.", { level: 1 })).toBeVisible();
  for (const title of ["model performance", "errors by type", "results by test case", "evaluation method"]) {
    await expect(screen.getByRole("heading", title, { level: 2 })).toBeVisible();
  }
});

test("ranks the top-scoring model first", async ({ app, screen }) => {
  await app.open("/#results");

  const rows = resultsTable(screen).getByRole("row");
  // The header row, then one row per model.
  await expect(rows).toHaveCount(board.models.length + 1);
  await expect(rows.nth(1)).toContainText(top.name);
  await expect(screen.getByRole("columnheader", "score")).toHaveAttribute("aria-sort", "descending");
});

test("sorting by cost puts the cheapest model first and moves the chart to cost", async ({ app, screen }) => {
  await app.open("/#results");
  const metrics = screen.getByRole("group", "Compare score with");

  await metrics.getByRole("button", "Time").tap();
  await expect(screen.getByRole("image", "Score by average time per attempt")).toBeVisible();

  await screen.getByRole("columnheader", "cost").getByRole("button").tap();

  await expect(screen.getByRole("columnheader", "cost")).toHaveAttribute("aria-sort", "ascending");
  const firstRow = resultsTable(screen).getByRole("row").nth(1);
  await expect(firstRow).toContainText(cheapest.name);
  await expect(firstRow).toContainText(cheapestCost);
  await expect(metrics.getByRole("button", "Cost")).toHaveAttribute("aria-pressed", "true");
  await expect(screen.getByRole("image", "Score by average cost per attempt")).toBeVisible();
});

test("the case matrix switches between buggy and clean runs", async ({ app, screen }) => {
  await app.open("/#cases");
  const variant = screen.getByRole("group", "Variant");

  await expect(variant.getByRole("button", "buggy runs")).toHaveAttribute("aria-pressed", "true");
  await variant.getByRole("button", "clean runs").tap();
  await expect(variant.getByRole("button", "clean runs")).toHaveAttribute("aria-pressed", "true");
  await expect(variant.getByRole("button", "buggy runs")).toHaveAttribute("aria-pressed", "false");
});

test("on a phone the table becomes a list you can sort and open", async ({ app, browser, screen }) => {
  await browser.setViewport(PHONE);
  await app.open("/#results");

  await expect(resultsTable(screen)).toBeHidden();

  await screen.getByRole("combobox", "sort by").selectOption({ value: "costUsd" });
  const first = screen.getByRole("button", { expanded: false }).filter({ hasText: cheapestCost }).first();
  await expect(first).toContainText(cheapest.name.replace(` (${cheapest.reasoningEffort})`, ""));

  await first.tap();
  await expect(screen.getByText(`${cheapest.provider} · ${cheapest.attempts.total} attempts`)).toBeVisible();
});

test("serves the results as /leaderboard.json", async ({ request }) => {
  const response = await request.get("/leaderboard.json");

  expect(response).toBeOK();
  const served = (await response.json()) as typeof board;
  expect(served.models.map((m) => m.id).sort()).toEqual(ranked.map((m) => m.id).sort());
});
