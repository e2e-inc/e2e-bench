// Class strings shared across the page, after e2e-site/apps/site/components/ui.ts.

/**
 * The page frame, e2e.com's (its LANDING_CONTAINER) and the navigation's: 16px in on phones, 60px
 * from md, capped at 1600px. Every section sits in it, so their edges line up with the navigation.
 */
export const CONTAINER = "mx-auto w-full max-w-[1600px] px-e2e-legacy-2 md:px-e2e-legacy-frame";
/**
 * A labelled chart's two columns from lg: labels, then the plot. The section's heading and the chart's
 * legend share them, so the legend starts where the bars do.
 */
export const LABEL_COLUMN = "22rem";
export const LABELLED = "lg:grid lg:grid-cols-[22rem_1fr] lg:gap-x-e2e-20";
/**
 * A wide table's scroller and its first column. From lg the table is plain. Below it the table
 * scrolls sideways across the whole screen from the page frame's edge, and the first column stays
 * put at that edge, on the page's black, with a black strip beside it that hides the cells passing
 * under the frame's padding (a strip, not a shadow: a collapsed table's cells draw none). A row's own tint carries onto the pinned cell: the row is a `group`, and tints by
 * `:target` or a `data-lit` attribute.
 */
export const TABLE_SCROLL =
  "overflow-x-auto [scrollbar-width:thin] max-lg:relative max-lg:left-1/2 max-lg:w-[100cqw] max-lg:-translate-x-1/2 max-lg:overscroll-x-contain max-lg:px-e2e-legacy-2 md:max-lg:px-e2e-legacy-frame";
export const TABLE_PINNED =
  "max-lg:sticky max-lg:left-0 max-lg:z-10 max-lg:bg-e2e-terminal max-lg:before:absolute max-lg:before:inset-y-0 max-lg:before:right-full max-lg:before:w-e2e-legacy-frame max-lg:before:bg-e2e-terminal max-lg:transition-colors max-lg:duration-(--duration-e2e-colour) max-lg:group-target:bg-e2e-neutral-800 max-lg:group-data-lit:bg-e2e-neutral-800";
export const EYEBROW = "e2e-label";
export const META = "type-caption text-e2e-neutral-500";

/**
 * A segmented control's buttons: caption type, Blank when selected. On a phone the control is as wide
 * as the page's content, like the buttons, and its options share that width equally.
 */
export function segment(selected: boolean) {
  return `type-caption e2e-press cursor-pointer px-e2e-8 py-e2e-4 max-sm:flex-1 ${
    selected ? "bg-e2e-blank text-e2e-terminal" : "text-e2e-neutral-400 hover:text-e2e-blank"
  }`;
}
export const SEGMENTS = "inline-flex border border-e2e-neutral-700 p-[3px] max-sm:flex max-sm:w-full";
