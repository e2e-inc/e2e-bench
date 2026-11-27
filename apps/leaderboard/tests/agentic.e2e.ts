import { test } from "@e2e-dev/web";
import { expect } from "e2e";
import { cheapest, cheapestCost, PHONE, resultsTable, top } from "./support/board.ts";

// Agent steps call the model in e2e.config.ts. Without a key these tests are skipped.
const skip = process.env.AI_GATEWAY_API_KEY ? false : "set AI_GATEWAY_API_KEY to run agent tests";

test("the agent sorts the results by cost", { skip }, async ({ app, agent, screen }) => {
  await app.open("/#results");
  // The chart starts on cost, so move it off cost first: otherwise the sorted page looks the same as the first one,
  // and a replay of this step can't tell that it did anything.
  await screen.getByRole("group", "Compare score with").getByRole("button", "Time").tap();

  await agent.act("Sort the results table so the model with the lowest cost per attempt is at the top.");

  // Each agent step is paired with a check that does not depend on the model.
  await expect(screen.getByRole("columnheader", "cost")).toHaveAttribute("aria-sort", "ascending");
  await expect(resultsTable(screen).getByRole("row").nth(1)).toContainText(cheapest.name);
  await agent.assert("The results table lists {name} first, at {cost} per attempt.", {
    params: { name: cheapest.name, cost: cheapestCost },
  });
});

test("on a phone the agent opens the top model's numbers", { skip }, async ({ app, agent, browser, screen }) => {
  await browser.setViewport(PHONE);
  await app.open("/#results");

  await agent.act("In the results list, open the details of the top-ranked model.");

  await expect(screen.getByText(`${top.provider} · ${top.attempts.total} attempts`)).toBeVisible();
  await agent.assert("The top-ranked model's details are open and show its cost, time, tokens and steps.");
});
