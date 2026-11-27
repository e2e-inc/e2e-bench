import type { E2EConfig } from "e2e";
import { web } from "@e2e-dev/web";
import { github } from "@e2e-dev/github";
import { gateway } from "ai";

// e2e reads CI the same way: unset, '', '0' and 'false' mean a local run.
const ci = !["", "0", "false"].includes(process.env.CI?.trim().toLowerCase() ?? "");

export default {
  tests: "tests/**/*.e2e.ts",
  targets: [
    {
      // Reduced motion renders every reveal and row move in its end state, so locators never wait on an animation.
      engine: web({ reducedMotion: "reduce", locale: "en-US", timezoneId: "UTC" }),
      app: {
        url: "http://localhost:3100",
        // CI serves the production build, so run `npm run build` before `e2e run` there.
        command: ci
          ? { executable: "npm", args: ["run", "start"], log: ".e2e/logs/app.log" }
          : { executable: "npm", args: ["run", "dev"], reuseExisting: true, log: ".e2e/logs/app.log" },
      },
    },
  ],
  // The Vercel AI Gateway serves the model and reads AI_GATEWAY_API_KEY. Only tests/agentic.e2e.ts needs it.
  agents: {
    default: {
      model: gateway(process.env.E2E_MODEL ?? "openai/gpt-6-luna-fast"),
      context:
        "This is the public leaderboard of e2e bench, a benchmark that ranks AI models on browser tests. It has a score chart, a sortable results table (a tappable list on narrow screens), errors by type, agent efficiency and results by test case.",
    },
  },
  reporters: ["list", github()],
} satisfies E2EConfig;
