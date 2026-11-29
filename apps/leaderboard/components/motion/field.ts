import { canvasRatio, clamp, fieldLevel, palette } from "./raster";

/** The columns of the score field: heights in px from the field's bottom, between `left` and `right`. */
export type FieldShape = {
  columns: number[];
  /** The column region's edges in px from the field's left. */
  left: number;
  right: number;
  /** Px between columns. */
  gap: number;
  /** The column under the pointer, drawn a little heavier, or -1. */
  hovered: number;
};

/** Pass tips the highest scores, Signal carries the upper lines and Pipeline the lower ones; Blank is the glint under the mouse. */
const COLORS = ["--color-e2e-pass", "--color-e2e-signal", "--color-e2e-pipeline", "--color-e2e-blank"];
const BLANK = 3;
/** Px from one scan line to the next. */
const PITCH = 6;
/**
 * The raster is one tower of lines, as tall as the best column and a little more, that every
 * column is cut from, so lines run level across the chart. Down the tower the lines thicken from
 * 1px to 5px and turn from Pass through Signal to Pipeline. Each entry is where a step ends, as a
 * share of the tower's height (the design's 306px tower over a 271px column).
 */
const TOWER = 306 / 271;
const THICKNESS_STEPS = [0.154, 0.444, 0.696, 0.908];
const COLOR_STEPS = [0.08, 0.5];
/**
 * At rest the columns are still. The mouse lights them the way e2e.com's hero field does: within
 * REACH cells of it, lines swell and brighten in a drifting pattern, and glint Blank where it runs
 * hottest; the light follows the mouse and fades behind it. A hovered column also gains HOVER px.
 */
const CELL = 12;
const REACH = 19;
const GLOW = 1;
const GLINT_GRAIN = 6;
/** How much of the light counts toward a glint: over two fifths of the cells at the mouse, an eighth halfway out. */
const GLINT_SHARE = 0.44;
const HOVER = 0.75;

/**
 * Draws the score columns as horizontal scan lines, in the brand's raster. Columns rise into place
 * 40ms apart and then rest, until the mouse lights them. With reduced motion it draws one still frame.
 */
export function mountField(
  root: HTMLElement,
  surface: HTMLCanvasElement,
  options: { shape: () => FieldShape; onHover?: (column: number) => void },
) {
  const { shape, onHover } = options;
  const context = surface.getContext("2d");
  if (!context) return;
  const colors = palette(root, COLORS);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const abort = new AbortController();
  let width = 0,
    height = 0,
    ratio = 1,
    frame = 0,
    last = 0,
    time = 0,
    visible = false,
    hovered = -1;
  /** How far each column has eased toward its hovered weight, 0 to 1. */
  let lift: number[] = [];
  /** The mouse's light on each 12px cell of each line, 0 to 1, and where the mouse is in the field. */
  let heat = new Float32Array(0);
  let cells = 0;
  let pointer: { x: number; y: number } | null = null;
  /** Whether anything is still moving: columns rising, light fading, a column easing to its weight. */
  let moving = false;

  /** Px a column stands at `time`: it rises over 600ms, ease-out cubic, 40ms after the one before. */
  const rise = (index: number, tall: number) => {
    if (motion.matches) return tall;
    const enter = clamp((time - 80 - index * 40) / 600);
    return (1 - (1 - enter) ** 3) * tall;
  };

  const columnAt = (x: number, s: FieldShape) => {
    const n = s.columns.length;
    if (x < s.left || x >= s.right || !n) return -1;
    const pitch = (s.right - s.left + s.gap) / n;
    const index = Math.floor((x - s.left) / pitch);
    // The gap after a column belongs to no column.
    return x - s.left - index * pitch < pitch - s.gap ? Math.min(n - 1, index) : -1;
  };

  const draw = (delta: number) => {
    if (!width || !height) return;
    const s = shape();
    const n = s.columns.length;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    if (!n) return;
    const best = Math.max(...s.columns);
    const tower = best * TOWER;
    const top = height - best;
    const columnWidth = (s.right - s.left - s.gap * (n - 1)) / n;
    const snap = (value: number) => Math.round(value * ratio) / ratio;
    const still = motion.matches;
    const ease = still ? 1 : 1 - Math.exp(-delta / 140);
    if (lift.length !== n) lift = s.columns.map(() => 0);
    moving = !still && time < 80 + n * 40 + 600;

    // The light eases toward the mouse over 120ms, cell by cell, so it trails and fades.
    const lines = Math.max(0, Math.ceil((height - top) / PITCH));
    if (cells !== Math.ceil(width / CELL) || heat.length !== cells * lines) {
      cells = Math.ceil(width / CELL);
      heat = new Float32Array(cells * lines);
    }
    let lit = false;
    if (!still) {
      const blend = delta ? 1 - Math.exp(-delta / 120) : 0;
      for (let k = 0; k < lines; k++)
        for (let x = 0; x < cells; x++) {
          const index = k * cells + x;
          const target = pointer
            ? Math.max(0, 1 - Math.max(0, Math.hypot(x + 0.5 - pointer.x / CELL, (top + k * PITCH - pointer.y) / CELL) - 3) / REACH) ** 3
            : 0;
          heat[index] += (target - heat[index]) * blend;
          if (heat[index] > 0.004) lit = true;
          else if (!target) heat[index] = 0;
        }
    }
    moving ||= lit || pointer !== null;

    const rects: number[][] = colors.map(() => []);
    for (let c = 0; c < n; c++) {
      const goal = c === s.hovered ? 1 : 0;
      lift[c] += (goal - lift[c]) * (delta || still ? ease : 0);
      if (Math.abs(goal - lift[c]) < 0.004) lift[c] = goal;
      else moving = true;
      const left = snap(s.left + c * (columnWidth + s.gap));
      const right = snap(s.left + c * (columnWidth + s.gap) + columnWidth);
      const columnTop = height - rise(c, s.columns[c]);
      // Lines sit on one grid from the best column's top, so they are level from column to column.
      for (let k = 0; k < lines; k++) {
        const y = top + k * PITCH;
        if (y < columnTop - 0.5) continue;
        const depth = (y - top) / tower;
        const color = COLOR_STEPS.filter((step) => depth >= step).length;
        const weight = 1 + THICKNESS_STEPS.filter((step) => depth >= step).length + HOVER * lift[c];
        // The top edge stays on a pixel; the weight grows downward, so its change is anti-aliased, not stepped.
        const fit = (thickness: number) => Math.min(PITCH - 1, thickness, height - y);
        if (!lit) {
          rects[color].push(left, snap(y), right - left, fit(weight));
          continue;
        }
        // Under the light a line is drawn cell by cell: each cell's level, from the drifting field and the
        // light on it, sets its weight and ink, and equal neighbours merge into one run.
        let run = -1,
          runColor = color,
          from = left;
        const flush = (to: number) => {
          if (run >= 0 && to > from) rects[runColor].push(from, snap(y), to - from, fit(weight + GLOW * run));
        };
        for (let x = Math.floor(left / CELL); x < Math.min(cells, Math.ceil(right / CELL)); x++) {
          const hot = heat[k * cells + x];
          const level = hot > 0.004 ? fieldLevel(x, k / 2, time, hot) : 0;
          const glow = hot > 0.004 ? Math.round(hot * level * 4) / 4 : 0;
          // The glints come from a finer, quicker reading of the same field, so they scatter as short
          // flecks, thick at the mouse and sparse toward the light's edge, instead of one white patch.
          const glint = hot > 0.2 && fieldLevel(x * GLINT_GRAIN + 3, k * (GLINT_GRAIN / 2) + 7, time * 1.5, hot * GLINT_SHARE) >= 0.96;
          const ink = glint ? BLANK : level >= 0.7 && hot > 0.25 ? Math.min(color, 1) : color;
          if (glow === run && ink === runColor) continue;
          const edge = snap(Math.max(left, x * CELL));
          flush(edge);
          run = glow;
          runColor = ink;
          from = edge;
        }
        flush(right);
      }
    }
    rects.forEach((list, color) => {
      context.fillStyle = colors[color];
      for (let i = 0; i < list.length; i += 4) context.fillRect(list[i], list[i + 1], list[i + 2], list[i + 3]);
    });
    surface.toggleAttribute("data-ready", true);
  };

  // The loop runs only while something moves, so a resting chart costs nothing and shows nothing changing.
  const tick = (now: number) => {
    frame = 0;
    if (!visible || document.hidden || motion.matches) return;
    const delta = Math.min(80, now - last);
    time += delta;
    last = now;
    draw(delta);
    if (moving) frame = requestAnimationFrame(tick);
  };

  const wake = () => {
    if (frame || !visible || document.hidden || motion.matches) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const sync = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    draw(0);
    wake();
  };

  const size = () => {
    width = root.clientWidth;
    height = root.clientHeight;
    if (!width || !height) return;
    ratio = canvasRatio(width, height, 2, 4_194_304);
    surface.width = Math.round(width * ratio);
    surface.height = Math.round(height * ratio);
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
      if (inside) wake();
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
    /** Redraws now, for a change to the shape while the loop is stopped, and lets it settle. */
    redraw: () => {
      if (frame) return;
      draw(0);
      wake();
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
