"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { caseRates } from "@/scripts/stats.ts";
import {
  formatMetric,
  percent,
  rowId,
  trackOf,
  tracksOf,
  TRACKS,
  X_METRICS,
  type BenchCase,
  type ModelResult,
  type Track,
  type XMetric,
} from "@/lib/leaderboard";
import { Hint } from "./hint";
import { LabIcon } from "./lab-icon";
import { ModelName, shortName } from "./model-name";
import { StickyHead } from "./sticky-head";
import { TABLE_PINNED, TABLE_SCROLL } from "./ui";
import { hoverOnly } from "./use-media";

type SortKey = "score" | Track | "bugsCaught" | "cleanPassed" | "decoysPassed" | XMetric;

/** A row's score on each track, computed like the overall score but over that track's cases only. */
type TrackScores = Map<string, Partial<Record<Track, number>>>;

const COLUMNS: { key: SortKey; label: string; hint: string }[] = [
  {
    key: "score",
    label: "score",
    hint: "bugs caught, and clean and decoy tests correctly passed, weighted equally. a test counts only when every attempt is right.",
  },
  ...(Object.keys(TRACKS) as Track[]).map((track) => ({ key: track, label: TRACKS[track].label, hint: TRACKS[track].hint })),
  {
    key: "bugsCaught",
    label: "bugs caught",
    hint: "buggy tests where the agent completed the steps and caught the bug in every attempt.",
  },
  {
    key: "cleanPassed",
    label: "clean passed",
    hint: "clean tests where the agent completed the steps and passed in every attempt.",
  },
  {
    key: "decoysPassed",
    label: "decoys passed",
    hint: "decoy tests, with something on screen that looks wrong but isn't what the test checks, that the agent passed in every attempt.",
  },
  { key: "costUsd", label: "cost", hint: "average cost per attempt" },
  { key: "timeSec", label: "time", hint: "average time per attempt" },
  { key: "tokens", label: "tokens", hint: "average tokens per attempt" },
  { key: "steps", label: "steps", hint: "average agent steps per attempt" },
];

const HIGHER_IS_BETTER = new Set<SortKey>(["score", "dashboard", "real-world", "bugsCaught", "cleanPassed", "decoysPassed"]);

// Rows carry no rules: the space between them separates them, as on a leaderboard meant to be scanned.
// From lg a row is as wide as the page's content, and its first and last cells are inset by 20px (INSET_START
// and the `last:` padding here), so a row's highlight ends on the content's edges with the text clear of them.
// Below lg the table starts and ends on the page's frame instead.
const CELL = "type-body-m py-e2e-8 pl-e2e-20 text-right whitespace-nowrap lg:last:pr-e2e-20";
const INSET_START = "pl-e2e-20";

const isTrack = (key: SortKey): key is Track => key in TRACKS;

function value(model: ModelResult, key: SortKey, tracks: TrackScores) {
  if (key === "score") return model.score.value;
  if (isTrack(key)) return tracks.get(model.id)?.[key] ?? -1;
  if (key === "bugsCaught") return model.bugsCaught.value;
  if (key === "cleanPassed") return model.cleanPassed.value;
  // Rows from before decoys sort below every measured one.
  if (key === "decoysPassed") return model.decoysPassed?.value ?? -1;
  return model.perAttempt[key];
}

/** A row's value in a column, as the table shows it. */
function display(model: ModelResult, key: SortKey, tracks: TrackScores) {
  if (key === "decoysPassed") return model.decoysPassed ? percent(model.decoysPassed.value) : "–";
  if (key in X_METRICS) return formatMetric(key as XMetric, model.perAttempt[key as XMetric]);
  if (isTrack(key) && tracks.get(model.id)?.[key] === undefined) return "–";
  return percent(value(model, key, tracks));
}

/** Each row's score per track, when the cases cover more than one. */
function trackScores(models: ModelResult[], cases: BenchCase[], attemptsPerVariant: number): TrackScores {
  const tracks = tracksOf(cases);
  if (tracks.length < 2) return new Map();
  return new Map(
    models.map((model) => [
      model.id,
      Object.fromEntries(
        tracks.map((track) => {
          const ids = new Set(cases.filter((c) => trackOf(c) === track).map((c) => c.id));
          const own = Object.fromEntries(Object.entries(model.cases).filter(([id]) => ids.has(id)));
          return [track, caseRates(own, attemptsPerVariant).score.value];
        }),
      ),
    ]),
  );
}

type Props = {
  models: ModelResult[];
  cases: BenchCase[];
  attemptsPerVariant: number;
  onMetricChange: (metric: XMetric) => void;
  highlighted: string | null;
  onHighlight: (id: string | null) => void;
};

/**
 * Every row, sortable by any column. Below the `lg` breakpoint the model column stays pinned on the
 * left while the other columns scroll sideways under a finger, and the rank moves into it.
 */
export function LeaderboardTable({ models, cases, attemptsPerVariant, onMetricChange, highlighted, onHighlight }: Props) {
  const [sort, setSort] = useState<{ key: SortKey; best: boolean }>({ key: "score", best: true });
  const rank = new Map(models.map((m, i) => [m.id, i + 1]));
  const tracks = trackScores(models, cases, attemptsPerVariant);
  // Track columns show only when the cases cover more than one track.
  const columns = COLUMNS.filter(
    (col) => (col.key !== "decoysPassed" || models.some((m) => m.decoysPassed)) && (!isTrack(col.key) || tracks.size > 0),
  );
  const sorted = [...models].sort((a, b) => {
    const diff = value(a, sort.key, tracks) - value(b, sort.key, tracks);
    const bestFirst = HIGHER_IS_BETTER.has(sort.key) ? -diff : diff;
    return sort.best ? bestFirst : -bestFirst;
  });
  // Rows glide from where they were to their new place when the sort changes.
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
  return (
    <StickyHead>
      <div className={TABLE_SCROLL}>
        {/* Below lg the table is as wide as its columns need, so they keep their rhythm as they scroll. */}
        <table className="w-full min-w-[820px] border-collapse max-lg:w-max max-lg:min-w-full">
          <thead>
            <tr className="text-left">
              <th
                className={`type-caption w-12 py-e2e-8 pr-e2e-8 font-normal text-e2e-neutral-500 max-lg:hidden ${INSET_START}`}
              >
                #
              </th>
              {/* `w-0` keeps the column as wide as its longest name, so the spare width goes to the numbers. */}
              <th className={`type-caption w-0 py-e2e-8 font-normal text-e2e-neutral-500 ${TABLE_PINNED}`}>model</th>
              {columns.map((col) => {
                const sorted = sort.key === col.key;
                return (
                  <th
                    key={col.key}
                    aria-sort={
                      sorted ? (sort.best === HIGHER_IS_BETTER.has(col.key) ? "descending" : "ascending") : undefined
                    }
                    className="py-e2e-4 pl-e2e-20 text-right font-normal lg:last:pr-e2e-20"
                  >
                    {/* The arrow sits before the label, so the label ends on the same edge as the numbers under it. */}
                    <Hint
                      content={col.hint}
                      render={
                        <button
                          type="button"
                          data-sticky-action
                          onClick={() => onSort(col.key)}
                          className={`type-caption e2e-press inline-flex cursor-pointer items-center gap-e2e-4 py-e2e-4 whitespace-nowrap hover:text-e2e-pass ${
                            sorted ? "text-e2e-blank" : "text-e2e-neutral-500"
                          }`}
                        />
                      }
                    >
                      <span aria-hidden className={sorted ? "" : "invisible"}>
                        {sort.best === HIGHER_IS_BETTER.has(col.key) ? "↓" : "↑"}
                      </span>
                      {col.label}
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
                data-lit={highlighted === model.id ? "" : undefined}
                ref={track(`table:${model.id}`)}
                style={{ "--d": `${i * 25}ms` } as React.CSSProperties}
                {...hoverOnly(
                  () => onHighlight(model.id),
                  () => onHighlight(null),
                )}
                className={`group reveal-row relative scroll-mt-40 transition-colors duration-(--duration-e2e-colour) target:bg-e2e-neutral-800 ${
                  highlighted === model.id ? "bg-e2e-neutral-800" : ""
                }`}
              >
                <td
                  className={`type-caption py-e2e-8 pr-e2e-8 max-lg:hidden ${INSET_START} ${rank.get(model.id) === 1 ? "text-e2e-pass" : "text-e2e-neutral-500"}`}
                >
                  {String(rank.get(model.id)).padStart(2, "0")}
                </td>
                {/* No padding after the name, only the next column's 20px: that room went to the row's insets, so the table still fits a 1280px screen. */}
                <td className={`py-e2e-8 max-lg:pr-e2e-8 ${TABLE_PINNED}`}>
                  {/* Below lg the pinned cell is the row's title: its rank, the model, and under it the effort
                      and the lab, so every row is two lines tall and the column is as narrow as the names allow. */}
                  <div className="flex items-center gap-e2e-8 lg:gap-e2e-20">
                    <span
                      className={`type-caption w-4 shrink-0 lg:hidden ${rank.get(model.id) === 1 ? "text-e2e-pass" : "text-e2e-neutral-500"}`}
                    >
                      {String(rank.get(model.id)).padStart(2, "0")}
                    </span>
                    <LabIcon modelId={model.id} className="size-4 text-e2e-blank lg:size-5" />
                    <div>
                      <div className="type-body-s whitespace-nowrap lg:type-body-m">
                        <span className="lg:hidden">{shortName(model)}</span>
                        <span className="max-lg:hidden">
                          <ModelName model={model} />
                        </span>
                      </div>
                      <div className="type-caption mt-e2e-4 whitespace-nowrap text-e2e-neutral-500">
                        {/* The default effort goes unnamed; a chosen one comes before the lab. */}
                        {model.reasoningEffort !== "default" && (
                          <span className="lg:hidden">{model.reasoningEffort} · </span>
                        )}
                        {model.provider}
                      </div>
                    </div>
                  </div>
                </td>
                <td className={CELL}>
                  <div className="flex items-center justify-end gap-e2e-8 lg:gap-e2e-20">
                    <div className="relative h-2 w-16 lg:w-24" aria-hidden>
                      <div className="segments absolute inset-0 bg-e2e-neutral-800" />
                      <div
                        className={`segments reveal-grow absolute inset-y-0 left-0 transition-colors ${
                          highlighted === model.id ? "bg-e2e-blank" : "bg-e2e-blue-400"
                        }`}
                        style={
                          {
                            width: percent(model.score.value),
                            "--d": `${120 + i * 25}ms`,
                          } as React.CSSProperties
                        }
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
                    {display(model, col.key, tracks)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </StickyHead>
  );
}
