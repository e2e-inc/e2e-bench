"use client";

import { useState } from "react";
import { providerColor, X_METRICS, type ModelResult, type XMetric } from "@/lib/leaderboard";
import { LeaderboardTable } from "./leaderboard-table";
import { ScoreChart } from "./score-chart";

/** The chart and the table share the x metric and the highlighted model. */
export function Leaderboard({ models }: { models: ModelResult[] }) {
  const [metric, setMetric] = useState<XMetric>("costUsd");
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const providers = [...new Set(models.map((m) => m.provider))];

  return (
    <section aria-label="Leaderboard" className="space-y-8">
      <figure className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-6 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <MetricToggle value={metric} onChange={setMetric} />
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500">
            {providers.map((provider) => (
              <li key={provider} className="flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ background: providerColor(provider) }} />
                {provider}
              </li>
            ))}
            <li className="flex items-center gap-1.5">
              <svg width="18" height="4" aria-hidden className="text-zinc-400">
                <line
                  x1="1"
                  x2="17"
                  y1="2"
                  y2="2"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeDasharray="1 5"
                  strokeLinecap="round"
                />
              </svg>
              Best value
            </li>
          </ul>
        </div>
        <ScoreChart models={models} metric={metric} highlighted={highlighted} onHighlight={setHighlighted} />
        <figcaption className="mt-2 text-xs text-zinc-500">
          Vertical lines show the 95% interval of each score. The dotted line joins models that no other model beats on
          both score and {X_METRICS[metric].label.toLowerCase()}.
        </figcaption>
      </figure>
      <LeaderboardTable
        models={models}
        metric={metric}
        onMetricChange={setMetric}
        highlighted={highlighted}
        onHighlight={setHighlighted}
      />
    </section>
  );
}

function MetricToggle({ value, onChange }: { value: XMetric; onChange: (metric: XMetric) => void }) {
  return (
    <div
      role="radiogroup"
      aria-label="Compare score with"
      className="inline-flex rounded-lg border border-zinc-200 p-0.5 dark:border-zinc-800"
    >
      {(Object.keys(X_METRICS) as XMetric[]).map((key) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          onClick={() => onChange(key)}
          className={`rounded-md px-3 py-1 text-sm transition-colors ${
            value === key
              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
              : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
          }`}
        >
          {X_METRICS[key].label}
        </button>
      ))}
    </div>
  );
}
