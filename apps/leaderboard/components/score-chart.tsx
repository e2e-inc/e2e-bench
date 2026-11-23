"use client";

import { useLayoutEffect, useRef, useState } from "react";
import {
  formatMetric,
  formatTick,
  percent,
  providerColor,
  X_METRICS,
  type ModelResult,
  type XMetric,
} from "@/lib/leaderboard";

const MARGIN = { top: 40, right: 28, bottom: 64, left: 52 };
const LABEL_HEIGHT = 16;
const CHAR_WIDTH = 7;
const TOOLTIP_WIDTH = 256;
const EASE = "600ms cubic-bezier(0.4, 0, 0.2, 1)";

type Props = {
  models: ModelResult[];
  metric: XMetric;
  highlighted: string | null;
  onHighlight: (id: string | null) => void;
};

/** Score against cost, time, tokens or steps. The x axis runs from high to low, so the best models sit top right. */
export function ScoreChart({ models, metric, highlighted, onHighlight }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const width = useWidth(ref);
  const height = Math.round(Math.min(560, Math.max(340, width * 0.56)));
  const plot = { w: width - MARGIN.left - MARGIN.right, h: height - MARGIN.top - MARGIN.bottom };

  const xValues = models.map((m) => m.perAttempt[metric]);
  const xTicks = niceTicks(Math.max(...xValues, 0) * 1.08, metric);
  const xMax = xTicks.at(-1) ?? 1;
  const x = (value: number) => MARGIN.left + plot.w * (1 - value / xMax);

  const [yMin, yMax, yStep] = scoreDomain(models);
  const y = (value: number) => MARGIN.top + plot.h * (1 - (value - yMin) / (yMax - yMin));
  const yTicks = range(yMin, yMax, yStep);

  const points = models.map((m) => ({ model: m, px: x(m.perAttempt[metric]), py: y(m.score.value) }));
  const labels = placeLabels(points, width);
  const frontier = paretoFrontier(models, metric).map((m) => `${x(m.perAttempt[metric])},${y(m.score.value)}`);
  const active = points.find((p) => p.model.id === highlighted);

  return (
    <div ref={ref} className="relative w-full select-none">
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`Score by ${X_METRICS[metric].axis.toLowerCase()}`}
          className="block overflow-visible font-sans"
          onPointerLeave={() => onHighlight(null)}
        >
          <text x={MARGIN.left} y={18} className="fill-zinc-500 text-[13px] dark:fill-zinc-400">
            Score (balanced accuracy)
          </text>
          <text
            x={width - MARGIN.right}
            y={18}
            textAnchor="end"
            className="fill-zinc-400 text-[13px] dark:fill-zinc-500"
          >
            Better ↗
          </text>

          {yTicks.map((tick) => (
            <g key={`y${tick}`} transform={`translate(0 ${y(tick)})`}>
              <line x1={MARGIN.left} x2={width - MARGIN.right} className="stroke-zinc-200 dark:stroke-zinc-800" />
              <text
                x={MARGIN.left - 10}
                dy="0.32em"
                textAnchor="end"
                className="fill-zinc-500 text-[12px] tabular-nums"
              >
                {percent(tick, 0)}
              </text>
            </g>
          ))}
          {xTicks.map((tick) => (
            <g key={`x${metric}${tick}`} style={{ transform: `translateX(${x(tick)}px)` }}>
              <line y1={MARGIN.top} y2={height - MARGIN.bottom} className="stroke-zinc-100 dark:stroke-zinc-900" />
              <text
                y={height - MARGIN.bottom + 22}
                textAnchor="middle"
                className="fill-zinc-500 text-[12px] tabular-nums"
              >
                {formatTick(metric, tick)}
              </text>
            </g>
          ))}
          <text x={MARGIN.left + plot.w / 2} y={height - 14} textAnchor="middle" className="fill-zinc-500 text-[13px]">
            {X_METRICS[metric].axis}
          </text>

          {yMin <= 0.5 && (
            <g transform={`translate(0 ${y(0.5)})`}>
              <line
                x1={MARGIN.left}
                x2={width - MARGIN.right}
                strokeDasharray="4 4"
                className="stroke-zinc-400 dark:stroke-zinc-600"
              />
              <text x={MARGIN.left + 8} y={-7} className="fill-zinc-400 text-[12px] dark:fill-zinc-500">
                {width < 640 ? "50%: chance" : "50%: same as always answering pass, or always fail"}
              </text>
            </g>
          )}

          {frontier.length > 1 && (
            <polyline
              points={frontier.join(" ")}
              fill="none"
              strokeWidth={2}
              strokeDasharray="1 5"
              strokeLinecap="round"
              className="stroke-zinc-400 dark:stroke-zinc-500"
              style={{ transition: `all ${EASE}` }}
            />
          )}

          {points.map(({ model, px, py }) => {
            const color = providerColor(model.provider);
            const dimmed = highlighted !== null && highlighted !== model.id;
            const label =
              labels.get(model.id) ?? (highlighted === model.id ? fallbackLabel(px, model.name, width) : null);
            return (
              <g
                key={model.id}
                role="button"
                tabIndex={0}
                aria-label={`${model.name}: score ${percent(model.score.value)}, ${formatMetric(metric, model.perAttempt[metric])} ${X_METRICS[metric].label.toLowerCase()} per attempt`}
                className="cursor-pointer outline-none"
                style={{
                  transform: `translate(${px}px, ${py}px)`,
                  transition: `transform ${EASE}, opacity 150ms`,
                  opacity: dimmed ? 0.25 : 1,
                }}
                onPointerEnter={() => onHighlight(model.id)}
                onFocus={() => onHighlight(model.id)}
                onBlur={() => onHighlight(null)}
              >
                <line
                  y1={y(model.score.ci95[0]) - py}
                  y2={y(model.score.ci95[1]) - py}
                  stroke={color}
                  strokeOpacity={0.35}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
                <circle r={18} fill="transparent" />
                <circle
                  r={highlighted === model.id ? 8 : 6.5}
                  fill={color}
                  strokeWidth={2.5}
                  className="stroke-white dark:stroke-zinc-950"
                />
                {label && (
                  <text
                    x={label.dx}
                    y={label.dy}
                    dy="0.32em"
                    textAnchor={label.anchor}
                    paintOrder="stroke"
                    strokeWidth={4}
                    strokeLinejoin="round"
                    className="fill-zinc-700 stroke-white text-[12.5px] font-medium dark:fill-zinc-200 dark:stroke-zinc-950"
                  >
                    {model.name}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
      {active && <Tooltip point={active} metric={metric} width={width} />}
    </div>
  );
}

function Tooltip({
  point,
  metric,
  width,
}: {
  point: { model: ModelResult; px: number; py: number };
  metric: XMetric;
  width: number;
}) {
  const { model, px, py } = point;
  const side = px > width / 2 ? px - 20 - TOOLTIP_WIDTH : px + 20;
  const left = Math.max(0, Math.min(width - TOOLTIP_WIDTH, side));
  const rows: [string, string, boolean][] = [
    [
      "Score",
      `${percent(model.score.value)} (${percent(model.score.ci95[0], 0)}–${percent(model.score.ci95[1], 0)})`,
      false,
    ],
    ["Bugs caught", percent(model.bugsCaught.value), false],
    ["Clean passed", percent(model.cleanPassed.value), false],
    ...(Object.keys(X_METRICS) as XMetric[]).map(
      (key) =>
        [`${X_METRICS[key].label} / attempt`, formatMetric(key, model.perAttempt[key]), key === metric] as [
          string,
          string,
          boolean,
        ],
    ),
  ];
  return (
    <div
      className="pointer-events-none absolute z-10 rounded-lg border border-zinc-200 bg-white/95 p-3 text-[13px] shadow-lg backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95"
      style={{ top: py, left, width: TOOLTIP_WIDTH, transform: "translateY(-50%)" }}
    >
      <div className="flex items-center gap-2 font-semibold">
        <span className="size-2.5 rounded-full" style={{ background: providerColor(model.provider) }} />
        {model.name}
      </div>
      <div className="mb-2 font-mono text-[11px] text-zinc-500">{model.id}</div>
      <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1">
        {rows.map(([label, value, current]) => (
          <div key={label} className="contents">
            <dt
              className={`whitespace-nowrap ${current ? "font-medium text-zinc-900 dark:text-zinc-100" : "text-zinc-500"}`}
            >
              {label}
            </dt>
            <dd className="text-right whitespace-nowrap tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function useWidth(ref: React.RefObject<HTMLElement | null>) {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

/** Tick values from 0 up to a round number at or above max. */
function niceTicks(max: number, metric: XMetric) {
  const steps =
    metric === "timeSec"
      ? [15, 30, 60, 120, 300, 600, 900, 1800, 3600]
      : [1, 2, 2.5, 5].flatMap((m) => [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map((e) => m * 10 ** e)).sort((a, b) => a - b);
  const step = steps.find((s) => max / s <= 6) ?? steps.at(-1)!;
  return range(0, Math.max(step, Math.ceil(max / step) * step), step);
}

function scoreDomain(models: ModelResult[]): [number, number, number] {
  const lows = models.map((m) => m.score.ci95[0]);
  const highs = models.map((m) => m.score.ci95[1]);
  const span = Math.max(...highs, 0.55) - Math.min(...lows, 0.5);
  const step = span > 0.35 ? 0.1 : 0.05;
  const min = Math.max(0, Math.floor(round(Math.min(...lows, 0.5) / step)) * step);
  const max = Math.min(1, Math.ceil((Math.max(...highs, 0.55) + 0.01) / step) * step);
  return [round(min), round(max), step];
}

/** Models no other model beats on both score and the x metric, ordered from expensive to cheap. */
function paretoFrontier(models: ModelResult[], metric: XMetric) {
  const byCost = [...models].sort(
    (a, b) => a.perAttempt[metric] - b.perAttempt[metric] || b.score.value - a.score.value,
  );
  const frontier: ModelResult[] = [];
  for (const model of byCost) {
    if (!frontier.length || model.score.value > frontier.at(-1)!.score.value) frontier.push(model);
  }
  return frontier.reverse();
}

type Label = { dx: number; dy: number; anchor: "start" | "end" | "middle" };

/** Puts each name next to its point where it overlaps neither other names nor points. */
function placeLabels(points: { model: ModelResult; px: number; py: number }[], width: number) {
  const placed: { x1: number; x2: number; y1: number; y2: number }[] = [];
  const result = new Map<string, Label>();
  const hitsPoint = (box: (typeof placed)[number], self: string) =>
    points.some(
      (p) => p.model.id !== self && p.px > box.x1 - 8 && p.px < box.x2 + 8 && p.py > box.y1 - 8 && p.py < box.y2 + 8,
    );

  for (const { model, px, py } of [...points].sort((a, b) => a.py - b.py)) {
    const w = model.name.length * CHAR_WIDTH;
    const candidates: Label[] = [
      { dx: 12, dy: 0, anchor: "start" },
      { dx: -12, dy: 0, anchor: "end" },
      { dx: 0, dy: -18, anchor: "middle" },
      { dx: 0, dy: 20, anchor: "middle" },
      { dx: 10, dy: -14, anchor: "start" },
      { dx: -10, dy: 14, anchor: "end" },
    ];
    const boxOf = (c: Label) => {
      const x1 = px + c.dx - (c.anchor === "end" ? w : c.anchor === "middle" ? w / 2 : 0);
      return { x1, x2: x1 + w, y1: py + c.dy - LABEL_HEIGHT / 2, y2: py + c.dy + LABEL_HEIGHT / 2 };
    };
    const fits = (c: Label) => {
      const box = boxOf(c);
      if (box.x1 < MARGIN.left - 4 || box.x2 > width - 4) return false;
      if (hitsPoint(box, model.id)) return false;
      return !placed.some((b) => box.x1 < b.x2 && box.x2 > b.x1 && box.y1 < b.y2 && box.y2 > b.y1);
    };
    // Leave the name off rather than overlap; hovering or tapping the point still shows it.
    const choice = width >= 560 ? candidates.find(fits) : undefined;
    if (!choice) continue;
    placed.push(boxOf(choice));
    result.set(model.id, choice);
  }
  return result;
}

function fallbackLabel(px: number, name: string, width: number): Label {
  return px + 12 + name.length * CHAR_WIDTH > width
    ? { dx: -12, dy: 0, anchor: "end" }
    : { dx: 12, dy: 0, anchor: "start" };
}

function range(start: number, end: number, step: number) {
  const out: number[] = [];
  for (let v = start; v <= end + step / 1000; v += step) out.push(round(v));
  return out;
}

function round(value: number) {
  return Math.round(value * 1e6) / 1e6;
}
