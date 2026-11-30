import { beforeEach, describe, test } from "@e2e-dev/web";
import { expect } from "e2e";
import { RANKINGS, rowId } from "../lib/leaderboard.ts";
import {
  cheapest,
  cheapestCost,
  dashboardRanked,
  heroLink,
  heroNumbers,
  heroTop,
  page,
  PHONE,
  ranked,
  resultsTable,
  rowHash,
  score,
  shortName,
  realWorldRanked,
  top,
  worst,
} from "./support/board.ts";

describe("results", () => {
  describe("on a desktop", () => {
    beforeEach(async ({ app }) => {
      await app.open(page("#results"));
    });

    test("ranks the models by score, best first", async ({ screen }) => {
      const rows = resultsTable(screen).getByRole("row");

      // The header row, then one row per model.
      await expect(rows).toHaveCount(ranked.length + 1);
      await expect(rows.nth(1)).toContainText(top.name);
      await expect(screen.getByRole("columnheader", "score")).toHaveAttribute("aria-sort", "descending");
    });

    test("ranks the models on each track when it's picked", async ({ screen }) => {
      test.skip(!realWorldRanked.length, "results/leaderboard.json has no real-world results");
      const rows = resultsTable(screen).getByRole("row");
      for (const [track, models] of [["real-world", realWorldRanked], ["dashboard", dashboardRanked]] as const) {
        await screen.getByRole("group", "Rank on").getByRole("button", RANKINGS[track].label).tap();

        await expect(rows).toHaveCount(models.length + 1);
        await expect(rows.nth(1)).toContainText(models[0].name);
        await expect(rows.nth(1)).toContainText(score(models[0]));
      }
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
      await heroLink(screen, heroTop).tap();

      await expect(browser).toHaveURL(rowHash(heroTop));
      await expect(browser.locator(`#${rowId(heroTop.id)}`)).toBeInViewport();
    });
  });

  describe("on a phone", () => {
    beforeEach(async ({ app, browser }) => {
      await browser.setViewport(PHONE);
      await app.open(page("#results"));
    });

    test("keeps the table, with the rank and the model in its first column", async ({ screen }) => {
      const rows = resultsTable(screen).getByRole("row");

      await expect(rows).toHaveCount(ranked.length + 1);
      await expect(rows.nth(1).getByRole("cell").first()).toContainText(`01 ${shortName(top)}`);
      await expect(rows.nth(1)).toContainText(score(top));
    });

    test("the model column stays in view while the other columns scroll sideways", async ({ screen }) => {
      // Start with the first row on screen, so the outcome doesn't depend on where the page happens to stop.
      await resultsTable(screen).getByRole("row").nth(1).scrollIntoView();
      const steps = screen.getByRole("columnheader", "steps");
      await expect(steps).not.toBeInViewport();

      // Tapping the last column's header scrolls the table to it, and sorts by it.
      await steps.getByRole("button").tap();

      await expect(steps).toBeInViewport();
      await expect(resultsTable(screen).getByRole("columnheader", "model")).toBeInViewport();
      await expect(resultsTable(screen).getByRole("row").nth(1).getByRole("cell").first()).toBeInViewport();
    });

    test("sorts the table by cost, cheapest first", async ({ screen }) => {
      await screen.getByRole("columnheader", "cost").getByRole("button").tap();

      const first = resultsTable(screen).getByRole("row").nth(1);
      await expect(screen.getByRole("columnheader", "cost")).toHaveAttribute("aria-sort", "ascending");
      await expect(first).toContainText(shortName(cheapest));
      await expect(first).toContainText(cheapestCost);
    });

    test("keeps the table's title and column headers under the navigation while it scrolls", async ({ browser }) => {
      const bar = browser.locator("#results [data-sticky-head]");
      await expect(bar).not.toHaveAttribute("data-stuck", "");

      await browser.evaluate(() => {
        document.querySelector("#results tbody tr:nth-child(12)")?.scrollIntoView();
        return null;
      });

      await expect(bar).toHaveAttribute("data-stuck", "");
      await expect(bar).toBeInViewport();
      await expect(bar).toContainText("model performance");
      await expect(bar).toContainText("score");

      // Past the table's end the bar has left with it.
      await browser.evaluate(() => {
        document.querySelector("#results + section h2")?.scrollIntoView();
        return null;
      });
      await expect(bar).not.toBeInViewport();
    });

    test("a header in that bar sorts the table, and the page stays where it is", async ({ browser, screen }) => {
      const bar = browser.locator("#results [data-sticky-head]");
      await browser.evaluate(() => {
        document.querySelector("#results tbody tr:nth-child(12)")?.scrollIntoView();
        return null;
      });
      await expect(bar).toHaveAttribute("data-stuck", "");

      const before = await browser.evaluate(() => {
        const copies = [...document.querySelectorAll<HTMLElement>("#results [data-sticky-head] [data-sticky-action]")];
        copies.find((copy) => copy.textContent?.includes("cost"))?.click();
        return scrollY;
      });

      await expect(screen.getByRole("columnheader", "cost")).toHaveAttribute("aria-sort", "ascending");
      await expect(resultsTable(screen).getByRole("row").nth(1)).toContainText(shortName(cheapest));
      // The reordered rows did not drag the page with them.
      await expect(bar).toHaveAttribute("data-stuck", "");
      expect(await browser.evaluate(() => scrollY)).toBe(before);
    });

    test("a hero column opens the model's numbers in a drawer, without leaving the hero", async ({ browser, screen }) => {
      await heroNumbers(screen, heroTop).tap();

      const drawer = screen.getByRole("dialog", heroTop.name);
      await expect(drawer).toContainText(score(heroTop));
      await expect(browser).toHaveURL(page("#results"));
    });

    test("the drawer leads on to the model's row", async ({ browser, screen }) => {
      await heroNumbers(screen, heroTop).tap();
      await screen.getByRole("dialog", heroTop.name).getByRole("link", "see in the table").tap();

      await expect(browser).toHaveURL(rowHash(heroTop));
      await expect(browser.locator(`#${rowId(heroTop.id)}`)).toBeInViewport();
    });
  });
});
