"use client";

// e2e-site's navigation bar (apps/site/components/site-navigation.tsx). Kept close to the
// original so the two stay easy to compare: the differences are that every link leaves this page
// for e2e.com, so they are plain anchors with absolute URLs, and the menu doesn't close on a
// client navigation. When the leaderboard moves to e2e-site, delete components/site/: the site's
// layout renders its own header.

import { Popover } from "@base-ui/react/popover";
import Image from "next/image";
import { withBase } from "@/lib/base-path";
import { type ReactElement, type ReactNode, useRef, useState } from "react";
import { Logo } from "../logo";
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
import { MotionContent } from "./motion";
import {
  BrandLogo,
  DISCORD_LOGO,
  DottedIcon,
  type DottedIconName,
  GITHUB_LOGO,
  LINKEDIN_LOGO,
  MenuLink,
  X_LOGO,
} from "./primitives";

export const FOCUS =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-e2e-blue";

type MenuGroupData = {
  title: string;
  links: readonly {
    title: string;
    description: string;
    icon: DottedIconName | ReactElement;
    href: string;
  }[];
};

const groups: readonly MenuGroupData[] = [
  {
    title: "learn",
    links: [
      { title: "blog", description: "notes from the team", icon: "blog", href: "/blog" },
      {
        title: "sessions",
        description: "talks and live walkthroughs",
        icon: "sessions",
        href: "/sessions",
      },
      {
        title: "examples",
        description: "ready to run on your stack",
        icon: "cases",
        href: "/examples",
      },
      {
        title: "showcase",
        description: "open source projects tested with e2e",
        icon: "app-window",
        href: SHOWCASE_PATH,
      },
    ],
  },
  {
    title: "build",
    links: [
      {
        title: "integrations",
        description: "plug e2e into your stack",
        icon: "integrate",
        href: "/docs/integrations",
      },
      {
        title: "migrate",
        description: "move over from your current tool",
        icon: "migrate",
        href: "/docs/migrate",
      },
      {
        title: "compare",
        description: "e2e next to the alternatives",
        icon: "compare",
        href: "/compare",
      },
      {
        title: "changelog",
        description: "what is new in each release",
        icon: "changelog",
        href: E2E_CHANGELOG_URL,
      },
    ],
  },
];
const connect: MenuGroupData = {
  title: "connect",
  links: [
    {
      title: "github",
      description: "the open source code and issues",
      icon: <BrandLogo path={GITHUB_LOGO} />,
      href: E2E_GITHUB_URL,
    },
    {
      title: "discord",
      description: "chat with the team and other users",
      icon: <BrandLogo path={DISCORD_LOGO} />,
      href: DISCORD_PATH,
    },
    {
      title: "x",
      description: "releases, demos and news",
      icon: <BrandLogo path={X_LOGO} />,
      href: X_FOLLOW_URL,
    },
    {
      title: "linkedin",
      description: "company updates and hiring",
      icon: <BrandLogo path={LINKEDIN_LOGO} />,
      href: LINKEDIN_PROFILE_URL,
    },
  ],
};
/** The phone list has no room for the ambassadors panel, so it appends the page as a row. */
const AMBASSADORS_ROW = {
  title: "ambassadors",
  description: "bring e2e to your city",
  icon: "users" as const,
  href: AMBASSADORS_PATH,
};
const phoneConnect = { ...connect, links: [...connect.links, AMBASSADORS_ROW] };

/** The desktop community menu's right panel: two event photos, the program in a line, and a button. */
function AmbassadorsPanel() {
  return (
    <div className="flex flex-col gap-e2e-40 p-e2e-legacy-3 md:w-[372px] md:border-l md:border-e2e-neutral-800">
      <p className="type-caption pl-[6px] text-e2e-neutral-500">[ build ]</p>
      <div className="flex flex-col gap-[12px]">
        <div className="flex gap-[4px]">
          <Image
            src={withBase("/ambassadors/community-panels-london.webp")}
            alt=""
            width={160}
            height={86}
            sizes="160px"
            className="h-[86px] w-[160px] object-cover"
          />
          <Image
            src={withBase("/ambassadors/content-videos.webp")}
            alt=""
            width={152}
            height={86}
            sizes="152px"
            className="h-[86px] w-[152px] object-cover"
          />
        </div>
        <div>
          <p className="type-body-m text-e2e-blank">become an e2e ambassador</p>
          <p className="type-body-s text-e2e-neutral-500">
            host events. create content. grow the community.
          </p>
        </div>
      </div>
      <a
        href={site(AMBASSADORS_PATH)}
        className="e2e-button e2e-button-outline e2e-button-compact mt-auto self-start gap-[12px] whitespace-nowrap"
      >
        <span data-glitch-text>explore program</span>
      </a>
    </div>
  );
}
const MOBILE_TRIGGER_ID = "mobile-menu-trigger";
const COMMUNITY_TRIGGER_ID = "community-trigger";
const menuOf = (triggerId: string | null) =>
  triggerId === COMMUNITY_TRIGGER_ID ? "community" : "resources";
const NAV_LINK = `type-caption ${FOCUS} inline-flex h-e2e-legacy-6 items-center whitespace-nowrap hover:text-e2e-green`;

/** A bracketed nav label; only the word scrambles on hover. */
function Bracketed({ children }: { children: string }) {
  return (
    <span>
      [ <span data-glitch-text>{children}</span> ]
    </span>
  );
}

/** The menu's three-dot chevron, pointing up while the menu is open. */
function Chevron({ open }: { open: boolean }) {
  return (
    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
      <path d={open ? "M5 4h2v2H5zM2 7h2v2H2zM8 7h2v2H8z" : "M2 4h2v2H2zM8 4h2v2H8zM5 7h2v2H5z"} />
    </svg>
  );
}

/** A menu column: its bracketed title over the dotted-icon links. */
function MenuGroup({ group, className = "" }: { group: MenuGroupData; className?: string }) {
  return (
    <div className={`flex flex-col gap-[12px] p-e2e-legacy-3 ${className}`}>
      <p className="type-caption pl-[6px] text-e2e-neutral-500">[ {group.title} ]</p>
      <ul className="flex flex-col gap-e2e-legacy-1">
        {group.links.map((link) => {
          const internal = link.href.startsWith("/") && link.href !== DISCORD_PATH;
          return (
            <li key={link.title}>
              <MenuLink
                {...link}
                href={link.href.startsWith("/") ? site(link.href) : link.href}
                external={!internal}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function SiteNavigation({ github }: { github: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [triggerId, setTriggerId] = useState<string | null>(null);
  const header = useRef<HTMLElement>(null);
  const communityTrigger = useRef<HTMLButtonElement>(null);
  // Whether the last trigger change swapped resources for community or back, rather than
  // moving between the resources label and its chevron, which share a menu.
  const [menuChanged, setMenuChanged] = useState(false);
  // One popover serves both desktop menus, so moving between their triggers morphs the
  // popup instead of stacking two popups and backdrops.
  const menuName = menuOf(triggerId);
  const showsCommunity = menuName === "community";
  const menuId = `${menuName}-menu`;

  return (
    <header
      ref={header}
      className="site-navigation sticky top-0 z-40 border-b border-e2e-neutral-800"
    >
      <div className="mx-auto flex h-e2e-legacy-6 max-w-[1600px] items-center gap-e2e-legacy-1 px-e2e-legacy-2 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-e2e-legacy-2 md:px-e2e-legacy-frame">
        <a href={SITE_URL} aria-label="e2e home" className={`mr-auto flex w-fit items-center ${FOCUS}`}>
          <Logo label="" className="h-e2e-legacy-3 w-auto" />
        </a>
        <nav aria-label="site" className="order-last flex items-center gap-[20px] md:order-none">
          <a href={site("/docs")} className={`${NAV_LINK} max-md:hidden`}>
            <Bracketed>docs</Bracketed>
          </a>
          <Popover.Root
            open={open}
            triggerId={triggerId}
            // The phone menu covers the page, so it locks the scroll behind it; the desktop
            // dropdown opens on hover and leaves the page scrollable.
            modal={triggerId === MOBILE_TRIGGER_ID}
            onOpenChange={(nextOpen, details) => {
              // A desktop press follows the link; only hover opens its dropdown.
              if (details.reason === "trigger-press" && details.trigger?.tagName === "A") return;
              setOpen(nextOpen);
              // Escape and outside presses close without a trigger; keeping the last one keeps
              // the closing menu's content and returns focus to the label that opened it.
              if (details.trigger) {
                setMenuChanged(open && nextOpen && menuOf(details.trigger.id) !== menuName);
                setTriggerId(details.trigger.id);
              }
            }}
          >
            <span className="flex items-center gap-e2e-legacy-half max-md:hidden">
              <Popover.Trigger
                id="resources-trigger"
                // The payload is unused as content; Base UI re-measures the popup's size for the
                // morph only when it changes, so each menu's triggers share one.
                payload="resources"
                render={<a href={site("/blog")} role="link" onClick={() => setOpen(false)} />}
                nativeButton={false}
                openOnHover
                delay={0}
                closeDelay={150}
                className={`${NAV_LINK} cursor-pointer`}
                aria-label="resources"
                aria-controls="resources-menu"
              >
                <Bracketed>resources</Bracketed>
              </Popover.Trigger>
              <Popover.Trigger
                id="resources-toggle"
                payload="resources"
                openOnHover
                delay={0}
                closeDelay={150}
                className={`${NAV_LINK} cursor-pointer`}
                aria-label="resources menu"
                aria-controls="resources-menu"
              >
                <Chevron open={open && !showsCommunity} />
              </Popover.Trigger>
            </span>
            <Popover.Trigger
              id={COMMUNITY_TRIGGER_ID}
              ref={communityTrigger}
              payload="community"
              openOnHover
              delay={0}
              closeDelay={150}
              className={`${NAV_LINK} cursor-pointer gap-e2e-legacy-half max-md:hidden`}
              aria-label="community"
              aria-controls="community-menu"
            >
              <Bracketed>community</Bracketed>
              <Chevron open={open && showsCommunity} />
            </Popover.Trigger>
            <Popover.Trigger
              id={MOBILE_TRIGGER_ID}
              payload="resources"
              className={`type-caption ${FOCUS} inline-flex h-e2e-legacy-6 max-md:size-[33px] cursor-pointer items-center justify-center border border-e2e-neutral-700 md:hidden`}
              aria-label="menu"
              aria-controls="resources-menu"
            >
              <DottedIcon name={open ? "close" : "menu"} />
            </Popover.Trigger>
            <Popover.Backdrop className="absolute inset-x-0 top-full h-dvh bg-e2e-black/70 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
            <Popover.Portal>
              <Popover.Positioner
                // The resources menu centres under the bar; the narrower community menu
                // centres under its own label, which spans the bar's height.
                anchor={showsCommunity ? communityTrigger : header}
                side="bottom"
                align="center"
                sideOffset={showsCommunity ? 0 : -1}
                collisionPadding={0}
                // Slides between the two labels; Base UI marks it instant at rest so it never
                // drifts on scroll or resize.
                className="z-50 max-md:w-full md:h-(--positioner-height) md:w-(--positioner-width) md:transition-[top,left] md:duration-(--duration-e2e-crossfade) md:ease-e2e-menu data-instant:transition-none motion-reduce:transition-none"
              >
                <Popover.Popup
                  id={menuId}
                  className="menu w-full origin-top border-e2e-neutral-800 border-t bg-e2e-black text-e2e-off-white outline-none md:h-(--popup-height,auto) md:w-(--popup-width,auto) md:overflow-clip md:border"
                  onClick={(event) => {
                    if ((event.target as HTMLElement).closest("a")) setOpen(false);
                  }}
                >
                  <Popover.Title className="sr-only">{menuName}</Popover.Title>
                  <MotionContent>
                    <Popover.Viewport
                      className="menu-viewport"
                      data-menu-change={menuChanged || undefined}
                    >
                      {showsCommunity ? (
                        <nav aria-label="community" className="md:flex">
                          <MenuGroup group={connect} className="md:w-[352px]" />
                          <AmbassadorsPanel />
                        </nav>
                      ) : (
                        <nav
                          aria-label="resources"
                          className="max-h-[calc(100dvh-80px)] overflow-y-auto max-md:border-b max-md:border-e2e-neutral-800 md:w-[705px] md:max-w-[calc(100vw-34px)]"
                        >
                          <div className="flex flex-wrap gap-x-[20px] border-b border-e2e-neutral-800 px-e2e-legacy-3 md:hidden">
                            <a href={site("/blog")} className={NAV_LINK}>
                              <Bracketed>resources</Bracketed>
                            </a>
                            <a href={site("/docs")} className={NAV_LINK}>
                              <Bracketed>docs</Bracketed>
                            </a>
                            <a href={site("/enterprise")} className={NAV_LINK}>
                              <Bracketed>enterprise</Bracketed>
                            </a>
                          </div>
                          <div className="grid md:grid-cols-2">
                            {groups.map((group) => (
                              <MenuGroup
                                key={group.title}
                                group={group}
                                className="max-md:pb-e2e-legacy-1 md:first:border-r md:first:border-e2e-neutral-800"
                              />
                            ))}
                            {/* The desktop bar has its own community menu; the phone menu lists it here. */}
                            <MenuGroup group={phoneConnect} className="md:hidden" />
                          </div>
                        </nav>
                      )}
                    </Popover.Viewport>
                  </MotionContent>
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
          <a href={site("/enterprise")} className={`${NAV_LINK} max-md:hidden`}>
            <Bracketed>enterprise</Bracketed>
          </a>
        </nav>
        <div className="flex items-center justify-end gap-e2e-legacy-1">{github}</div>
      </div>
    </header>
  );
}
