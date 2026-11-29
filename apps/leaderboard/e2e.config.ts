import type { E2EConfig } from "e2e";
import { web } from "@e2e-dev/web";
import { github } from "@e2e-dev/github";
import { gateway } from "ai";

// e2e reads CI the same way: unset, '', '0' and 'false' mean a local run.
const ci = !["", "0", "false"].includes(process.env.CI?.trim().toLowerCase() ?? "");
// APP_URL points the tests at a leaderboard that is already running, such as main's build for a before/after
// capture (the verify-leaderboard skill). The runner then starts nothing.
const appUrl = process.env.APP_URL;

export default {
  tests: "tests/**/*.e2e.ts",
  targets: [
    {
      // Reduced motion renders every reveal and row move in its end state, so locators never wait on an animation.
      engine: web({ reducedMotion: "reduce", locale: "en-US", timezoneId: "UTC" }),
      app: appUrl
        ? { url: appUrl }
        : {
            // The origin only: the app is served under its base path, which the tests open (`page()` in tests/support/board.ts).
            url: "http://localhost:3100",
            // CI serves the production build, so run `npm run build` before `e2e run` there.
            command: ci
              ? { executable: "npm", args: ["run", "start"], log: ".e2e/logs/app.log" }
              : { executable: "npm", args: ["run", "dev"], reuseExisting: true, log: ".e2e/logs/app.log" },
          },
    },
  ],
  // The Vercel AI Gateway serves the model and reads AI_GATEWAY_API_KEY. Recorded agent steps in .e2e/cache/ replay without it.
  agents: {
    default: {
      model: gateway(process.env.E2E_MODEL ?? "openai/gpt-6-luna-fast"),
      context:
        "This is the public leaderboard of e2e bench, a benchmark that ranks AI models on browser tests. It has a score chart, a sortable results table (a tappable list on narrow screens), errors by type, agent efficiency and results by test case.",
    },
  },
  reporters: ["list", github()],
} satisfies E2EConfig;
