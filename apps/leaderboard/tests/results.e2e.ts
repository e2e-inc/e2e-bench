import { beforeEach, describe, test } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  cheapest,
  cheapestCost,
  heroLink,
  listRow,
  listRows,
  PHONE,
  ranked,
  resultsTable,
  rowHash,
  shortName,
  top,
  worst,
} from "./support/board.ts";

describe("results", () => {
  describe("on a desktop", () => {
    beforeEach(async ({ app }) => {
      await app.open("/#results");
    });

    test("ranks the models by score, best first", async ({ screen }) => {
      const rows = resultsTable(screen).getByRole("row");

      // The header row, then one row per model.
      await expect(rows).toHaveCount(ranked.length + 1);
      await expect(rows.nth(1)).toContainText(top.name);
      await expect(screen.getByRole("columnheader", "score")).toHaveAttribute("aria-sort", "descending");
    });

    test("sorts the table by cost, cheapest first", async ({ agent, screen }) => {
      // The chart starts on cost. Moving it off cost first makes sorting by cost change the chart too, which is
      // what lets a replay of the goal confirm it did something.
      await screen.getByRole("group", "Compare score with").getByRole("button", "Time").tap();
      await screen.getByRole("image", "Score by average time per attempt").waitFor();

      await agent.act("sort the results table by cost");

      const first = resultsTable(screen).getByRole("row").nth(1);
      await expect(screen.getByRole("columnheader", "cost")).toHaveAttribute("aria-sort", "ascending");
      await expect(first).toContainText(cheapest.name);
      await expect(first).toContainText(cheapestCost);
    });

    test("sorting the score again puts the lowest score first", async ({ screen }) => {
      await screen.getByRole("columnheader", "score").getByRole("button").tap();

      await expect(screen.getByRole("columnheader", "score")).toHaveAttribute("aria-sort", "ascending");
      await expect(resultsTable(screen).getByRole("row").nth(1)).toContainText(worst.name);
    });

    test("compares the score with time on the chart", async ({ agent, screen }) => {
      await agent.act("compare the score with time");

      await expect(screen.getByRole("image", "Score by average time per attempt")).toBeVisible();
      await expect(screen.getByRole("group", "Compare score with").getByRole("button", "Time")).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });

    test("sorting the table by a metric moves the chart to it", async ({ screen }) => {
      await screen.getByRole("columnheader", "tokens").getByRole("button").tap();

      await expect(screen.getByRole("image", "Score by average tokens per attempt")).toBeVisible();
      await expect(screen.getByRole("group", "Compare score with").getByRole("button", "Tokens")).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });

    test("a hero link goes to the model's row", async ({ browser, screen }) => {
      await heroLink(screen, top).tap();

      await expect(browser).toHaveURL(rowHash(top));
      await expect(resultsTable(screen).getByRole("row").nth(1)).toBeInViewport();
    });
  });

  describe("on a phone", () => {
    beforeEach(async ({ app, browser }) => {
      await browser.setViewport(PHONE);
      await app.open("/#results");
    });

    test("shows the results as a list instead of a table", async ({ screen }) => {
      await expect(resultsTable(screen)).toBeHidden();
      await expect(listRows(screen)).toHaveCount(ranked.length);
      await expect(listRows(screen).first()).toContainText(shortName(top));
    });

    test("sorts the list by cost, cheapest first", async ({ agent, screen }) => {
      await agent.act("sort the list by cost");

      await expect(screen.getByRole("combobox", "sort by")).toHaveValue("costUsd");
      await expect(listRows(screen).first()).toContainText(shortName(cheapest));
      await expect(listRows(screen).first()).toContainText(cheapestCost);
    });

    test("opens a model's numbers", async ({ agent, screen }) => {
      await agent.act("open the details of the top-ranked model");

      await expect(listRow(screen, top)).toBeExpanded();
      await expect(screen.getByText(`${top.provider} · ${top.attempts.total} attempts`)).toBeVisible();
    });

    test("a hero link opens the model's row", async ({ browser, screen }) => {
      await heroLink(screen, top).tap();

      await expect(browser).toHaveURL(rowHash(top));
      await expect(listRow(screen, top)).toBeExpanded();
    });
  });
});
