/**
 * The path the app is served under: e2e.com forwards /bench to this deployment, and the deployment's
 * own root redirects to it (next.config.ts). Next prefixes its own links, routes and assets with it;
 * a plain `<a>` to a route and a `next/image` source to a file in public/ need `withBase`.
 */
export const BASE_PATH = "/bench";
export const withBase = (path: string) => `${BASE_PATH}${path}`;

/** Where the page lives for readers, for its canonical link. */
export const PUBLIC_URL = `https://e2e.com${BASE_PATH}`;
