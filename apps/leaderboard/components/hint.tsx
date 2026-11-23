"use client";

import { Popover } from "@base-ui/react/popover";
import { Tooltip } from "@base-ui/react/tooltip";
import type { ReactElement, ReactNode } from "react";

/** The popup for both: Terminal with a neutral/700 border, no radius or shadow, the menu's timing. */
const POPUP =
  "type-body-s max-w-[min(280px,calc(100vw-24px))] border border-e2e-neutral-700 bg-e2e-terminal px-e2e-20 py-e2e-8 text-e2e-neutral-300 outline-none transition-[opacity,translate] duration-(--duration-e2e-menu) ease-e2e-menu data-[ending-style]:translate-y-1 data-[ending-style]:opacity-0 data-[starting-style]:translate-y-1 data-[starting-style]:opacity-0 motion-reduce:transition-none";

/** Shares one delay across the page's hints, so moving between neighbours opens the next at once. */
export function HintProvider({ children }: { children: ReactNode }) {
  return (
    <Tooltip.Provider delay={300} closeDelay={0}>
      {children}
    </Tooltip.Provider>
  );
}

/**
 * A tooltip on an element with a job of its own, such as a sort button or a matrix cell. Base UI
 * hides tooltips on touch screens, so it only adds detail the page shows elsewhere. `render` is the
 * element it wraps.
 */
export function Hint({ content, render, children }: { content: ReactNode; render: ReactElement; children?: ReactNode }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={render}>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner side="top" sideOffset={8} collisionPadding={12} className="z-50">
          <Tooltip.Popup className={POPUP}>{content}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

/**
 * A term that explains itself, such as a column name: a dotted underline that opens a popover on
 * hover, focus or tap, so the explanation reaches touch and screen reader users too.
 */
export function InfoTip({ content, children, className = "" }: { content: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Popover.Root>
      <Popover.Trigger
        openOnHover
        delay={300}
        closeDelay={0}
        className={`cursor-help underline decoration-current/40 decoration-dotted underline-offset-4 transition-colors hover:text-e2e-blank hover:decoration-current ${className}`}
      >
        {children}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" sideOffset={8} collisionPadding={12} className="z-50">
          <Popover.Popup className={POPUP}>
            <Popover.Description>{content}</Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
