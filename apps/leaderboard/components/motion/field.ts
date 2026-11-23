import { canvasRatio, cellLines, clamp, fieldLevel, fillBatches, lerp, palette, quant } from "./raster";

/**
 * What the field stands on: a floor of rows across the full width, and columns rising from
 * it between `left` and `right`. Rows count up from the bottom, in cells.
 */
export type FieldShape = {
  floor: number;
  columns: number[];
  /** Columns that get a Pass line on top: the raster's state line, for the leader. */
  marked: boolean[];
  /** The column region's edges in px from the field's left. */
  left: number;
  right: number;
  /** The column under the pointer, lit a step brighter, or -1. */
  hovered: number;
};

/** Pipeline, Signal and Blank carry the tones; Pass is the accent line. */
const COLORS = ["--color-e2e-pipeline", "--color-e2e-signal", "--color-e2e-blank", "--color-e2e-pass"];
/** Px between columns, so tied scores still read as separate columns. */
const GAP = 4;

/**
 * Draws a raster field in horizontal scan lines that drift slowly and light up around the mouse,
 * after e2e.com's hero (e2e-site/apps/site/components/motion/hero-renderer.ts). Columns rise into
 * place 120ms apart. With reduced motion it draws one still frame at rest.
 */
export function mountField(
  root: HTMLElement,
  surface: HTMLCanvasElement,
  options: {
    shape: () => FieldShape;
    /** The field's cell in px; each holds six scan lines. */
    cell?: number;
    /** Thin the lines out toward the top, as a band dissolving upward. */
    fade?: boolean;
    onHover?: (column: number) => void;
  },
) {
  const { shape, cell = 12, fade = false, onHover } = options;
  const context = surface.getContext("2d");
  if (!context) return;
  const colors = palette(root, COLORS);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const abort = new AbortController();
  const batches: number[][] = [[], [], []];
  let width = 0,
    height = 0,
    ratio = 1,
    cols = 0,
    rows = 0,
    frame = 0,
    last = 0,
    time = 0,
    visible = false,
    hovered = -1;
  let heat = new Float32Array(0);
  let pointer: { x: number; y: number } | null = null;

  /** Rows a column stands at `time`: it rises over 1000ms, ease-out cubic, 120ms after the one before. */
  const rise = (index: number, rows: number) => {
    if (motion.matches) return rows;
    const enter = clamp((time - 200 - index * 120) / 1000);
    return Math.round((1 - (1 - enter) ** 3) * rows);
  };

  const columnAt = (x: number, s: FieldShape) => {
    if (x < s.left || x >= s.right || !s.columns.length) return -1;
    return Math.min(s.columns.length - 1, Math.floor(((x - s.left) / (s.right - s.left)) * s.columns.length));
  };

  const draw = (delta: number) => {
    if (!width || !height) return;
    const s = shape();
    const n = s.columns.length;
    const blend = 1 - Math.exp(-delta / 120);
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const cy = height - (y + 0.5) * cell;
        const target = pointer
          ? Math.max(0, 1 - Math.max(0, Math.hypot(x + 0.5 - pointer.x / cell, (cy - pointer.y) / cell) - 3) / 19) ** 3
          : 0;
        const index = y * cols + x;
        heat[index] += (target - heat[index]) * (delta ? blend : 0);
      }
    context.clearRect(0, 0, surface.width, surface.height);

    // Each span is a run of the field between two px edges, `rows` cells tall.
    const span = (from: number, to: number, tall: number, column: number) => {
      for (let y = 0; y < Math.min(tall, rows); y++) {
        const top = Math.round((height - (y + 1) * cell) * ratio);
        const thinning = fade ? lerp(1, 0.15, clamp(y / Math.max(1, rows - 1))) : 1;
        const boost = column >= 0 && column === s.hovered ? 0.12 : 0;
        let run = -1,
          runLeft = 0,
          runRight = 0;
        for (let x = Math.max(0, Math.floor(from / cell)); x < Math.min(cols, Math.ceil(to / cell)); x++) {
          const left = Math.round(Math.max(from, x * cell) * ratio);
          const right = Math.round(Math.min(to, (x + 1) * cell) * ratio);
          // Keep the column's top row lit, so its height reads against the dark.
          const floor = column >= 0 && y === tall - 1 ? 0.5 : 0.1;
          const value = quant(Math.max(floor, fieldLevel(x, rows - y, time, heat[y * cols + x]) * thinning + boost));
          if (value === run) {
            runRight = right;
            continue;
          }
          if (run >= 0) cellLines(batches, runLeft, runRight, top, cell * ratio, run);
          run = value;
          runLeft = left;
          runRight = right;
        }
        if (run >= 0) cellLines(batches, runLeft, runRight, top, cell * ratio, run);
      }
    };

    span(0, s.left, s.floor, -1);
    span(s.right, width, s.floor, -1);
    const pitch = n ? (s.right - s.left) / n : 0;
    const tops: [number, number, number][] = [];
    for (let c = 0; c < n; c++) {
      const from = s.left + c * pitch + (c ? GAP / 2 : 0);
      const to = s.left + (c + 1) * pitch - (c < n - 1 ? GAP / 2 : 0);
      const tall = Math.max(s.floor, rise(c, s.columns[c]));
      span(from, to, tall, c);
      if (s.marked[c] && tall === s.columns[c]) tops.push([from, to, tall]);
      // The floor continues under the gap.
      if (c < n - 1) span(to, to + GAP, s.floor, -1);
    }
    fillBatches(context, batches, colors);
    context.fillStyle = colors[3];
    for (const [from, to, tall] of tops)
      context.fillRect(
        Math.round(from * ratio),
        Math.round((height - tall * cell) * ratio),
        Math.round((to - from) * ratio),
        Math.max(2, Math.round(2 * ratio)),
      );
    surface.toggleAttribute("data-ready", true);
  };

  const tick = (now: number) => {
    frame = 0;
    if (!visible || document.hidden || motion.matches) return;
    const delta = Math.min(80, now - last);
    if (now - last >= 1000 / 60 - 2) {
      time += delta;
      last = now;
      draw(delta);
    }
    frame = requestAnimationFrame(tick);
  };

  const sync = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    if (motion.matches) {
      draw(0);
      return;
    }
    if (visible && !document.hidden) {
      draw(0);
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };

  const size = () => {
    width = root.clientWidth;
    height = root.clientHeight;
    if (!width || !height) return;
    ratio = canvasRatio(width, height);
    surface.width = Math.round(width * ratio);
    surface.height = Math.round(height * ratio);
    cols = Math.ceil(width / cell);
    rows = Math.ceil(height / cell);
    heat = new Float32Array(cols * rows);
    sync();
  };

  const resize = new ResizeObserver(size);
  resize.observe(root);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(root);
  addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse") return;
      const rect = root.getBoundingClientRect();
      const x = event.clientX - rect.left,
        y = event.clientY - rect.top;
      const inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
      pointer = inside ? { x, y } : null;
      const column = inside ? columnAt(x, shape()) : -1;
      if (column !== hovered) {
        hovered = column;
        onHover?.(column);
      }
    },
    { passive: true, signal: abort.signal },
  );
  document.addEventListener(
    "pointerleave",
    () => {
      pointer = null;
      if (hovered !== -1) onHover?.((hovered = -1));
    },
    { signal: abort.signal },
  );
  document.addEventListener("visibilitychange", sync, { signal: abort.signal });
  motion.addEventListener("change", sync, { signal: abort.signal });

  return {
    /** Redraws now, for a change to the shape while the loop is stopped. */
    redraw: () => {
      if (!frame) draw(0);
    },
    destroy() {
      abort.abort();
      resize.disconnect();
      observer.disconnect();
      cancelAnimationFrame(frame);
      context.clearRect(0, 0, surface.width, surface.height);
      surface.removeAttribute("data-ready");
    },
  };
}
