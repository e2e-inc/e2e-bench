import { describe, test } from "@e2e-dev/web";
import { expect } from "e2e";
import { z } from "zod";
import { board, page } from "./support/board.ts";

describe("page", () => {
  test("shows the hero and every section", async ({ app, screen }) => {
    await app.open(page());

    await expect(screen.getByRole("heading", "a benchmark for agentic testing.", { level: 1 })).toBeVisible();
    const sideTracking = board.models.some((m) => m.sideTracking) ? ["agent efficiency"] : [];
    for (const title of ["model performance", "errors by type", ...sideTracking, "results by test case", "evaluation method"]) {
      await expect(screen.getByRole("heading", title, { level: 2 })).toBeVisible();
    }
  });

  test("sets out the method in four groups, with the data and the run's configuration", async ({ app, browser, screen }) => {
    await app.open(page());

    for (const title of ["scope & limitations", "test conditions", "correctness & reliability", "scoring"]) {
      await expect(screen.getByRole("heading", title, { level: 3 })).toBeVisible();
    }
    await expect(screen.getByRole("link", "leaderboard.json")).toHaveAttribute("href", page("/leaderboard.json"));
    await expect(browser.locator("#method dt")).toHaveText(["cases", "attempts", "sandbox", "agent", "app", "updated"]);
  });

  test("closes on try e2e and e2e.com's footer", async ({ app, screen }) => {
    await app.open(page());

    await expect(screen.getByRole("heading", "test your app with e2e.", { level: 2 })).toBeVisible();
    await expect(screen.getByRole("button", "copy npx e2e init")).toBeVisible();
    await expect(screen.getByRole("link", "read the docs")).toHaveAttribute("href", "https://e2e.com/docs");

    const footer = screen.getByRole("contentinfo");
    await expect(footer.getByRole("link", "enterprise")).toHaveAttribute("href", "https://e2e.com/enterprise");
    await expect(footer.getByRole("link", "bench")).toHaveAttribute("href", page());
    await expect(footer.getByRole("link", "privacy")).toHaveAttribute("href", "https://e2e.com/privacy");
    // The agent's view of this page is the data it is built from.
    await expect(footer.getByRole("link", "agent")).toHaveAttribute("href", page("/leaderboard.json"));
  });

  test("serves the results as /leaderboard.json", async ({ request }) => {
    const response = await request.get(page("/leaderboard.json"));

    expect(response).toBeOK();
    const served = expect(await response.json()).toMatchSchema(
      z.object({ models: z.array(z.object({ id: z.string(), name: z.string(), score: z.object({ value: z.number() }) })) }),
    );
    expect(served.models.map((m) => m.id).toSorted()).toEqual(board.models.map((m) => m.id).toSorted());
  });
});
