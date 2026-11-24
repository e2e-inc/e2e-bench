"use client";

import { useSyncExternalStore } from "react";

/**
 * Whether a media query matches. The static page renders as if it matches `ssr`, and switches on
 * hydration, so use it for details such as element IDs rather than for whole layouts; CSS breakpoints
 * pick the layout.
 */
export function useMedia(query: string, ssr = true) {
  return useSyncExternalStore(
    (onChange) => {
      const list = matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => matchMedia(query).matches,
    () => ssr,
  );
}

/** The width from which the page shows its wide tables instead of the stacked phone layouts. */
export const WIDE = "(min-width: 1024px)";

/** Hover handlers that ignore touch, where a tap would fire enter and leave at once and flicker. */
export function hoverOnly(onEnter: () => void, onLeave: () => void) {
  return {
    onPointerEnter: (event: React.PointerEvent) => {
      if (event.pointerType === "mouse") onEnter();
    },
    onPointerLeave: (event: React.PointerEvent) => {
      if (event.pointerType === "mouse") onLeave();
    },
  };
}
