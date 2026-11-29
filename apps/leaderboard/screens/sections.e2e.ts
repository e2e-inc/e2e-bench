import { describe, test } from "@e2e-dev/web";
import { expect } from "e2e";
import { page } from "../tests/support/board.ts";

const VIEWPORTS = [
  { name: "desktop", size: { width: 1280, height: 900 } },
  { name: "phone", size: { width: 390, height: 844 } },
];

// Each section by the heading it opens with. The hero is the top of the page.
const SECTIONS = [
  { name: "hero", heading: "a benchmark for agentic testing." },
  { name: "results", heading: "model performance" },
  { name: "mistakes", heading: "errors by type" },
  { name: "side-tracking", heading: "agent efficiency" },
  { name: "cases", heading: "results by test case" },
  { name: "method", heading: "evaluation method" },
];

for (const viewport of VIEWPORTS) {
  describe(viewport.name, () => {
    test.for(SECTIONS)("$name", async (section, { app, browser, screen }) => {
      await browser.setViewport(viewport.size);
      await app.open(page());

      const heading = screen.getByRole("heading", section.heading);
      // The section's eyebrow just below the 48px site header. The hero is the top of the page.
      if (section.name !== "hero") {
        await browser.evaluate((text) => {
          const h2 = [...document.querySelectorAll("h2")].find((node) => node.textContent?.trim() === text);
          if (h2) scrollTo(0, h2.getBoundingClientRect().top + scrollY - 104);
          return null;
        }, section.heading);
      }

      await expect(heading).toBeInViewport();
      await app.screenshot(`${viewport.name}-${section.name}`);
    });
  });
}
