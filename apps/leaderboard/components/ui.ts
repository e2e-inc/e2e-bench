// Class strings shared across the page, after e2e-site/apps/site/components/ui.ts.

export const CONTAINER = "mx-auto w-full max-w-[1248px] px-e2e-20 md:px-e2e-40";
export const LINK =
  "text-e2e-blue-400 underline decoration-e2e-blue-400/40 underline-offset-[3px] transition-colors hover:decoration-e2e-blue-400";
export const EYEBROW = "e2e-label";
export const META = "type-caption text-e2e-neutral-500";
export const PANEL = "border border-e2e-neutral-800";

/** A segmented control's buttons: caption type, Blank when selected. */
export function segment(selected: boolean) {
  return `type-caption e2e-press cursor-pointer px-e2e-8 py-e2e-4 ${
    selected ? "bg-e2e-blank text-e2e-terminal" : "text-e2e-neutral-400 hover:text-e2e-blank"
  }`;
}
export const SEGMENTS = "inline-flex border border-e2e-neutral-700 p-[3px]";
