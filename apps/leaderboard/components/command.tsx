"use client";

import { useEffect, useState } from "react";

/** The brand's command box: Mono/M behind `$`, with a copy action. */
export function Command({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <div className="inline-flex min-h-12 items-stretch border border-e2e-neutral-700 bg-e2e-terminal">
      <code className="type-mono-m flex items-center gap-e2e-8 px-e2e-20">
        <span aria-hidden className="text-e2e-neutral-500">
          $
        </span>
        {command}
      </code>
      <button
        type="button"
        onClick={() => navigator.clipboard.writeText(command).then(() => setCopied(true))}
        className={`type-caption e2e-press min-w-[7.5rem] cursor-pointer border-l border-e2e-neutral-700 px-e2e-20 ${
          copied ? "bg-e2e-pass text-e2e-terminal" : "hover:bg-e2e-blank hover:text-e2e-terminal"
        }`}
      >
        <span aria-live="polite">{copied ? "[ copied ]" : "[ copy ]"}</span>
      </button>
    </div>
  );
}
