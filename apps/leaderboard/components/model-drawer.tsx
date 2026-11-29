"use client";

import { Drawer } from "@base-ui/react/drawer";
import { useState } from "react";
import { rowId, type ModelResult } from "@/lib/leaderboard";
import { ModelCard } from "./model-card";

/** How far the sheet's foot hangs below the screen, so a pull upward never shows the page under it. */
const BLEED = "3rem";

/**
 * A model's numbers in a sheet that rises from the bottom of a phone's screen, for a tap on its
 * column in the hero: the same card a mouse gets on hover, with a way on to its row in the list.
 * It closes on a swipe down, a tap outside, Escape or its close button.
 */
export function ModelDrawer({
  model,
  models,
  all,
  onClose,
}: {
  /** The model to show, or null when the sheet is closed. */
  model: ModelResult | null;
  models: ModelResult[];
  all: ModelResult[];
  onClose: () => void;
}) {
  // Keep showing the last model while the sheet slides away.
  const [last, setLast] = useState(model);
  if (model && model !== last) setLast(model);
  const shown = model ?? last;

  return (
    <Drawer.Root
      open={model !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Drawer.Portal>
        <Drawer.Backdrop className="fixed inset-0 z-50 min-h-dvh bg-e2e-terminal opacity-[calc(0.7*(1-var(--drawer-swipe-progress)))] transition-opacity duration-[450ms] ease-[cubic-bezier(0.32,0.72,0,1)] data-ending-style:opacity-0 data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-starting-style:opacity-0 data-swiping:duration-0 motion-reduce:transition-none supports-[-webkit-touch-callout:none]:absolute" />
        <Drawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center">
          <Drawer.Popup
            style={{ "--bleed": BLEED } as React.CSSProperties}
            className="-mb-(--bleed) max-h-[calc(85dvh+var(--bleed))] w-full touch-auto overflow-y-auto overscroll-contain border-t border-e2e-neutral-700 bg-e2e-terminal px-e2e-20 pt-e2e-8 pb-[calc(var(--spacing-e2e-20)+env(safe-area-inset-bottom,0px)+var(--bleed))] outline-none [transform:translateY(var(--drawer-swipe-movement-y))] transition-transform duration-[450ms] ease-[cubic-bezier(0.32,0.72,0,1)] data-ending-style:[transform:translateY(calc(100%-var(--bleed)+2px))] data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-starting-style:[transform:translateY(calc(100%-var(--bleed)+2px))] data-swiping:select-none motion-reduce:transition-none"
          >
            {/* The grip a thumb pulls down on. */}
            <div aria-hidden className="mx-auto mb-e2e-20 h-0.5 w-10 bg-e2e-neutral-700" />
            <Drawer.Content>
              {shown && (
                <>
                  <Drawer.Title className="sr-only">{shown.name}</Drawer.Title>
                  <ModelCard model={shown} models={models} all={all} bare />
                  <div className="mt-e2e-20 flex gap-e2e-8 max-sm:flex-col">
                    <a href={`#${rowId(shown.id)}`} onClick={onClose} className="e2e-button e2e-button-outline flex-1">
                      see in the table
                    </a>
                    <Drawer.Close className="e2e-button e2e-button-outline">close</Drawer.Close>
                  </div>
                </>
              )}
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
