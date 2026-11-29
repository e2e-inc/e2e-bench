import type { NextConfig } from "next";
import { BASE_PATH } from "./lib/base-path.ts";

const nextConfig: NextConfig = {
  basePath: BASE_PATH,
  // The deployment's own root, and the data's address from before the app moved under the base path.
  async redirects() {
    return [
      { source: "/", destination: BASE_PATH, basePath: false, permanent: false },
      { source: "/leaderboard.json", destination: `${BASE_PATH}/leaderboard.json`, basePath: false, permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
