import type { E2EConfig } from "e2e";
import base from "./e2e.config.ts";

// Screenshots of every section at desktop and phone width, for the before/after table in a PR
// (the verify-leaderboard skill, "Before and after"). Not part of `npm run test:e2e` or CI.
export default {
  ...base,
  tests: "screens/**/*.e2e.ts",
  retries: 0,
  reporters: ["list"],
} satisfies E2EConfig;
