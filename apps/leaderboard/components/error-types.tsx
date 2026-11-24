"use client";

import { percent, type ModelResult } from "@/lib/leaderboard";
import { Hint, InfoTip } from "./hint";
import { LabIcon } from "./lab-icon";
import { META } from "./ui";

const KINDS = [
  { key: "falsePass", label: "missed bug", hint: "The agent passed a test that had a bug.", color: "bg-e2e-fail" },
  { key: "falseFail", label: "false alarm", hint: "The agent failed a test that had no bug, with or without a decoy on screen.", color: "bg-e2e-blue-500" },
  {
    key: "unsupported",
    label: "skipped steps",
    hint: "The agent got the answer right but skipped required steps.",
    color: "bg-e2e-blue-200",
  },
  {
    key: "noVerdict",
    label: "no verdict",
    hint: "The attempt ended without a clear pass or fail.",
    color: "bg-e2e-neutral-600",
  },
] as const;

/** Share of all attempts that went wrong, split by why. */
export function ErrorTypes({ models }: { models: ModelResult[] }) {
  const max = Math.max(...models.map((m) => wrong(m) / m.attempts.total));
  return (
    <div>
      <ul className={`${META} mb-e2e-20 flex flex-wrap gap-x-e2e-20 gap-y-e2e-4`}>
        {KINDS.map((kind) => (
          <li key={kind.key} className="flex items-center gap-e2e-8">
            <span className={`size-2 ${kind.color}`} />
            <InfoTip content={kind.hint}>{kind.label}</InfoTip>
          </li>
        ))}
      </ul>
      <div className="border-t border-e2e-neutral-800">
        {models.map((model, i) => (
          <div
            key={model.id}
            style={{ "--d": `${i * 25}ms` } as React.CSSProperties}
            // On a phone, the name and share share a line and the bar runs full width below, so names aren't cut short.
            className="reveal-row grid grid-cols-[1fr_auto] items-center gap-x-e2e-20 gap-y-e2e-8 border-b border-e2e-neutral-800 py-e2e-8 sm:grid-cols-[14rem_1fr_4rem]"
          >
            <div className="type-body-s flex min-w-0 items-center gap-e2e-8">
              <LabIcon modelId={model.id} className="size-4 shrink-0 text-e2e-blank" />
              <span className="truncate">{model.name}</span>
            </div>
            <div
              className="reveal-grow col-span-2 row-start-2 flex h-3 gap-px sm:col-span-1 sm:row-start-1 sm:h-5"
              style={
                {
                  width: `${(wrong(model) / model.attempts.total / max) * 100}%`,
                  "--d": `${100 + i * 25}ms`,
                } as React.CSSProperties
              }
            >
              {KINDS.map((kind) => {
                const count = model.errors[kind.key];
                if (!count) return null;
                return (
                  <Hint
                    key={kind.key}
                    content={`${kind.label}: ${count} of ${model.attempts.total} attempts`}
                    render={<div className={kind.color} style={{ flexGrow: count }} />}
                  />
                );
              })}
            </div>
            <div className="type-body-s text-right text-e2e-neutral-400">
              {percent(wrong(model) / model.attempts.total, 0)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function wrong(model: ModelResult) {
  const e = model.errors;
  return e.falsePass + e.falseFail + e.unsupported + e.noVerdict;
}
