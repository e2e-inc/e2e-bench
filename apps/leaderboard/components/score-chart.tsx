"use client";

import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { animated, Globals, to, useSprings, useTransition, type SpringValue } from "@react-spring/web";
import { scaleLinear } from "@visx/scale";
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
import { effortLabel } from "./model-name";

const WIDE_MARGIN = { top: 40, right: 28, bottom: 64, left: 52 };
/** Phones get the plot as wide as it can be: the y labels are short, and the x axis needs no gutter. */
const NARROW_MARGIN = { top: 36, right: 12, bottom: 56, left: 40 };
/** Below this width, the chart shows the picked point under itself rather than in a floating tooltip. */
const NARROW = 640;
const LABEL_HEIGHT = 16;
const CHAR_WIDTH = 7;
/** The swatch and its gap before a model's name. */
const SWATCH = 14;
const TOOLTIP_WIDTH = 240;
/** One spring for everything that moves, so points, lines, names and ticks arrive together: about 300ms, no bounce. */
const SPRING = { tension: 280, friction: 30 };
/** Ms between points as they rise in. */
const STAGGER = 25;
/** How close, in px, the pointer must come to a point to pick it. */
const SNAP = 64;
/** Models other than the highlighted one fade to these greys, as in the table's dimmed rows. */
const DIM_LINE = "var(--color-e2e-neutral-700)";
const DIM_POINT = "var(--color-e2e-neutral-600)";

type Props = {
  models: ModelResult[];
  /** Every row, whatever the track, so each model keeps its colour and its spring when `models` changes. */
  all: ModelResult[];
  metric: XMetric;
  highlighted: string | null;
  onHighlight: (id: string | null) => void;
};

type Point = { model: ModelResult; family: Family; px: number; py: number };
type XY = { x: SpringValue<number>; y: SpringValue<number> };

/**
 * Score against cost, time, tokens or steps. The x axis runs from high to low, so the best models
 * sit top right. Each model has a colour, and a line joins its reasoning efforts from least to most.
 * Every point is a spring, and the lines are drawn through the springs, so switching the metric
 * glides points and lines together.
 */
export function ScoreChart({ models, all, metric, highlighted, onHighlight }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const width = useWidth(ref);
  const entered = useEntered(ref);
  useReducedMotion();
  const narrow = width > 0 && width < NARROW;
  const MARGIN = narrow ? NARROW_MARGIN : WIDE_MARGIN;
  // A phone's chart is nearly square, so the efforts on each line have room to separate.
  const height = Math.round(narrow ? Math.min(440, Math.max(320, width * 0.95)) : Math.min(560, Math.max(340, width * 0.56)));
  const plot = { w: width - MARGIN.left - MARGIN.right, h: height - MARGIN.top - MARGIN.bottom };
  const bottom = height - MARGIN.bottom;

  const xValues = models.map((m) => m.perAttempt[metric]);
  const xTicks = niceTicks(Math.max(...xValues, 0) * 1.08, metric);
  const xScale = scaleLinear({ domain: [0, xTicks.at(-1) ?? 1], range: [width - MARGIN.right, MARGIN.left] });
  const x = (value: number) => xScale(value) ?? 0;

  const [yMin, yMax, yStep] = scoreDomain(models);
  const yScale = scaleLinear({ domain: [yMin, yMax], range: [bottom, MARGIN.top] });
  const y = (value: number) => yScale(value) ?? 0;
  const yTicks = range(yMin, yMax, yStep);

  const families = groupFamilies(models, all);
  const points: Point[] = families.flatMap((family) =>
    family.models.map((m) => ({ model: m, family, px: x(m.perAttempt[metric]), py: y(m.score.value) })),
  );
  const labels = placeLabels(families, points, width, MARGIN);
  const active = points.find((p) => p.model.id === highlighted);
  const activeFamily = active?.family.key ?? null;
  // Springs are kept per row of `all`, and label springs per family of `all`, not by rank: switching the track
  // reorders `models`, and a point must keep its own spring to glide from where it was. They're declared from the
  // render, not started from effects, so a remount (as in StrictMode) replays the latest targets.
  const slot = new Map(all.map((m, i) => [m.id, i]));
  const familySlot = new Map(groupFamilies(all).map((f, i) => [f.key, i]));
  const rank = new Map(models.map((m, i) => [m.id, i]));
  const targets = new Map(models.map((m) => [m.id, { x: x(m.perAttempt[metric]), y: y(m.score.value) }]));
  const entrance = 150 + models.length * STAGGER;
  // Once the points have risen in, later moves start together rather than one after another.
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    if (!entered) return;
    const timer = setTimeout(() => setRevealed(true), entrance + 400);
    return () => clearTimeout(timer);
  }, [entered, entrance]);
  const layout = JSON.stringify([width, [...targets], [...labels]]);
  const [springs] = useSprings(
    all.length,
    (i, ctrl) => {
      const target = targets.get(all[i].id);
      if (!width) return { x: 0, y: 0, o: 0, config: SPRING };
      // A row with no numbers on this track fades out where it is.
      if (!target) return { x: ctrl.springs.x?.get() ?? 0, y: ctrl.springs.y?.get() ?? 0, o: 0, config: SPRING };
      // Wait on the floor, already in place across.
      if (!entered) return { x: target.x, y: bottom, o: 0, immediate: true, config: SPRING };
      const hidden = (ctrl.springs.o?.get() ?? 0) === 0;
      return {
        x: target.x,
        y: target.y,
        o: 1,
        delay: revealed ? 0 : rank.get(all[i].id)! * STAGGER,
        // A point that was hidden rises into place, rather than sliding across from where it last was.
        immediate: (key: string) => hidden && key === "x",
        config: SPRING,
      };
    },
    [layout, entered],
  );
  const [labelSprings] = useSprings(
    familySlot.size,
    (i, ctrl) => {
      const key = [...familySlot.keys()][i];
      const label = entered ? labels.get(key) : undefined;
      if (!label) {
        // Fade out where it is.
        return { x: ctrl.springs.x?.get() ?? 0, y: ctrl.springs.y?.get() ?? 0, o: 0, config: SPRING };
      }
      const hidden = (ctrl.springs.o?.get() ?? 0) === 0;
      return {
        x: labelLeft(label),
        y: label.y,
        o: 1,
        delay: revealed ? 0 : entrance,
        // A name that was hidden appears where it lands, rather than sliding in from where it last was.
        immediate: (key: string) => hidden && key !== "o",
        config: SPRING,
      };
    },
    [layout, entered],
  );

  // Ticks are keyed by metric, so switching it cross-fades the old axis out and the new one in.
  const ticks = useTransition(
    width ? xTicks.map((tick) => ({ key: `${metric}:${tick}`, tick, px: x(tick) })) : [],
    {
      keys: (t) => t.key,
      from: (t) => ({ o: 0, x: t.px }),
      enter: (t) => ({ o: 1, x: t.px }),
      update: (t) => ({ x: t.px }),
      leave: { o: 0 },
      config: SPRING,
    },
  );

  const nearestTo = (event: React.PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - box.left,
      py = event.clientY - box.top;
    let nearest: string | null = null,
      distance = SNAP;
    for (const point of points) {
      const d = Math.hypot(point.px - px, point.py - py);
      if (d < distance) [nearest, distance] = [point.model.id, d];
    }
    return nearest;
  };
  // A mouse picks the point it's nearest; a finger picks one by tapping, and keeps it after lifting
  // off. Tapping it again, or empty space, lets go.
  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (event.pointerType !== "mouse") return;
    const nearest = nearestTo(event);
    if (nearest !== highlighted) onHighlight(nearest);
  };
  const onPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if (event.pointerType === "mouse") return;
    const nearest = nearestTo(event);
    onHighlight(nearest === highlighted ? null : nearest);
  };

  // The highlighted model draws last, so its line and points sit above the greyed-out ones.
  const drawOrder = [...families].sort((a, b) => Number(a.key === activeFamily) - Number(b.key === activeFamily));
  const through = (members: ModelResult[]) => polyline(members.map((m) => springs[slot.get(m.id)!]));
  const frontier = paretoFrontier(models, metric);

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
          onPointerDown={onPointerDown}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") onHighlight(null);
          }}
        >
          <text x={MARGIN.left} y={18} className="fill-e2e-neutral-400 text-[12px] tracking-[0.04em]">
            score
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
          {ticks((style, { tick, key }) => (
            <animated.g
              style={{ opacity: style.o, transform: style.x.to((v) => `translateX(${v}px)`) }}
              aria-hidden={!key.startsWith(`${metric}:`)}
            >
              <line y1={MARGIN.top} y2={bottom} className="stroke-e2e-neutral-800" strokeDasharray="1 3" />
              <text y={bottom + 22} textAnchor="middle" className="fill-e2e-neutral-500 text-[12px] tabular-nums">
                {formatTick(key.slice(0, key.indexOf(":")) as XMetric, tick)}
              </text>
            </animated.g>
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
                50%: chance
              </text>
            </g>
          )}

          {frontier.length > 1 && (
            <animated.polyline
              points={through(frontier)}
              fill="none"
              strokeWidth={2}
              strokeDasharray="2 4"
              className="stroke-e2e-neutral-500"
              style={{
                opacity: activeFamily || !entered ? 0 : 1,
                transition: "opacity 200ms",
              }}
            />
          )}

          {drawOrder.map((family) => {
            const style = seriesStyle(family.series);
            const dimmed = activeFamily !== null && activeFamily !== family.key;
            return (
              <animated.polyline
                key={family.key}
                points={through(family.models)}
                fill="none"
                strokeWidth={activeFamily === family.key ? 2 : 1.5}
                strokeDasharray={style.dash}
                aria-hidden
                style={{
                  stroke: dimmed ? DIM_LINE : style.color,
                  opacity: springs[slot.get(family.models[0].id)!].o,
                  transition: "stroke 200ms",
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
              <AxisChip x={MARGIN.left - 4} y={active.py} anchor="end" width={width}>
                {percent(active.model.score.value)}
              </AxisChip>
              <AxisChip x={active.px} y={bottom + 18} anchor="middle" width={width}>
                {formatMetric(metric, active.model.perAttempt[metric])}
              </AxisChip>
            </g>
          )}

          {drawOrder.flatMap((family) =>
            family.models.map((model) => {
              const style = seriesStyle(family.series);
              const dimmed = activeFamily !== null && activeFamily !== family.key;
              const size = highlighted === model.id ? 14 : 10;
              const spring = springs[slot.get(model.id)!];
              return (
                <animated.g
                  key={model.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${family.name}, ${model.reasoningEffort} reasoning effort: score ${percent(model.score.value)}, ${formatMetric(metric, model.perAttempt[metric])} ${X_METRICS[metric].label.toLowerCase()} per attempt`}
                  className="cursor-pointer outline-none"
                  style={{
                    transform: to([spring.x, spring.y], (px, py) => `translate(${px}px, ${py}px)`),
                    opacity: spring.o,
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
                </animated.g>
              );
            }),
          )}

          {families.map((family) => {
            const dimmed = activeFamily !== null && activeFamily !== family.key;
            const spring = labelSprings[familySlot.get(family.key)!];
            return (
              <animated.g
                key={family.key}
                aria-hidden
                className="pointer-events-none"
                style={{
                  opacity: spring.o.to((o) => o * (dimmed ? 0.35 : 1)),
                  transform: to([spring.x, spring.y], (lx, ly) => `translate(${lx}px, ${ly}px)`),
                }}
              >
                <rect y={-4} width={8} height={8} style={{ fill: dimmed ? DIM_POINT : seriesStyle(family.series).color }} />
                <text
                  x={SWATCH}
                  dy="0.32em"
                  paintOrder="stroke"
                  strokeWidth={4}
                  strokeLinejoin="round"
                  className="fill-e2e-neutral-200 stroke-e2e-terminal font-cassette text-[13px]"
                >
                  {family.name}
                </text>
              </animated.g>
            );
          })}
        </svg>
      )}
      {narrow ? <Readout point={active} metric={metric} /> : <Tooltip point={active} metric={metric} />}
    </div>
  );
}

/** An SVG `points` list that follows springs as they move. */
function polyline(springs: XY[]) {
  return to(springs.flatMap((s) => [s.x, s.y]), (...values: number[]) => {
    let out = "";
    for (let i = 0; i < values.length; i += 2) out += `${values[i]},${values[i + 1]} `;
    return out;
  });
}

/** Skips every spring, the chart's and the ticks', for readers who ask for reduced motion. */
function useReducedMotion() {
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => Globals.assign({ skipAnimation: query.matches });
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
}

/**
 * The highlighted point: its model, its reasoning effort, and its score and x value. Base UI places
 * it beside the point and flips or shifts it to stay in the window, clear of the sticky header.
 */
function Tooltip({ point, metric }: { point: Point | undefined; metric: XMetric }) {
  const anchor = useRef<HTMLDivElement>(null);
  // Keep showing the last point while the popup fades out.
  const [last, setLast] = useState(point);
  if (point && (point.model.id !== last?.model.id || point.px !== last.px || point.py !== last.py)) setLast(point);
  const shown = point ?? last;
  return (
    <>
      <div
        ref={anchor}
        aria-hidden
        className="pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2"
        style={shown && { left: shown.px, top: shown.py }}
      />
      <BaseTooltip.Root open={!!point}>
        <BaseTooltip.Portal>
          <BaseTooltip.Positioner
            anchor={anchor}
            side="right"
            sideOffset={16}
            collisionPadding={{ top: 60, right: 12, bottom: 12, left: 12 }}
            className="pointer-events-none z-50"
          >
            <BaseTooltip.Popup
              className="border border-e2e-neutral-700 bg-e2e-terminal p-e2e-20 transition-opacity duration-(--duration-e2e-menu) ease-e2e-menu data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none"
              style={{ minWidth: TOOLTIP_WIDTH }}
            >
              {shown && <TooltipBody point={shown} metric={metric} />}
            </BaseTooltip.Popup>
          </BaseTooltip.Positioner>
        </BaseTooltip.Portal>
      </BaseTooltip.Root>
    </>
  );
}

function TooltipBody({ point: { model, family }, metric }: { point: Point; metric: XMetric }) {
  const rows: [string, string][] = [
    ["score", `${percent(model.score.value)} (${percent(model.score.ci95[0], 0)}–${percent(model.score.ci95[1], 0)})`],
    [`${X_METRICS[metric].label.toLowerCase()} / attempt`, formatMetric(metric, model.perAttempt[metric])],
  ];
  return (
    <>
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
    </>
  );
}

/**
 * The picked point on a phone, under the chart, where a tooltip would cover the points around it.
 * It keeps its height when empty, so picking a point doesn't move the page, and shows nothing until then.
 */
function Readout({ point, metric }: { point: Point | undefined; metric: XMetric }) {
  return (
    <div aria-live="polite" className="mt-e2e-20 min-h-[46px]">
      {point && (
        <div className="grid grid-cols-[1fr_auto] items-start gap-x-e2e-20">
          <div className="min-w-0">
            <div className="type-body-m flex items-center gap-e2e-8">
              <LabIcon modelId={point.model.id} className="size-4 shrink-0" />
              <span className="truncate">{point.family.name}</span>
            </div>
            <div className="type-caption mt-e2e-8 flex items-center gap-e2e-8 text-e2e-neutral-400">
              <span className="size-2 shrink-0" style={{ background: seriesStyle(point.family.series).color }} />
              {effortLabel(point.model)}
            </div>
          </div>
          <div className="text-right">
            <div className="type-body-m">{percent(point.model.score.value)}</div>
            <div className="type-caption mt-e2e-8 whitespace-nowrap text-e2e-neutral-400">
              {formatMetric(metric, point.model.perAttempt[metric])} / attempt
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** A Blank chip on an axis with the active point's value. */
function AxisChip({
  x,
  y,
  anchor,
  width,
  children,
}: {
  x: number;
  y: number;
  anchor: "end" | "middle";
  /** The chart's width, which the chip stays inside: a phone's margins are narrower than a value. */
  width: number;
  children: string;
}) {
  const w = children.length * CHAR_WIDTH + 12;
  const left = Math.max(0, Math.min(width - w, anchor === "end" ? x - w : x - w / 2));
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

const labelLeft = (label: Label) =>
  label.anchor === "end" ? label.x - label.w : label.anchor === "middle" ? label.x - label.w / 2 : label.x;

/**
 * One name per model, next to one of its points where it overlaps neither other names nor points.
 * It tries the model's best point first, then the rest.
 */
function placeLabels(families: Family[], points: Point[], width: number, MARGIN: typeof WIDE_MARGIN) {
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
      const x1 = labelLeft(c);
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
