// e2e-site's link constants (components/landing/links.ts, lib/constants/community.ts). The site
// links its own pages by path; this app is served apart from it, so `site()` makes them absolute.

export const SITE_URL = "https://e2e.com";
export const site = (path: string) => `${SITE_URL}${path}`;

export const E2E_GITHUB_REPO = "e2e-inc/e2e";
export const E2E_GITHUB_URL = `https://github.com/${E2E_GITHUB_REPO}`;
export const E2E_CHANGELOG_URL = `${E2E_GITHUB_URL}/blob/main/packages/e2e/CHANGELOG.md`;
export const DISCORD_PATH = "/discord";
export const X_FOLLOW_URL = "https://x.com/intent/user?screen_name=e2e";
export const LINKEDIN_PROFILE_URL = "https://www.linkedin.com/company/e2e-inc/";
export const SHOWCASE_PATH = "/showcase";
export const AMBASSADORS_PATH = "/ambassadors";
