import { describe, test } from "@e2e-dev/web";
import { expect } from "e2e";
import { z } from "zod";
import { board } from "./support/board.ts";

describe("page", () => {
  test("shows the hero and every section", async ({ app, screen }) => {
    await app.open("/");

    await expect(screen.getByRole("heading", "a benchmark for agentic testing.", { level: 1 })).toBeVisible();
    const sideTracking = board.models.some((m) => m.sideTracking) ? ["agent efficiency"] : [];
    for (const title of ["model performance", "errors by type", ...sideTracking, "results by test case", "evaluation method"]) {
      await expect(screen.getByRole("heading", title, { level: 2 })).toBeVisible();
    }
  });

  test("serves the results as /leaderboard.json", async ({ request }) => {
    const response = await request.get("/leaderboard.json");

    expect(response).toBeOK();
    const served = expect(await response.json()).toMatchSchema(
      z.object({ models: z.array(z.object({ id: z.string(), name: z.string(), score: z.object({ value: z.number() }) })) }),
    );
    expect(served.models.map((m) => m.id).toSorted()).toEqual(board.models.map((m) => m.id).toSorted());
  });
});
