// e2e.com's footer (the site's components/site-footer.tsx and view-toggle.tsx): the link columns,
// the sign spread into wide bars, and the bottom row. Its links go to e2e.com.

import {
  AMBASSADORS_PATH,
  DISCORD_PATH,
  E2E_CHANGELOG_URL,
  E2E_GITHUB_URL,
  LINKEDIN_PROFILE_URL,
  SHOWCASE_PATH,
  SITE_URL,
  X_FOLLOW_URL,
  site,
} from "./links";
import { BASE_PATH, withBase } from "@/lib/base-path";
import { CONTAINER } from "../ui";
import { FooterSpread } from "./footer-spread";
import { MotionContent } from "./motion";

const PRIVACY_PATH = "/privacy";

// The wide bars the sign spreads into at the end of the page (Figma "Visual",
// 607:4840), as [x, y, width]; every bar is 36 tall. Rendered as the resting
// state; the motion (footer-spread.tsx) starts them from the sign.
const FOOTER_BARS = [
  [227, 0, 985],
  [31, 56, 307],
  [1100, 56, 302],
  [1, 111, 1438],
  [37, 167, 302],
  [227, 223, 985],
  [37, 277, 302],
  [0, 333, 1438],
  [37, 388, 302],
  [1101, 388, 307],
  [228, 444, 985],
] as const;
const FOOTER_BAR_HEIGHT = 36;

const footerColumns: { title: string; links: [label: string, href: string][]; className?: string }[] = [
  {
    title: "learn",
    links: [
      ["blog", site("/blog#top")],
      ["docs", site("/docs")],
      ["examples", site("/examples")],
      ["sessions", site("/sessions")],
      ["showcase", site(SHOWCASE_PATH)],
    ],
  },
  {
    title: "build",
    links: [
      ["integrations", site("/docs/integrations")],
      ["migrate", site("/docs/migrate")],
      ["compare", site("/compare")],
      // This page, as e2e.com's footer lists it.
      ["bench", BASE_PATH],
      ["changelog", E2E_CHANGELOG_URL],
    ],
  },
  // On phones the columns pair up in the phone design's order (Figma 1020:38283): learn and
  // build, company and solutions, legal and community; legal is the bottom row's links,
  // which the phone shows as a column instead.
  { title: "solutions", links: [["enterprise", site("/enterprise")]], className: "max-md:order-4" },
  {
    title: "company",
    links: [
      ["team", site("/team")],
      ["careers", site("/careers")],
      ["contact", site("/contact")],
    ],
    className: "max-md:order-3",
  },
  {
    title: "legal",
    links: [["privacy", site(PRIVACY_PATH)]],
    className: "max-md:order-5 md:hidden",
  },
  {
    title: "community",
    links: [
      ["github", E2E_GITHUB_URL],
      ["discord", site(DISCORD_PATH)],
      ["x", X_FOLLOW_URL],
      ["linkedin", LINKEDIN_PROFILE_URL],
      ["ambassadors", site(AMBASSADORS_PATH)],
    ],
    className: "max-md:order-6",
  },
];

/** One option: a filled dot when it is the current view, a link to it otherwise. */
function Option({ label, href }: { label: string; href?: string }) {
  const dot = (
    <span
      aria-hidden
      className={`size-3 rounded-full border ${href ? "border-e2e-blue-300" : "border-e2e-off-white bg-e2e-off-white"}`}
    />
  );
  if (!href) {
    return (
      <span aria-current="page" className="flex items-center gap-e2e-legacy-1 text-e2e-off-white">
        {dot}
        {label}
      </span>
    );
  }
  return (
    <a href={href} className="flex items-center gap-e2e-legacy-1 hover:text-e2e-off-white">
      {dot}
      {label}
    </a>
  );
}

/**
 * "view as: human / agent". e2e.com's agent view is a page's markdown twin; this page's is the
 * data it is built from.
 */
function ViewToggle() {
  return (
    <div className="flex items-center gap-e2e-legacy-3">
      <span>view as:</span>
      <Option label="human" />
      <Option label="agent" href={withBase("/leaderboard.json")} />
    </div>
  );
}

export function SiteFooter() {
  return (
    <MotionContent>
      <FooterSpread className="footer relative bg-e2e-navy text-e2e-blue-200">
        <div data-footer-inner className="footer-inner pt-e2e-legacy-8 max-md:pb-e2e-legacy-5">
          {/* The 20px between the phone's column pair is the design's figure (Figma 1020:38283),
              off the 8px scale. */}
          <div
            className={`${CONTAINER} grid grid-cols-2 gap-x-[20px] gap-y-e2e-legacy-5 sm:grid-cols-3 md:grid-cols-5 md:gap-x-e2e-legacy-3 md:gap-y-e2e-legacy-6 md:pb-e2e-legacy-8 md:pt-e2e-legacy-5`}
          >
            {footerColumns.map((column) => (
              <div key={column.title} className={column.className}>
                <h2 className="type-caption mb-e2e-legacy-2 text-e2e-blue-200 md:mb-e2e-legacy-3 md:text-e2e-blue-300">
                  {column.title}
                </h2>
                <ul className="flex flex-col gap-e2e-legacy-2">
                  {column.links.map(([label, href]) => (
                    <li key={label}>
                      <a href={href} className="type-body-s hover:text-e2e-off-white max-md:type-body-m max-md:text-e2e-off-white">
                        <span data-glitch-text>{label}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {/* The phone design puts the view toggle under the columns; desktop keeps it in the
              bottom row. The toggle is links, so each width renders its own copy. */}
          <div className={`${CONTAINER} type-caption mt-e2e-legacy-10 md:hidden`}>
            <ViewToggle />
          </div>
          <a href={SITE_URL} aria-label="e2e home" className="block w-full text-e2e-off-white max-md:mt-e2e-legacy-5">
            <div data-footer-logo className="crt">
              <svg viewBox="0 0 1440 480" fill="currentColor" aria-hidden className="block h-auto w-full">
                {FOOTER_BARS.map(([x, y, width]) => (
                  <rect key={`${x}-${y}`} x={x} y={y} width={width} height={FOOTER_BAR_HEIGHT} />
                ))}
              </svg>
            </div>
          </a>
          <div
            data-footer-row
            className={`${CONTAINER} type-caption hidden flex-wrap items-center justify-between gap-e2e-legacy-3 py-e2e-legacy-3 md:flex`}
          >
            <ViewToggle />
            <a href={site(PRIVACY_PATH)}>privacy</a>
          </div>
        </div>
      </FooterSpread>
    </MotionContent>
  );
}
