"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  families as groupFamilies,
  formatMetric,
  formatTick,
  percent,
  seriesStyle,
  X_METRICS,
  type Family,
  type ModelResult,
  type XMetric,
} from "@/lib/leaderboard";
import { LabIcon } from "./lab-icon";

const MARGIN = { top: 40, right: 28, bottom: 64, left: 52 };
const LABEL_HEIGHT = 16;
const CHAR_WIDTH = 7;
/** The swatch and its gap before a model's name. */
const SWATCH = 14;
const TOOLTIP_WIDTH = 240;
const EASE = "600ms var(--ease-e2e-expo-out)";
/** How close, in px, the pointer must come to a point to pick it. */
const SNAP = 64;
/** Models other than the highlighted one fade to these greys, as in the table's dimmed rows. */
const DIM_LINE = "var(--color-e2e-neutral-700)";
const DIM_POINT = "var(--color-e2e-neutral-600)";

type Props = {
  models: ModelResult[];
  metric: XMetric;
  highlighted: string | null;
  onHighlight: (id: string | null) => void;
};

type Point = { model: ModelResult; family: Family; px: number; py: number };

/**
 * Score against cost, time, tokens or steps. The x axis runs from high to low, so the best models
 * sit top right. Each model has a colour, and a line joins its reasoning efforts from least to most.
 */
export function ScoreChart({ models, metric, highlighted, onHighlight }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const width = useWidth(ref);
  const entered = useEntered(ref);
  // Points rise in one after another; once they're in, metric switches move them together.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!entered) return;
    const timer = setTimeout(() => setSettled(true), 1000 + models.length * 90);
    return () => clearTimeout(timer);
  }, [entered, models.length]);
  const height = Math.round(Math.min(560, Math.max(340, width * 0.56)));
  const plot = { w: width - MARGIN.left - MARGIN.right, h: height - MARGIN.top - MARGIN.bottom };

  const xValues = models.map((m) => m.perAttempt[metric]);
  const xTicks = niceTicks(Math.max(...xValues, 0) * 1.08, metric);
  const xMax = xTicks.at(-1) ?? 1;
  const x = (value: number) => MARGIN.left + plot.w * (1 - value / xMax);

  const [yMin, yMax, yStep] = scoreDomain(models);
  const y = (value: number) => MARGIN.top + plot.h * (1 - (value - yMin) / (yMax - yMin));
  const yTicks = range(yMin, yMax, yStep);

  const families = groupFamilies(models);
  const points: Point[] = families.flatMap((family) =>
    family.models.map((m) => ({ model: m, family, px: x(m.perAttempt[metric]), py: y(m.score.value) })),
  );
  const labels = placeLabels(families, points, width);
  const frontier = paretoFrontier(models, metric).map((m) => `${x(m.perAttempt[metric])},${y(m.score.value)}`);
  const active = points.find((p) => p.model.id === highlighted);
  const activeFamily = active?.family.key ?? null;
  const bottom = height - MARGIN.bottom;
  const order = new Map(models.map((m, i) => [m.id, i]));

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - box.left,
      py = event.clientY - box.top;
    let nearest: string | null = null,
      distance = SNAP;
    for (const point of points) {
      const d = Math.hypot(point.px - px, point.py - py);
      if (d < distance) [nearest, distance] = [point.model.id, d];
    }
    if (nearest !== highlighted) onHighlight(nearest);
  };

  // The highlighted model draws last, so its line and points sit above the greyed-out ones.
  const drawOrder = [...families].sort((a, b) => Number(a.key === activeFamily) - Number(b.key === activeFamily));

  return (
    <div ref={ref} className="relative w-full select-none">
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`Score by ${X_METRICS[metric].axis.toLowerCase()}`}
          className="block overflow-visible font-cassette-mono"
          onPointerMove={onPointerMove}
          onPointerLeave={() => onHighlight(null)}
        >
          <text x={MARGIN.left} y={18} className="fill-e2e-neutral-400 text-[12px] tracking-[0.04em]">
            {width < 520 ? "score" : "score (balanced accuracy)"}
          </text>
          <text
            x={width - MARGIN.right}
            y={18}
            textAnchor="end"
            className="fill-e2e-pass text-[12px] tracking-[0.04em]"
          >
            [ better ↗ ]
          </text>

          {yTicks.map((tick) => (
            <g key={`y${tick}`} transform={`translate(0 ${y(tick)})`}>
              <line x1={MARGIN.left} x2={width - MARGIN.right} className="stroke-e2e-neutral-800" />
              <text
                x={MARGIN.left - 10}
                dy="0.32em"
                textAnchor="end"
                className="fill-e2e-neutral-500 text-[12px] tabular-nums"
              >
                {percent(tick, 0)}
              </text>
            </g>
          ))}
          {xTicks.map((tick) => (
            <g key={`x${metric}${tick}`} style={{ transform: `translateX(${x(tick)}px)` }}>
              <line y1={MARGIN.top} y2={bottom} className="stroke-e2e-neutral-800" strokeDasharray="1 3" />
              <text y={bottom + 22} textAnchor="middle" className="fill-e2e-neutral-500 text-[12px] tabular-nums">
                {formatTick(metric, tick)}
              </text>
            </g>
          ))}
          <text
            x={MARGIN.left + plot.w / 2}
            y={height - 14}
            textAnchor="middle"
            className="fill-e2e-neutral-400 text-[12px] tracking-[0.04em]"
          >
            {X_METRICS[metric].axis.toLowerCase()}
          </text>

          {yMin <= 0.5 && (
            <g transform={`translate(0 ${y(0.5)})`}>
              <line
                x1={MARGIN.left}
                x2={width - MARGIN.right}
                strokeDasharray="4 4"
                className="stroke-e2e-neutral-600"
              />
              <text x={MARGIN.left + 8} y={-7} className="fill-e2e-neutral-500 text-[12px] tracking-[0.04em]">
                {width < 640 ? "50%: chance" : "50%: same as always answering pass, or always fail"}
              </text>
            </g>
          )}

          {frontier.length > 1 && (
            <polyline
              points={frontier.join(" ")}
              fill="none"
              strokeWidth={2}
              strokeDasharray="2 4"
              className="stroke-e2e-neutral-500"
              style={{
                clipPath: entered ? "inset(-8px)" : "inset(-8px 100% -8px -8px)",
                opacity: activeFamily ? 0 : 1,
                transition: `clip-path 1400ms var(--ease-e2e-reveal) 400ms, opacity 200ms`,
              }}
            />
          )}

          {drawOrder.map((family) => {
            const style = seriesStyle(family.series);
            const dimmed = activeFamily !== null && activeFamily !== family.key;
            const line = family.models.map((m) => `${x(m.perAttempt[metric])},${y(m.score.value)}`).join(" ");
            return (
              <polyline
                key={family.key}
                points={line}
                fill="none"
                strokeWidth={activeFamily === family.key ? 2 : 1.5}
                strokeDasharray={style.dash}
                aria-hidden
                style={{
                  stroke: dimmed ? DIM_LINE : style.color,
                  clipPath: entered ? "inset(-8px)" : "inset(-8px 100% -8px -8px)",
                  transition: `clip-path 1400ms var(--ease-e2e-reveal) ${300 + family.series * 120}ms, stroke 200ms`,
                }}
              />
            );
          })}

          {active && (
            <g aria-hidden className="pointer-events-none">
              <line
                x1={active.px}
                x2={active.px}
                y1={y(active.model.score.ci95[0])}
                y2={y(active.model.score.ci95[1])}
                strokeWidth={6}
                style={{ stroke: seriesStyle(active.family.series).color, opacity: 0.25 }}
              />
              <line
                x1={MARGIN.left}
                x2={active.px}
                y1={active.py}
                y2={active.py}
                strokeDasharray="2 3"
                style={{ stroke: seriesStyle(active.family.series).color }}
              />
              <line
                x1={active.px}
                x2={active.px}
                y1={active.py}
                y2={bottom}
                strokeDasharray="2 3"
                style={{ stroke: seriesStyle(active.family.series).color }}
              />
              <AxisChip x={MARGIN.left - 4} y={active.py} anchor="end">
                {percent(active.model.score.value)}
              </AxisChip>
              <AxisChip x={active.px} y={bottom + 18} anchor="middle">
                {formatMetric(metric, active.model.perAttempt[metric])}
              </AxisChip>
            </g>
          )}

          {drawOrder.flatMap((family) =>
            points
              .filter((p) => p.family === family)
              .map(({ model, px, py }) => {
                const style = seriesStyle(family.series);
                const dimmed = activeFamily !== null && activeFamily !== family.key;
                const isActive = highlighted === model.id;
                const size = isActive ? 14 : 10;
                const index = order.get(model.id) ?? 0;
                return (
                  <g
                    key={model.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${family.name}, ${model.reasoningEffort} reasoning effort: score ${percent(model.score.value)}, ${formatMetric(metric, model.perAttempt[metric])} ${X_METRICS[metric].label.toLowerCase()} per attempt`}
                    className="cursor-pointer outline-none"
                    style={{
                      transform: `translate(${px}px, ${entered ? py : bottom}px)`,
                      transition: settled
                        ? `transform ${EASE}, opacity 150ms`
                        : `transform 1100ms var(--ease-e2e-expo-out) ${index * 60}ms, opacity 400ms ease ${index * 60}ms`,
                      opacity: entered ? 1 : 0,
                    }}
                    onFocus={() => onHighlight(model.id)}
                    onBlur={() => onHighlight(null)}
                  >
                    <rect x={-18} y={-18} width={36} height={36} fill="transparent" />
                    <rect
                      x={-size / 2}
                      y={-size / 2}
                      width={size}
                      height={size}
                      strokeWidth={3}
                      className="stroke-e2e-terminal"
                      style={{ fill: dimmed ? DIM_POINT : style.color, transition: "fill 200ms" }}
                    />
                  </g>
                );
              }),
          )}

          {families.map((family) => {
            const label = labels.get(family.key);
            if (!label) return null;
            const dimmed = activeFamily !== null && activeFamily !== family.key;
            const left = label.anchor === "end" ? label.x - label.w : label.anchor === "middle" ? label.x - label.w / 2 : label.x;
            return (
              <g
                key={family.key}
                aria-hidden
                className="pointer-events-none"
                style={{ opacity: entered ? (dimmed ? 0.35 : 1) : 0, transition: "opacity 400ms ease" }}
              >
                <rect
                  x={left}
                  y={label.y - 4}
                  width={8}
                  height={8}
                  style={{ fill: dimmed ? DIM_POINT : seriesStyle(family.series).color }}
                />
                <text
                  x={left + SWATCH}
                  y={label.y}
                  dy="0.32em"
                  paintOrder="stroke"
                  strokeWidth={4}
                  strokeLinejoin="round"
                  className="fill-e2e-neutral-200 stroke-e2e-terminal font-cassette text-[13px]"
                >
                  {family.name}
                </text>
              </g>
            );
          })}
        </svg>
      )}
      {active && <Tooltip point={active} metric={metric} width={width} />}
    </div>
  );
}

/** The highlighted point: its model, its reasoning effort, and its score and x value. */
function Tooltip({ point, metric, width }: { point: Point; metric: XMetric; width: number }) {
  const { model, family, px, py } = point;
  const side = px > width / 2 ? px - 24 - TOOLTIP_WIDTH : px + 24;
  const left = Math.max(0, Math.min(width - TOOLTIP_WIDTH, side));
  const rows: [string, string][] = [
    ["score", `${percent(model.score.value)} (${percent(model.score.ci95[0], 0)}–${percent(model.score.ci95[1], 0)})`],
    [`${X_METRICS[metric].label.toLowerCase()} / attempt`, formatMetric(metric, model.perAttempt[metric])],
  ];
  return (
    <div
      className="tooltip-in pointer-events-none absolute z-10 border border-e2e-neutral-700 bg-e2e-terminal p-e2e-20"
      style={{
        top: py,
        left,
        width: TOOLTIP_WIDTH,
        transform: "translateY(-50%)",
        transition: "top 500ms var(--ease-e2e-expo-out), left 500ms var(--ease-e2e-expo-out)",
      }}
    >
      <div className="type-body-m flex items-center gap-e2e-8">
        <LabIcon modelId={model.id} className="size-4" />
        {family.name}
      </div>
      <div className="type-caption mt-e2e-8 flex items-center gap-e2e-8 text-e2e-neutral-400">
        <span className="size-2 shrink-0" style={{ background: seriesStyle(family.series).color }} />
        {model.reasoningEffort === "default" ? "default reasoning effort" : `${model.reasoningEffort} reasoning effort`}
      </div>
      <dl className="type-body-s mt-e2e-20 grid grid-cols-[1fr_auto] gap-x-e2e-20 gap-y-e2e-4 border-t border-e2e-neutral-800 pt-e2e-8">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="whitespace-nowrap text-e2e-neutral-500">{label}</dt>
            <dd className="text-right whitespace-nowrap">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** A Blank chip on an axis with the active point's value. */
function AxisChip({ x, y, anchor, children }: { x: number; y: number; anchor: "end" | "middle"; children: string }) {
  const w = children.length * CHAR_WIDTH + 12;
  const left = anchor === "end" ? x - w : x - w / 2;
  return (
    <g>
      <rect x={left} y={y - 10} width={w} height={20} className="fill-e2e-blank" />
      <text x={left + w / 2} y={y} dy="0.32em" textAnchor="middle" className="fill-e2e-terminal text-[12px] tabular-nums">
        {children}
      </text>
    </g>
  );
}

/** Whether the element has come into view; it stays true after. */
function useEntered(ref: React.RefObject<HTMLElement | null>) {
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setEntered(true);
        observer.disconnect();
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return entered;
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

type Label = { x: number; y: number; w: number; anchor: "start" | "end" | "middle" };

/**
 * One name per model, next to one of its points where it overlaps neither other names nor points.
 * It tries the model's best point first, then the rest.
 */
function placeLabels(families: Family[], points: Point[], width: number) {
  const placed: { x1: number; x2: number; y1: number; y2: number }[] = [];
  const result = new Map<string, Label>();
  const hitsPoint = (box: (typeof placed)[number]) =>
    points.some((p) => p.px > box.x1 - 8 && p.px < box.x2 + 8 && p.py > box.y1 - 8 && p.py < box.y2 + 8);
  if (width < 560) return result;

  for (const family of families) {
    const w = family.name.length * CHAR_WIDTH + SWATCH;
    const own = points
      .filter((p) => p.family === family)
      .sort((a, b) => b.model.score.value - a.model.score.value || a.py - b.py);
    const candidates = own.flatMap(({ px, py }): Label[] => [
      { x: px, y: py - 20, w, anchor: "middle" },
      { x: px, y: py + 22, w, anchor: "middle" },
      { x: px + 14, y: py, w, anchor: "start" },
      { x: px - 14, y: py, w, anchor: "end" },
      { x: px + 12, y: py - 18, w, anchor: "start" },
      { x: px - 12, y: py + 18, w, anchor: "end" },
    ]);
    const boxOf = (c: Label) => {
      const x1 = c.anchor === "end" ? c.x - c.w : c.anchor === "middle" ? c.x - c.w / 2 : c.x;
      return { x1, x2: x1 + c.w, y1: c.y - LABEL_HEIGHT / 2, y2: c.y + LABEL_HEIGHT / 2 };
    };
    // Leave the name off rather than overlap; the legend and the tooltip still name the model.
    const choice = candidates.find((c) => {
      const box = boxOf(c);
      if (box.x1 < MARGIN.left || box.x2 > width - 4 || box.y1 < MARGIN.top - 8) return false;
      if (hitsPoint(box)) return false;
      return !placed.some((b) => box.x1 < b.x2 && box.x2 > b.x1 && box.y1 < b.y2 && box.y2 > b.y1);
    });
    if (!choice) continue;
    placed.push(boxOf(choice));
    result.set(family.key, choice);
  }
  return result;
}

function range(start: number, end: number, step: number) {
  const out: number[] = [];
  for (let v = start; v <= end + step / 1000; v += step) out.push(round(v));
  return out;
}

function round(value: number) {
  return Math.round(value * 1e6) / 1e6;
}
