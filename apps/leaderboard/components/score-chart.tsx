"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  formatMetric,
  formatTick,
  percent,
  X_METRICS,
  type ModelResult,
  type XMetric,
} from "@/lib/leaderboard";
import { LabIcon } from "./lab-icon";

const MARGIN = { top: 40, right: 28, bottom: 64, left: 52 };
const LABEL_HEIGHT = 16;
const CHAR_WIDTH = 7;
const TOOLTIP_WIDTH = 256;
const EASE = "600ms var(--ease-e2e-expo-out)";
/** How close, in px, the pointer must come to a point to pick it. */
const SNAP = 64;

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

  const points = models.map((m) => ({ model: m, px: x(m.perAttempt[metric]), py: y(m.score.value) }));
  const labels = placeLabels(points, width);
  const frontier = paretoFrontier(models, metric).map((m) => `${x(m.perAttempt[metric])},${y(m.score.value)}`);
  const active = points.find((p) => p.model.id === highlighted);
  const bottom = height - MARGIN.bottom;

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
              <line y1={MARGIN.top} y2={height - MARGIN.bottom} className="stroke-e2e-neutral-800" strokeDasharray="1 3" />
              <text
                y={height - MARGIN.bottom + 22}
                textAnchor="middle"
                className="fill-e2e-neutral-500 text-[12px] tabular-nums"
              >
                {formatTick(metric, tick)}
              </text>
            </g>
          ))}
          <text x={MARGIN.left + plot.w / 2} y={height - 14} textAnchor="middle" className="fill-e2e-neutral-400 text-[12px] tracking-[0.04em]">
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
              className="stroke-e2e-neutral-400"
              style={{
                clipPath: entered ? "inset(-8px)" : "inset(-8px 100% -8px -8px)",
                transition: `clip-path 1400ms var(--ease-e2e-reveal) 400ms, opacity ${EASE}`,
              }}
            />
          )}

          {active && (
            <g aria-hidden className="pointer-events-none">
              <line
                x1={MARGIN.left}
                x2={active.px}
                y1={active.py}
                y2={active.py}
                strokeDasharray="2 2"
                className="stroke-e2e-neutral-600"
              />
              <line
                x1={active.px}
                x2={active.px}
                y1={active.py}
                y2={bottom}
                strokeDasharray="2 2"
                className="stroke-e2e-neutral-600"
              />
              <AxisChip x={MARGIN.left - 4} y={active.py} anchor="end">
                {percent(active.model.score.value)}
              </AxisChip>
              <AxisChip x={active.px} y={bottom + 18} anchor="middle">
                {formatMetric(metric, active.model.perAttempt[metric])}
              </AxisChip>
            </g>
          )}

          {points.map(({ model, px, py }, index) => {
            const dimmed = highlighted !== null && highlighted !== model.id;
            const isActive = highlighted === model.id;
            const size = isActive ? 16 : 12;
            const label =
              labels.get(model.id) ?? (isActive ? fallbackLabel(px, model.name, width) : null);
            return (
              <g
                key={model.id}
                role="button"
                tabIndex={0}
                aria-label={`${model.name}: score ${percent(model.score.value)}, ${formatMetric(metric, model.perAttempt[metric])} ${X_METRICS[metric].label.toLowerCase()} per attempt`}
                className="cursor-pointer outline-none"
                style={{
                  transform: `translate(${px}px, ${entered ? py : bottom}px)`,
                  transition: settled
                    ? `transform ${EASE}, opacity 150ms`
                    : `transform 1100ms var(--ease-e2e-expo-out) ${index * 90}ms, opacity 400ms ease ${index * 90}ms`,
                  opacity: !entered ? 0 : dimmed ? 0.25 : 1,
                }}
                onFocus={() => onHighlight(model.id)}
                onBlur={() => onHighlight(null)}
              >
                <line
                  y1={y(model.score.ci95[0]) - py}
                  y2={y(model.score.ci95[1]) - py}
                  strokeWidth={2}
                  className={isActive ? "stroke-e2e-blank/50" : "stroke-e2e-blue-400/50"}
                />
                <rect x={-18} y={-18} width={36} height={36} fill="transparent" />
                <rect
                  x={-size / 2}
                  y={-size / 2}
                  width={size}
                  height={size}
                  strokeWidth={3}
                  className={`stroke-e2e-terminal ${isActive ? "fill-e2e-blank" : "fill-e2e-blue-400"}`}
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
                    className="fill-e2e-neutral-200 stroke-e2e-terminal font-cassette text-[13px]"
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
      "score",
      `${percent(model.score.value)} (${percent(model.score.ci95[0], 0)}–${percent(model.score.ci95[1], 0)})`,
      false,
    ],
    ["bugs caught", percent(model.bugsCaught.value), false],
    ["clean passed", percent(model.cleanPassed.value), false],
    ...(Object.keys(X_METRICS) as XMetric[]).map(
      (key) =>
        [`${X_METRICS[key].label.toLowerCase()} / attempt`, formatMetric(key, model.perAttempt[key]), key === metric] as [
          string,
          string,
          boolean,
        ],
    ),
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
        {model.name}
      </div>
      <div className="type-code-s mb-e2e-8 text-e2e-neutral-500">{model.id}</div>
      <dl className="type-body-s grid grid-cols-[1fr_auto] gap-x-e2e-20 gap-y-e2e-4 border-t border-e2e-neutral-800 pt-e2e-8">
        {rows.map(([label, value, current]) => (
          <div key={label} className="contents">
            <dt
              className={`whitespace-nowrap ${current ? "text-e2e-pass" : "text-e2e-neutral-500"}`}
            >
              {label}
            </dt>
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
