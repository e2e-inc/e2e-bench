"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { formatMetric, percent, rowId, seriesColors, X_METRICS, type ModelResult, type XMetric } from "@/lib/leaderboard";
import { Hint } from "./hint";
import { LabIcon } from "./lab-icon";

type SortKey = "score" | "bugsCaught" | "cleanPassed" | "decoysPassed" | XMetric;

const COLUMNS: { key: SortKey; label: string; hint: string }[] = [
  {
    key: "score",
    label: "score",
    hint: "Bugs caught and clean runs correctly passed, weighted equally.",
  },
  {
    key: "bugsCaught",
    label: "bugs caught",
    hint: "How often the agent completed the steps and caught the bug.",
  },
  {
    key: "cleanPassed",
    label: "clean passed",
    hint: "How often the agent completed the steps and correctly passed a clean test.",
  },
  {
    key: "decoysPassed",
    label: "decoys passed",
    hint: "How often the agent correctly passed a test with something on screen that looks wrong but isn't what the test checks. Not part of the score.",
  },
  { key: "costUsd", label: "cost", hint: "Average cost per attempt" },
  { key: "timeSec", label: "time", hint: "Average time per attempt" },
  { key: "tokens", label: "tokens", hint: "Average tokens per attempt" },
  { key: "steps", label: "steps", hint: "Average agent steps per attempt" },
];

const HIGHER_IS_BETTER = new Set<SortKey>(["score", "bugsCaught", "cleanPassed", "decoysPassed"]);

const CELL = "type-body-m py-e2e-8 pl-e2e-20 text-right whitespace-nowrap";

function value(model: ModelResult, key: SortKey) {
  if (key === "score") return model.score.value;
  if (key === "bugsCaught") return model.bugsCaught.value;
  if (key === "cleanPassed") return model.cleanPassed.value;
  // Rows from before decoys sort below every measured one.
  if (key === "decoysPassed") return model.decoysPassed?.value ?? -1;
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
  const colors = seriesColors(models);
  const columns = COLUMNS.filter((col) => col.key !== "decoysPassed" || models.some((m) => m.decoysPassed));
  const sorted = [...models].sort((a, b) => {
    const diff = value(a, sort.key) - value(b, sort.key);
    const bestFirst = HIGHER_IS_BETTER.has(sort.key) ? -diff : diff;
    return sort.best ? bestFirst : -bestFirst;
  });

  // Rows glide from where they were to their new place when the sort changes.
  const rows = useRef(new Map<string, HTMLTableRowElement>());
  const before = useRef<Map<string, number> | null>(null);
  useLayoutEffect(() => {
    const previous = before.current;
    before.current = null;
    if (!previous || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    rows.current.forEach((row, id) => {
      const shift = (previous.get(id) ?? 0) - row.getBoundingClientRect().top;
      if (Math.abs(shift) < 1) return;
      row.animate([{ transform: `translateY(${shift}px)` }, { transform: "none" }], {
        duration: 600,
        easing: "cubic-bezier(0.16, 1, 0.3, 1)",
      });
    });
  }, [sort]);

  const onSort = (key: SortKey) => {
    before.current = new Map([...rows.current].map(([id, row]) => [id, row.getBoundingClientRect().top]));
    setSort((s) => ({ key, best: s.key === key ? !s.best : true }));
    if (key in X_METRICS) onMetricChange(key as XMetric);
  };

  return (
    <div className="overflow-x-auto [scrollbar-width:thin]">
      <table className="w-full min-w-[820px] border-collapse">
        <thead>
          <tr className="border-b border-e2e-neutral-700 text-left">
            <th className="type-caption w-12 py-e2e-8 pr-e2e-8 font-normal text-e2e-neutral-500">#</th>
            <th className="type-caption py-e2e-8 pr-e2e-20 font-normal text-e2e-neutral-500">model</th>
            {columns.map((col) => {
              const sorted = sort.key === col.key;
              const isChartAxis = col.key === metric;
              return (
                <th
                  key={col.key}
                  aria-sort={
                    sorted ? (sort.best === HIGHER_IS_BETTER.has(col.key) ? "descending" : "ascending") : undefined
                  }
                  className="py-e2e-4 pl-e2e-20 text-right font-normal"
                >
                  <Hint
                    content={col.hint}
                    render={
                      <button
                        type="button"
                        onClick={() => onSort(col.key)}
                        className={`type-caption e2e-press inline-flex cursor-pointer items-center gap-e2e-4 px-e2e-4 py-e2e-4 whitespace-nowrap hover:text-e2e-pass ${
                          sorted ? "text-e2e-blank" : "text-e2e-neutral-500"
                        } ${isChartAxis ? "bg-e2e-neutral-800" : ""}`}
                      />
                    }
                  >
                    {col.label}
                    <span aria-hidden className={sorted ? "" : "invisible"}>
                      {sort.best === HIGHER_IS_BETTER.has(col.key) ? "↓" : "↑"}
                    </span>
                  </Hint>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((model, i) => (
            <tr
              key={model.id}
              id={rowId(model.id)}
              ref={(row) => {
                if (row) rows.current.set(model.id, row);
                else rows.current.delete(model.id);
              }}
              style={{ "--d": `${i * 25}ms` } as React.CSSProperties}
              onPointerEnter={() => onHighlight(model.id)}
              onPointerLeave={() => onHighlight(null)}
              className={`reveal-row relative scroll-mt-40 border-b border-e2e-neutral-800 transition-colors duration-(--duration-e2e-colour) target:bg-e2e-neutral-800 ${
                highlighted === model.id ? "bg-e2e-neutral-800" : ""
              }`}
            >
              <td
                className={`type-caption py-e2e-8 pr-e2e-8 ${rank.get(model.id) === 1 ? "text-e2e-pass" : "text-e2e-neutral-500"}`}
              >
                {String(rank.get(model.id)).padStart(2, "0")}
              </td>
              <td className="py-e2e-8 pr-e2e-20">
                <div className="flex items-center gap-e2e-20">
                  <LabIcon modelId={model.id} className="size-5" style={{ color: colors.get(model.id) }} />
                  <div>
                    <div className="type-body-m whitespace-nowrap">{model.name}</div>
                    <div className="type-caption mt-e2e-4 text-e2e-neutral-500">{model.provider}</div>
                  </div>
                </div>
              </td>
              <td className={CELL}>
                <div className="flex items-center justify-end gap-e2e-20">
                  <div className="relative hidden h-2 w-24 sm:block" aria-hidden>
                    <div className="segments absolute inset-0 bg-e2e-neutral-800" />
                    <div
                      className={`segments reveal-grow absolute inset-y-0 left-0 transition-colors ${
                        highlighted === model.id ? "bg-e2e-blank" : "bg-e2e-blue-400"
                      }`}
                      style={{ width: percent(model.score.value), "--d": `${120 + i * 25}ms` } as React.CSSProperties}
                    />
                  </div>
                  <Hint
                    content={`95% confidence interval: ${percent(model.score.ci95[0])} to ${percent(model.score.ci95[1])}`}
                    render={<span className="w-16 text-e2e-blank" />}
                  >
                    {percent(model.score.value)}
                  </Hint>
                </div>
              </td>
              <td className={`${CELL} text-e2e-neutral-300`}>{percent(model.bugsCaught.value)}</td>
              <td className={`${CELL} text-e2e-neutral-300`}>{percent(model.cleanPassed.value)}</td>
              {columns.some((col) => col.key === "decoysPassed") && (
                <td className={`${CELL} text-e2e-neutral-300`}>{model.decoysPassed ? percent(model.decoysPassed.value) : "–"}</td>
              )}
              {(Object.keys(X_METRICS) as XMetric[]).map((key) => (
                <td key={key} className={`${CELL} text-e2e-neutral-400`}>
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
