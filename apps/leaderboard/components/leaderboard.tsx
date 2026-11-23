"use client";

import { useState } from "react";
import { X_METRICS, type ModelResult, type XMetric } from "@/lib/leaderboard";
import { LeaderboardTable } from "./leaderboard-table";
import { ScoreChart } from "./score-chart";
import { META, PANEL, SEGMENTS, segment } from "./ui";

/** The chart and the table share the x metric and the highlighted model. */
export function Leaderboard({ models }: { models: ModelResult[] }) {
  const [metric, setMetric] = useState<XMetric>("costUsd");
  const [highlighted, setHighlighted] = useState<string | null>(null);

  return (
    <div aria-label="Leaderboard" className="flex flex-col gap-e2e-40">
      <figure className={`${PANEL} p-e2e-20 md:p-e2e-40`}>
        <div className="mb-e2e-20 flex flex-wrap items-center justify-between gap-e2e-20">
          <MetricToggle value={metric} onChange={setMetric} />
          <ul className={`${META} flex flex-wrap gap-x-e2e-20 gap-y-e2e-4`}>
            <li className="flex items-center gap-e2e-8">
              <span className="size-2 bg-e2e-blue-400" />
              model
            </li>
            <li className="flex items-center gap-e2e-8">
              <span className="h-3 w-px bg-e2e-blue-400/50" />
              95% interval
            </li>
            <li className="flex items-center gap-e2e-8">
              <svg width="18" height="4" aria-hidden className="text-e2e-neutral-400">
                <line x1="1" x2="17" y1="2" y2="2" stroke="currentColor" strokeWidth="2" strokeDasharray="2 4" />
              </svg>
              best value
            </li>
          </ul>
        </div>
        <ScoreChart models={models} metric={metric} highlighted={highlighted} onHighlight={setHighlighted} />
        <figcaption className="type-body-s mt-e2e-8 text-e2e-neutral-500">
          The dotted line joins models that no other model beats on both score and{" "}
          {X_METRICS[metric].label.toLowerCase()}.
        </figcaption>
      </figure>
      <LeaderboardTable
        models={models}
        metric={metric}
        onMetricChange={setMetric}
        highlighted={highlighted}
        onHighlight={setHighlighted}
      />
    </div>
  );
}

function MetricToggle({ value, onChange }: { value: XMetric; onChange: (metric: XMetric) => void }) {
  return (
    <div role="radiogroup" aria-label="Compare score with" className={SEGMENTS}>
      {(Object.keys(X_METRICS) as XMetric[]).map((key) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          onClick={() => onChange(key)}
          className={segment(value === key)}
        >
          {X_METRICS[key].label}
        </button>
      ))}
    </div>
  );
}
