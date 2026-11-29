// The navigation's primitives, copied from e2e-site: DottedIcon and MenuLink from
// apps/design-system/components/primitives.tsx (only the icons this app draws), and the
// brand marks from apps/site/components/icons.

import type { ReactElement } from "react";

const dottedIcons = {
  blog: ["XXXXX", ".....", "XXXXX", ".....", "XXX.."],
  cases: ["....X", "..X.X", "..X.X", "X.X.X", "X.X.X"],
  sessions: [".X...", ".XX..", ".XXX.", ".XX..", ".X..."],
  integrate: ["..X..", "..X..", "XXXXX", "..X..", "..X.."],
  migrate: ["..X..", "...X.", "XXXXX", "...X.", "..X.."],
  compare: ["X...X", "X...X", "X.X.X", "X...X", "X...X"],
  changelog: ["X.XXX", ".....", "X.XXX", ".....", "X.XXX"],
  close: [".......", ".X...X.", "..X.X..", "...X...", "..X.X..", ".X...X.", "......."],
  menu: [".......", "XXXXXXX", ".......", "XXXXXXX", ".......", "XXXXXXX", "......."],
  "app-window": ["XXXXXXX", "X.....X", "XXXXXXX", "X.....X", "X.....X", "X.....X", "XXXXXXX"],
  users: [".X...X.", "X.X.X.X", ".X...X.", ".......", "XXX.XXX", "X.X.X.X", "X.X.X.X"],
  // The evaluation method's groups (components/method.tsx): four line-drawn icons, with one tick among them.
  crosshair: ["...X...", ".XXXXX.", ".X...X.", "XX.X.XX", ".X...X.", ".XXXXX.", "...X..."],
  flask: [".XXXXX.", "..X.X..", "..X.X..", ".X...X.", "X.XXX.X", "X.....X", "XXXXXXX"],
  check: [".......", "......X", ".....X.", "X...X..", ".X.X...", "..X....", "......."],
  hash: [".X...X.", ".X...X.", "XXXXXXX", ".X...X.", "XXXXXXX", ".X...X.", ".X...X."],
} as const satisfies Record<string, readonly string[]>;
export type DottedIconName = keyof typeof dottedIcons;

function dottedIconPath(rows: readonly string[]) {
  return rows
    .flatMap((row, y) =>
      [...row].map((cell, x) => (cell === "X" ? `M${x * 3} ${y * 3}h2v2h-2z` : "")),
    )
    .join("");
}

/**
 * Draws in `currentColor` at its native size (3n - 1 px for an n-dot grid).
 * Decorative by default; pass `label` when the icon is the only content.
 */
export function DottedIcon({ name, label }: { name: DottedIconName; label?: string }) {
  const rows = dottedIcons[name];
  const size = rows.length * 3 - 1;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      fill="currentColor"
      shapeRendering="crispEdges"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-icon={name}
      className="shrink-0"
    >
      <path d={dottedIconPath(rows)} />
    </svg>
  );
}

export function MenuLink({
  href,
  title,
  description,
  icon,
  external = false,
}: {
  href: string;
  title: string;
  description: string;
  /** A dotted icon's name, or an element drawn in `currentColor` for marks the set has
   * no place for, such as another company's logo. */
  icon: DottedIconName | ReactElement;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      className="group flex min-h-14 items-center gap-e2e-20 p-e2e-8 hover:bg-e2e-neutral-800 focus-visible:bg-e2e-neutral-800"
    >
      <span className="flex size-10 shrink-0 items-center justify-center bg-e2e-neutral-800 text-e2e-blank group-hover:bg-e2e-signal group-focus-visible:bg-e2e-signal">
        {typeof icon === "string" ? <DottedIcon name={icon} /> : icon}
      </span>
      <span className="min-w-0">
        <span className="type-body-m block text-e2e-blank">
          {title}
          {external ? <span aria-label="external link"> ↗</span> : null}
        </span>
        <span className="type-body-s block text-e2e-neutral-500">{description}</span>
      </span>
    </a>
  );
}

/**
 * Another company's official mark in `currentColor`, for a 40px menu tile. The brand draws
 * third-party logos as they are, not as dotted icons; at 16px the mark sits on whole pixels.
 */
export function BrandLogo({ path, className = "shrink-0" }: { path: string; className?: string }) {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d={path} />
    </svg>
  );
}

/** Other companies' marks (simpleicons.org), each one path in a 24×24 viewBox. */
export const GITHUB_LOGO =
  "M12 .297C5.373.297 0 5.67 0 12.297c0 5.302 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.725-4.042-1.61-4.042-1.61-.546-1.385-1.333-1.755-1.333-1.755-1.089-.745.083-.729.083-.729 1.205.085 1.838 1.237 1.838 1.237 1.07 1.835 2.809 1.305 3.495.998.108-.776.42-1.305.763-1.605-2.665-.305-5.467-1.335-5.467-5.93 0-1.31.468-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.4 3-.405 1.02.005 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.622-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297 24 5.67 18.627.297 12 .297";
export const DISCORD_LOGO =
  "M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z";
export const X_LOGO =
  "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z";
export const LINKEDIN_LOGO =
  "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z";
