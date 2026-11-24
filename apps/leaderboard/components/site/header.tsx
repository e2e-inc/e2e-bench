// e2e-site's header (apps/site/components/site-header.tsx): the navigation with the
// "star on github" button. The star count is fetched when the page builds.

import { E2E_GITHUB_REPO, E2E_GITHUB_URL } from "./links";
import { MotionContent } from "./motion";
import { SiteNavigation } from "./navigation";
import { BrandLogo, GITHUB_LOGO } from "./primitives";

/** The repo's stars, or `null` to hide the count when GitHub doesn't answer in 5s. */
async function getGithubStars(repo: string): Promise<number | null> {
  try {
    const response = await fetch(`https://api.github.com/repos/${repo}`, {
      headers: {
        Accept: "application/vnd.github+json",
        ...(process.env.GITHUB_TOKEN && { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }),
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
    const { stargazers_count: stars } = (await response.json()) as { stargazers_count?: unknown };
    return typeof stars === "number" ? stars : null;
  } catch (error) {
    console.warn(`[github-stars] ${repo} star count unavailable, hiding the count`, error);
    return null;
  }
}

/** Star counts the way GitHub's Star button renders them (1040 -> "1k", 10663 -> "10.7k"). */
function formatGithubStars(value: number) {
  const trim = (n: number) => n.toFixed(1).replace(/\.0$/, "");
  if (value < 1000) return String(Math.round(value));
  if (value < 100_000) return `${trim(value / 1000)}k`;
  if (value < 999_500) return `${Math.round(value / 1000)}k`;
  return `${trim(value / 1_000_000)}M`;
}

function GithubLinkContent({ stars, count }: { stars: number | null; count: string }) {
  return (
    <>
      <span className="flex items-center gap-e2e-legacy-1">
        <BrandLogo path={GITHUB_LOGO} className="size-[14px]" />
        <span className="hidden lg:inline">star on github</span>
      </span>
      {stars === null ? null : <span className={count}>{formatGithubStars(stars)}</span>}
    </>
  );
}

function GithubLink({ stars }: { stars: number | null }) {
  const button = `e2e-button e2e-button-outline e2e-button-compact gap-[12px] whitespace-nowrap ${stars === null ? "" : "lg:pr-[13px]"}`;
  return (
    <a href={E2E_GITHUB_URL} target="_blank" rel="noreferrer" className={`${button} relative`}>
      <GithubLinkContent stars={stars} count="text-e2e-neutral-500" />
      <span className="sr-only lg:hidden">star on github</span>
      <span aria-hidden="true" data-glitch-copy className={`${button} glitch-copy`}>
        <GithubLinkContent stars={stars} count="" />
      </span>
    </a>
  );
}

export async function SiteHeader() {
  const stars = await getGithubStars(E2E_GITHUB_REPO);
  return (
    <MotionContent>
      <SiteNavigation github={<GithubLink stars={stars} />} />
    </MotionContent>
  );
}
