// The brand's line raster, copied from e2e-site: `hash`, `canvasRatio`, `palette` and
// `fillBatches` from apps/design-system/components/raster.ts, and the field generator and
// `cellLines` from apps/site/components/motion/raster.ts. Copy them again rather than editing here.

export const clamp = (value: number) => Math.min(1, Math.max(0, value));
export const lerp = (from: number, to: number, p: number) => from + (to - from) * p;

/** A deterministic hash in [0, 1) of two coordinates and a seed, so glitches repeat frame to frame. */
export function hash(a: number, b: number, seed: number) {
  let value =
    Math.imul(a + 1, 73856093) ^ Math.imul(b + 1, 19349663) ^ Math.imul(seed + 1, 83492791) ^ 2654435;
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}

/**
 * The device pixel ratio to draw at, up to `max`, capped so a canvas never exceeds `budget`
 * pixels (a megapixel by default) or 4096px a side.
 */
export function canvasRatio(width: number, height: number, max = 1.5, budget = 1_048_576) {
  return Math.min(devicePixelRatio || 1, max, 4096 / width, 4096 / height, Math.sqrt(budget / (width * height)));
}

/** The theme's colours as the canvas can use them, resolved from the element's styles. */
export function palette(element: HTMLElement, names: string[]) {
  return names.map((name) => {
    const probe = document.createElement("span");
    probe.style.color = `var(${name})`;
    element.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
}

/** Fills each colour's queued rects as one path and empties the batches. */
export function fillBatches(context: CanvasRenderingContext2D, batches: number[][], colors: string[]) {
  batches.forEach((rects, color) => {
    if (!rects.length) return;
    context.beginPath();
    for (let i = 0; i < rects.length; i += 4) context.rect(rects[i], rects[i + 1], rects[i + 2], rects[i + 3]);
    context.fillStyle = colors[color];
    context.fill();
    rects.length = 0;
  });
}

function noise(x: number, y: number, seed: number) {
  const ix = Math.floor(x),
    iy = Math.floor(y),
    fx = x - ix,
    fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx),
    sy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, seed),
    b = hash(ix + 1, iy, seed),
    c = hash(ix, iy + 1, seed),
    d = hash(ix + 1, iy + 1, seed);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}

function field(x: number, y: number, time: number) {
  return (
    0.6 * noise(x, y + time, 11) +
    0.3 * noise(x * 2.1 + 5, y * 2.1 - time * 1.4, 23) +
    0.1 * noise(x * 4.3 - 9, y * 4.3 + time * 2, 37)
  );
}

export const quant = (value: number) => Math.ceil(clamp(value) * 10) / 10;

/** A field cell's quantised level at a texture time in ms, with pointer heat added. */
export const fieldLevel = (x: number, y: number, time: number, hot = 0) =>
  quant(clamp((field(x / 40, y / 20, time * 0.00012) - 0.5) * 1.7 + 0.5) * 0.85 + hot * 0.5);

const thresholds = Array.from({ length: 6 }, (_, line) => (line * 0.6180339887) % 1);
const ranks = thresholds.map((threshold) => thresholds.filter((other) => other < threshold).length);

/**
 * Queues the six scan lines of a run of equal cells, spanning the device pixels left to right,
 * as flat x, y, width, height rects into colour batches.
 */
export function cellLines(batches: number[][], left: number, right: number, y: number, cell: number, value: number) {
  let tone = 1;
  if (value < 0.7) tone = value / 0.7;
  if (value >= 0.96) tone = 1 + (value - 0.96) / 0.04;
  const thickness = Math.max(1, Math.round((cell / 6) * (0.6 + 0.25 * value)));
  for (let line = 0; line < 6; line++) {
    if (ranks[line] >= Math.ceil(value * 6)) continue;
    batches[Math.min(2, Math.floor(tone) + (thresholds[line] < tone % 1 ? 1 : 0))].push(
      left,
      Math.round(y + (line * cell) / 6),
      right - left,
      thickness,
    );
  }
}
