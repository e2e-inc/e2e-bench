"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { formatMetric, percent, rowId, X_METRICS, type ModelResult, type XMetric } from "@/lib/leaderboard";
import { Hint } from "./hint";
import { LabIcon } from "./lab-icon";
import { Select } from "./select";
import { hoverOnly, useMedia, WIDE } from "./use-media";

type SortKey = "score" | "bugsCaught" | "cleanPassed" | "decoysPassed" | XMetric;

const COLUMNS: { key: SortKey; label: string; hint: string }[] = [
  {
    key: "score",
    label: "score",
    hint: "Bugs caught, and clean and decoy tests correctly passed, weighted equally. A test counts only when every attempt is right.",
  },
  {
    key: "bugsCaught",
    label: "bugs caught",
    hint: "Buggy tests where the agent completed the steps and caught the bug in every attempt.",
  },
  {
    key: "cleanPassed",
    label: "clean passed",
    hint: "Clean tests where the agent completed the steps and passed in every attempt.",
  },
  {
    key: "decoysPassed",
    label: "decoys passed",
    hint: "Decoy tests, with something on screen that looks wrong but isn't what the test checks, that the agent passed in every attempt.",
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

/** A row's value in a column, as the table shows it. */
function display(model: ModelResult, key: SortKey) {
  if (key === "decoysPassed") return model.decoysPassed ? percent(model.decoysPassed.value) : "–";
  if (key in X_METRICS) return formatMetric(key as XMetric, model.perAttempt[key as XMetric]);
  return percent(value(model, key));
}

type Props = {
  models: ModelResult[];
  metric: XMetric;
  onMetricChange: (metric: XMetric) => void;
  highlighted: string | null;
  onHighlight: (id: string | null) => void;
};

/**
 * Every row, sortable by any column. From the `lg` breakpoint it's a table; below, a list with the
 * score and the sorted column on each row, which opens to show the rest.
 */
export function LeaderboardTable({ models, metric, onMetricChange, highlighted, onHighlight }: Props) {
  const [sort, setSort] = useState<{ key: SortKey; best: boolean }>({ key: "score", best: true });
  const rank = new Map(models.map((m, i) => [m.id, i + 1]));
  const columns = COLUMNS.filter((col) => col.key !== "decoysPassed" || models.some((m) => m.decoysPassed));
  const sorted = [...models].sort((a, b) => {
    const diff = value(a, sort.key) - value(b, sort.key);
    const bestFirst = HIGHER_IS_BETTER.has(sort.key) ? -diff : diff;
    return sort.best ? bestFirst : -bestFirst;
  });
  // Only one layout carries the row IDs that the hero's links go to.
  const wide = useMedia(WIDE);

  // Rows glide from where they were to their new place when the sort changes. The hidden layout's
  // rows measure 0 before and after, so they don't move.
  const rows = useRef(new Map<string, HTMLElement>());
  const before = useRef<Map<string, number> | null>(null);
  useLayoutEffect(() => {
    const previous = before.current;
    before.current = null;
    if (!previous || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    rows.current.forEach((row, key) => {
      const shift = (previous.get(key) ?? 0) - row.getBoundingClientRect().top;
      if (Math.abs(shift) < 1) return;
      row.animate([{ transform: `translateY(${shift}px)` }, { transform: "none" }], {
        duration: 600,
        easing: "cubic-bezier(0.16, 1, 0.3, 1)",
      });
    });
  }, [sort]);
  const track = (key: string) => (row: HTMLElement | null) => {
    if (row) rows.current.set(key, row);
    else rows.current.delete(key);
  };

  const remember = () => {
    before.current = new Map([...rows.current].map(([key, row]) => [key, row.getBoundingClientRect().top]));
  };
  const onSort = (key: SortKey) => {
    remember();
    setSort((s) => ({ key, best: s.key === key ? !s.best : true }));
    if (key in X_METRICS) onMetricChange(key as XMetric);
  };
  const onPick = (key: SortKey) => {
    remember();
    setSort({ key, best: true });
    if (key in X_METRICS) onMetricChange(key as XMetric);
  };
  const onFlip = () => {
    remember();
    setSort((s) => ({ ...s, best: !s.best }));
  };

  return (
    <>
      <div className="lg:hidden">
        <MobileList
          rows={sorted}
          rank={rank}
          columns={columns}
          sort={sort}
          metric={metric}
          ids={!wide}
          track={track}
          onPick={onPick}
          onFlip={onFlip}
        />
      </div>
      <div className="hidden overflow-x-auto [scrollbar-width:thin] lg:block">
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
                id={wide ? rowId(model.id) : undefined}
                ref={track(`table:${model.id}`)}
                style={{ "--d": `${i * 25}ms` } as React.CSSProperties}
                {...hoverOnly(
                  () => onHighlight(model.id),
                  () => onHighlight(null),
                )}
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
                    <LabIcon modelId={model.id} className="size-5 text-e2e-blank" />
                    <div>
                      <div className="type-body-m whitespace-nowrap">{model.name}</div>
                      <div className="type-caption mt-e2e-4 text-e2e-neutral-500">{model.provider}</div>
                    </div>
                  </div>
                </td>
                <td className={CELL}>
                  <div className="flex items-center justify-end gap-e2e-20">
                    <div className="relative h-2 w-24" aria-hidden>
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
                {columns.slice(1).map((col) => (
                  <td
                    key={col.key}
                    className={`${CELL} ${col.key in X_METRICS ? "text-e2e-neutral-400" : "text-e2e-neutral-300"}`}
                  >
                    {display(model, col.key)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** Short labels for the sorted column's value on a phone row, where there's no header above it. */
const SHORT: Record<SortKey, string> = {
  score: "score",
  bugsCaught: "bugs caught",
  cleanPassed: "clean passed",
  decoysPassed: "decoys passed",
  costUsd: "/ attempt",
  timeSec: "/ attempt",
  tokens: "tokens",
  steps: "steps",
};

function MobileList({
  rows,
  rank,
  columns,
  sort,
  metric,
  ids,
  track,
  onPick,
  onFlip,
}: {
  rows: ModelResult[];
  rank: Map<string, number>;
  columns: typeof COLUMNS;
  sort: { key: SortKey; best: boolean };
  metric: XMetric;
  ids: boolean;
  track: (key: string) => (row: HTMLElement | null) => void;
  onPick: (key: SortKey) => void;
  onFlip: () => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  // Next to the score, each row shows the column it's sorted by, or the chart's metric.
  const side: SortKey = sort.key === "score" ? metric : sort.key;
  const descending = sort.best === HIGHER_IS_BETTER.has(sort.key);

  // A hero column links to its row: open it, so the reader lands on the model's numbers.
  useEffect(() => {
    const sync = () => {
      const target = rows.find((m) => `#${rowId(m.id)}` === location.hash);
      if (target) setOpen(target.id);
    };
    sync();
    addEventListener("hashchange", sync);
    return () => removeEventListener("hashchange", sync);
  }, [rows]);

  return (
    <div>
      <div className="mb-e2e-8 flex items-center justify-between gap-e2e-8">
        <Select
          label="sort by"
          value={sort.key}
          onChange={onPick}
          options={columns.map((col) => ({ value: col.key, label: col.label }))}
        />
        <button
          type="button"
          onClick={onFlip}
          aria-label={descending ? "Sorted high to low. Sort low to high." : "Sorted low to high. Sort high to low."}
          className="type-caption e2e-press inline-flex min-h-10 cursor-pointer items-center gap-e2e-8 border border-e2e-neutral-700 px-e2e-8 text-e2e-neutral-400 hover:text-e2e-blank"
        >
          <span aria-hidden className="text-e2e-blank">
            {descending ? "↓" : "↑"}
          </span>
          {sort.best ? "best first" : "worst first"}
        </button>
      </div>
      <ol className="border-t border-e2e-neutral-700">
        {rows.map((model, i) => {
          const expanded = open === model.id;
          const name = model.name.replace(` (${model.reasoningEffort})`, "");
          const place = rank.get(model.id)!;
          return (
            <li
              key={model.id}
              id={ids ? rowId(model.id) : undefined}
              ref={track(`list:${model.id}`)}
              style={{ "--d": `${Math.min(i, 12) * 25}ms` } as React.CSSProperties}
              className="reveal-row scroll-mt-24 border-b border-e2e-neutral-800 transition-colors target:bg-e2e-neutral-800/60"
            >
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setOpen(expanded ? null : model.id)}
                className="grid w-full cursor-pointer grid-cols-[1.75rem_1fr_auto] items-center gap-x-e2e-8 py-e2e-20 text-left transition-colors active:bg-e2e-neutral-800/50"
              >
                <span className={`type-caption ${place === 1 ? "text-e2e-pass" : "text-e2e-neutral-500"}`}>
                  {String(place).padStart(2, "0")}
                </span>
                <span className="flex min-w-0 items-center gap-e2e-8">
                  <LabIcon modelId={model.id} className="size-4 shrink-0 text-e2e-blank" />
                  <span className="type-body-m min-w-0 truncate">{name}</span>
                </span>
                <span className="flex items-center gap-e2e-8">
                  <span className="type-body-m text-e2e-blank">{percent(model.score.value)}</span>
                  <svg
                    width="10"
                    height="6"
                    viewBox="0 0 10 6"
                    aria-hidden
                    className={`shrink-0 text-e2e-neutral-500 transition-transform duration-(--duration-e2e-hover) ${expanded ? "rotate-180" : ""}`}
                  >
                    <path d="M0 0h10L5 6z" fill="currentColor" />
                  </svg>
                </span>
                <span className="type-caption col-start-2 col-end-4 mt-e2e-4 flex justify-between gap-e2e-8 pr-[18px] text-e2e-neutral-500">
                  <span>{model.reasoningEffort === "default" ? "default effort" : `${model.reasoningEffort} effort`}</span>
                  <span className="whitespace-nowrap text-e2e-neutral-400">
                    {display(model, side)} <span className="text-e2e-neutral-500">{SHORT[side]}</span>
                  </span>
                </span>
                <span aria-hidden className="relative col-start-2 col-end-4 mt-e2e-8 h-1">
                  <span className="absolute inset-0 bg-e2e-neutral-800" />
                  <span
                    className="reveal-grow absolute inset-y-0 left-0 bg-e2e-blue-400"
                    style={{ width: percent(model.score.value), "--d": `${120 + Math.min(i, 12) * 25}ms` } as React.CSSProperties}
                  />
                </span>
              </button>
              {expanded && <Details model={model} columns={columns} />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Every column for one row, under its name on a phone. */
function Details({ model, columns }: { model: ModelResult; columns: typeof COLUMNS }) {
  return (
    <dl className="reveal-row ml-[calc(1.75rem+var(--spacing-e2e-8))] grid grid-cols-2 gap-x-e2e-20 gap-y-e2e-8 pb-e2e-20 sm:grid-cols-4">
      {columns.map((col) => (
        <div key={col.key} className="border-t border-e2e-neutral-800 pt-e2e-8">
          <dt className="type-caption text-e2e-neutral-500">{col.label}</dt>
          <dd className="type-body-m mt-e2e-4">{display(model, col.key)}</dd>
          {col.key === "score" && (
            <dd className="type-caption mt-e2e-4 text-e2e-neutral-500">
              95%: {percent(model.score.ci95[0], 0)}–{percent(model.score.ci95[1], 0)}
            </dd>
          )}
        </div>
      ))}
      <p className="type-caption col-span-full text-e2e-neutral-500">
        {model.provider} · {model.attempts.total} attempts
      </p>
    </dl>
  );
}
