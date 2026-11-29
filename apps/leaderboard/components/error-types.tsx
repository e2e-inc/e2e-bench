"use client";

import { percent, type ModelResult } from "@/lib/leaderboard";
import { Hint, InfoTip } from "./hint";
import { LabIcon } from "./lab-icon";
import { ModelName } from "./model-name";
import { LABEL_COLUMN, META } from "./ui";

const KINDS = [
  { key: "falsePass", label: "missed bug", hint: "the agent passed a test that had a bug.", color: "bg-e2e-fail" },
  { key: "falseFail", label: "false alarm", hint: "the agent failed a test that had no bug, with or without a decoy on screen.", color: "bg-e2e-blue-500" },
  {
    key: "unsupported",
    label: "skipped steps",
    hint: "the agent got the answer right but skipped required steps.",
    color: "bg-e2e-blue-200",
  },
  {
    key: "noVerdict",
    label: "no verdict",
    hint: "the attempt ended without a clear pass or fail.",
    color: "bg-e2e-neutral-600",
  },
] as const;

/** Room after the plot for the longest bar's share ("100%") and the gap before it. */
const SHARE_WIDTH = "3rem";
/** The axis ticks every 10% and ends on the first tick past the worst model. */
const TICK = 0.1;

/** The kinds of mistake, each with its colour and what it means. */
export function ErrorLegend({ className = "" }: { className?: string }) {
  return (
    <ul className={`${META} flex flex-wrap gap-x-e2e-40 gap-y-e2e-4 ${className}`}>
      {KINDS.map((kind) => (
        <li key={kind.key} className="flex items-center gap-e2e-8">
          <span className={`size-2 ${kind.color}`} />
          <InfoTip content={kind.hint}>{kind.label}</InfoTip>
        </li>
      ))}
    </ul>
  );
}

/**
 * Share of all attempts that went wrong, split by why: a bar per model on a shared axis, with dashed
 * grid lines behind the bars and each share right after its bar. The legend sits in the section's
 * heading (app/page.tsx).
 */
export function ErrorTypes({ models }: { models: ModelResult[] }) {
  const worst = Math.max(...models.map((m) => wrong(m) / m.attempts.total));
  const steps = Math.max(1, Math.ceil(worst / TICK - 1e-9));
  const axisMax = steps * TICK;
  const ticks = Array.from({ length: steps + 1 }, (_, i) => i * TICK);
  return (
    // `--plot-left` is where the bars start: under the name on a phone, after the label column from sm.
    // From sm a row is inset like a table's, so its highlight ends on the page's content with the name
    // clear of its edge: 20px before the name (`--inset`), and 8px after the plot, where a share rarely reaches.
    <div
      className="relative [--inset:0px] [--plot-left:0px] sm:[--inset:var(--spacing-e2e-20)] sm:[--plot-left:calc(var(--inset)+14rem+var(--spacing-e2e-20))] lg:[--plot-left:calc(var(--inset)+var(--label)+var(--spacing-e2e-20))]"
      style={{ "--label": LABEL_COLUMN, "--share": SHARE_WIDTH } as React.CSSProperties}
    >
      {/* The axis: a label over each tick and a dashed line down through the rows. A phone stacks each name
          over its bar, where the lines would run through the names, so it shows the shares alone. */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-[calc(var(--share)+var(--spacing-e2e-8))] left-(--plot-left) hidden sm:block">
        {ticks.map((tick) => (
          <div key={tick} className="absolute inset-y-0" style={{ left: `${(tick / axisMax) * 100}%` }}>
            <span
              className="type-caption absolute top-0 -translate-x-1/2 text-e2e-neutral-500"
            >
              {percent(tick, 0)}
            </span>
            <span className="absolute top-6 bottom-0 border-l border-dashed border-e2e-neutral-700" />
          </div>
        ))}
      </div>
      <div className="relative sm:pt-e2e-40">
        {models.map((model, i) => (
          <div
            key={model.id}
            style={{ "--d": `${i * 25}ms` } as React.CSSProperties}
            // The name, then the bar with its share right after it. On a phone the bar and share go under the
            // name, so names aren't cut short. Hovering a row lights it, to follow a name across to its bar.
            className="group reveal-row grid items-center gap-x-e2e-20 gap-y-e2e-4 py-e2e-8 pl-(--inset) sm:pr-e2e-8 transition-colors duration-(--duration-e2e-colour) hover:bg-e2e-neutral-800 sm:grid-cols-[14rem_1fr] sm:py-e2e-4 lg:grid-cols-[var(--label)_1fr]"
          >
            <div className="type-body-s flex min-w-0 items-center gap-e2e-8">
              <LabIcon modelId={model.id} className="size-4 shrink-0 text-e2e-blank" />
              <span className="truncate">
                <ModelName model={model} />
              </span>
            </div>
            <div className="flex items-center gap-e2e-8">
              {/* A bar is its share of the axis, which ends SHARE_WIDTH short of the row for the number. */}
              <div
                className="reveal-grow flex h-3 gap-px sm:h-5"
                style={
                  {
                    width: `calc((100% - ${SHARE_WIDTH}) * ${wrong(model) / model.attempts.total / axisMax})`,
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
              {/* On the row's own colour, so a grid line doesn't run through the number. */}
              <div className="type-body-s shrink-0 bg-e2e-terminal whitespace-nowrap text-e2e-neutral-400 transition-colors duration-(--duration-e2e-colour) group-hover:bg-e2e-neutral-800 group-hover:text-e2e-blank">
                {percent(wrong(model) / model.attempts.total, 0)}
              </div>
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
