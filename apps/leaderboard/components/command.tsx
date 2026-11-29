"use client";

import { useEffect, useRef, useState } from "react";

/* e2e.com's hero command, ported from e2e-site/apps/design-system/components/command.tsx. */

const CASSETTE_MONO_ADVANCE_EM = 0.62;
const FEEDBACK_MS = 2000;
const feedback = {
  copied: { icon: "check", status: "copied" },
  unavailable: { icon: "close", status: "copy unavailable; use" },
} as const;

const icons = {
  copy: ["..XXXXX", "......X", "XXXXX.X", "X...X.X", "X...X.X", "X...X..", "XXXXX.."],
  check: [".......", "......X", ".....X.", "X...X..", ".X.X...", "..X....", "......."],
  close: [".......", ".X...X.", "..X.X..", "...X...", "..X.X..", ".X...X.", "......."],
} as const;

/** One path of 2x2 squares on a 3px pitch, so a grid of n dots is 3n - 1 px wide. */
function DottedIcon({ name }: { name: keyof typeof icons }) {
  const rows = icons[name];
  const size = rows.length * 3 - 1;
  const d = rows
    .flatMap((row, y) => [...row].map((cell, x) => (cell === "X" ? `M${x * 3} ${y * 3}h2v2h-2z` : "")))
    .join("");
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      fill="currentColor"
      shapeRendering="crispEdges"
      aria-hidden
      data-icon={name}
      className="shrink-0"
    >
      <path d={d} />
    </svg>
  );
}

export function Command({ command = "npx e2e init" }: { command?: string }) {
  const [result, setResult] = useState<keyof typeof feedback | null>(null);
  const code = useRef<HTMLElement>(null);
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(reset.current), []);
  /** Copies the command, or selects it for a manual copy when the clipboard is unavailable. */
  async function copy() {
    clearTimeout(reset.current);
    let copied = true;
    try {
      await navigator.clipboard.writeText(command);
    } catch {
      copied = false;
      const text = code.current?.firstChild;
      if (text) getSelection()?.setBaseAndExtent(text, 0, text, command.length);
    }
    setResult(copied ? "copied" : "unavailable");
    reset.current = setTimeout(() => setResult(null), FEEDBACK_MS);
  }
  return (
    <div className="relative max-w-full max-sm:w-full">
      {/* On a phone the box is as wide as the page's content, like the buttons beside it, with the copy button at its end. */}
      <div className="e2e-action max-sm:flex">
        <span
          aria-hidden="true"
          style={{ width: `${CASSETTE_MONO_ADVANCE_EM}em` }}
          className="shrink-0 text-e2e-neutral-600"
        >
          $
        </span>
        <code
          ref={code}
          style={{ width: `${command.length * CASSETTE_MONO_ADVANCE_EM}em` }}
          className="min-w-0 overflow-hidden font-cassette-mono leading-normal text-ellipsis whitespace-nowrap max-sm:grow"
        >
          {command}
        </code>
        <button
          type="button"
          onClick={copy}
          aria-label={`copy ${command}`}
          className="e2e-press flex size-10 shrink-0 cursor-pointer items-center justify-center bg-e2e-signal text-e2e-blank hover:bg-e2e-pipeline focus-visible:outline-2 focus-visible:outline-e2e-pass"
        >
          <DottedIcon name={result ? feedback[result].icon : "copy"} />
        </button>
      </div>
      <p role="status" className="sr-only">
        {result && `${feedback[result].status} ${command}`}
      </p>
    </div>
  );
}
