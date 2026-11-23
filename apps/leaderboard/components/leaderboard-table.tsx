"use client";

import { useState } from "react";
import { formatMetric, percent, providerColor, X_METRICS, type ModelResult, type XMetric } from "@/lib/leaderboard";

type SortKey = "score" | "bugsCaught" | "cleanPassed" | XMetric;

const COLUMNS: { key: SortKey; label: string; hint: string }[] = [
  {
    key: "score",
    label: "Score",
    hint: "Balanced accuracy: the mean of bugs caught and clean runs passed. 50% is chance.",
  },
  {
    key: "bugsCaught",
    label: "Bugs caught",
    hint: "Buggy runs where the agent did the steps and its final assert failed.",
  },
  {
    key: "cleanPassed",
    label: "Clean passed",
    hint: "Clean runs where the agent did the steps and its final assert passed.",
  },
  { key: "costUsd", label: "Cost", hint: "Average cost per attempt" },
  { key: "timeSec", label: "Time", hint: "Average wall-clock time per attempt" },
  { key: "tokens", label: "Tokens", hint: "Average tokens per attempt" },
  { key: "steps", label: "Steps", hint: "Average agent steps per attempt" },
];

const HIGHER_IS_BETTER = new Set<SortKey>(["score", "bugsCaught", "cleanPassed"]);

function value(model: ModelResult, key: SortKey) {
  if (key === "score") return model.score.value;
  if (key === "bugsCaught") return model.bugsCaught.value;
  if (key === "cleanPassed") return model.cleanPassed.value;
  return model.perAttempt[key];
}

type Props = {
  models: ModelResult[];
  metric: XMetric;
  onMetricChange: (metric: XMetric) => void;
  highlighted: string | null;
  onHighlight: (id: string | null) => void;
};

export function LeaderboardTable({ models, metric, onMetricChange, highlighted, onHighlight }: Props) {
  const [sort, setSort] = useState<{ key: SortKey; best: boolean }>({ key: "score", best: true });
  const rank = new Map(models.map((m, i) => [m.id, i + 1]));
  const sorted = [...models].sort((a, b) => {
    const diff = value(a, sort.key) - value(b, sort.key);
    const bestFirst = HIGHER_IS_BETTER.has(sort.key) ? -diff : diff;
    return sort.best ? bestFirst : -bestFirst;
  });

  const onSort = (key: SortKey) => {
    setSort((s) => ({ key, best: s.key === key ? !s.best : true }));
    if (key in X_METRICS) onMetricChange(key as XMetric);
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-zinc-200 text-left text-zinc-500 dark:border-zinc-800">
            <th className="w-10 py-2.5 pr-2 font-normal">#</th>
            <th className="py-2.5 pr-4 font-normal">Model</th>
            {COLUMNS.map((col) => {
              const sorted = sort.key === col.key;
              const isChartAxis = col.key === metric;
              return (
                <th
                  key={col.key}
                  aria-sort={
                    sorted ? (sort.best === HIGHER_IS_BETTER.has(col.key) ? "descending" : "ascending") : undefined
                  }
                  className="py-1.5 pl-3 text-right font-normal"
                >
                  <button
                    type="button"
                    title={col.hint}
                    onClick={() => onSort(col.key)}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 ${
                      sorted || isChartAxis ? "text-zinc-900 dark:text-zinc-100" : ""
                    } ${isChartAxis ? "bg-zinc-100 dark:bg-zinc-800" : ""}`}
                  >
                    {col.label}
                    <span aria-hidden className={`text-[10px] ${sorted ? "" : "invisible"}`}>
                      {sort.best === HIGHER_IS_BETTER.has(col.key) ? "▼" : "▲"}
                    </span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((model) => (
            <tr
              key={model.id}
              onPointerEnter={() => onHighlight(model.id)}
              onPointerLeave={() => onHighlight(null)}
              className={`border-b border-zinc-100 transition-colors dark:border-zinc-900 ${
                highlighted === model.id ? "bg-zinc-100/80 dark:bg-zinc-900" : ""
              }`}
            >
              <td className="py-3 pr-2 text-zinc-400 tabular-nums">{rank.get(model.id)}</td>
              <td className="py-3 pr-4">
                <div className="flex items-center gap-2.5">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: providerColor(model.provider) }}
                  />
                  <div>
                    <div className="font-medium whitespace-nowrap">{model.name}</div>
                    <div className="text-xs text-zinc-500">{model.provider}</div>
                  </div>
                </div>
              </td>
              <td className="py-3 pl-3 text-right">
                <div className="flex items-center justify-end gap-3">
                  <div className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-zinc-100 sm:block dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full"
                      style={{ width: percent(model.score.value), background: providerColor(model.provider) }}
                    />
                  </div>
                  <span
                    className="w-14 font-semibold tabular-nums"
                    title={`95% interval: ${percent(model.score.ci95[0])} to ${percent(model.score.ci95[1])}`}
                  >
                    {percent(model.score.value)}
                  </span>
                </div>
              </td>
              <td className="py-3 pl-3 text-right tabular-nums">{percent(model.bugsCaught.value)}</td>
              <td className="py-3 pl-3 text-right tabular-nums">{percent(model.cleanPassed.value)}</td>
              {(Object.keys(X_METRICS) as XMetric[]).map((key) => (
                <td key={key} className="py-3 pl-3 text-right text-zinc-600 tabular-nums dark:text-zinc-300">
                  {formatMetric(key, model.perAttempt[key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
