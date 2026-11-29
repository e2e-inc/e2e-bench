"use client";

// The raster curtain that closes e2e.com's pages, adapted from the site's `cta` variant
// (its components/motion/curtain.tsx): five columns of scan lines come down the
// black page ahead of the Pipeline blue the closing section and the footer stand on. e2e.com
// pins its closing section for a screen; this one is as tall as its copy, so the edges are in px,
// follow the section into view and rest as a stepped band above the copy.

import { useEffect, useRef } from "react";
import { canvasRatio, clamp, fillBatches, palette } from "../motion/raster";

/** A raster row and its four bands, in CSS px. */
const ROW = 48,
  BAND = 12;
/** Line thickness by 48px row from the leading edge, as the design draws it; then solid. */
const THICKNESS = [2, 4, 8];
/** Px of raster under a column's edge before the solid: one row per thickness. */
const DEPTH = ROW * THICKNESS.length;
/** A row's four lines: Signal, Pipeline, Signal, Pipeline. */
const INKS = [0, 1, 0, 1];
const COLORS = ["--color-e2e-signal", "--color-e2e-pipeline"];
/**
 * Each column's leading edge in px from the section's top: as the section enters the screen,
 * and at rest. The middle column leads, as on e2e.com. At rest the lowest column's solid starts
 * 192px down (its edge plus the raster), which the section's top padding clears.
 */
const EDGES = [
  [240, 144, 0, 144, 336],
  [0, -48, -96, -48, 48],
] as const;
/**
 * Fills its parent. The solid under the lines is the `data-curtain-layer` element inside the
 * nearest `data-curtain` ancestor, clipped to the columns. With reduced motion it draws the
 * resting frame once; without scripts the layer is the whole section.
 */
export function Curtain({ className = "" }: { className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = root.current,
      surface = canvas.current;
    const context = surface?.getContext("2d");
    if (!element || !surface || !context) return;
    const section = element.closest<HTMLElement>("[data-curtain]") ?? element;
    const layer = section.querySelector<HTMLElement>("[data-curtain-layer]");
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const colors = palette(element, COLORS);
    const batches: number[][] = colors.map(() => []);
    let width = 0,
      height = 0,
      ratio = 1,
      frame = 0,
      clip = "";

    const draw = () => {
      frame = 0;
      if (!width || !height) return;
      const p = still.matches ? 1 : clamp((innerHeight - section.getBoundingClientRect().top) / section.offsetHeight);
      const snap = (value: number) => Math.round(value * ratio) / ratio;
      const column = width / EDGES[0].length;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      const solid: number[] = [];
      EDGES[0].forEach((start, i) => {
        const edge = start + (EDGES[1][i] - start) * p;
        solid.push(Math.max(0, edge + DEPTH));
        // Snapped edges meet the neighbouring column's exactly, so no seam and no overlap.
        const left = snap(i * column),
          right = snap((i + 1) * column);
        // Lines sit on the page's 12px grid and thicken by row from the edge, so scrolling
        // brings them in at the edge a row at a time.
        for (let row = Math.max(0, Math.floor(edge / ROW)); row < Math.ceil(Math.min(height, edge + DEPTH) / ROW); row++) {
          const below = (row + 0.5) * ROW - edge;
          if (below <= 0) continue;
          const fromEdge = Math.floor(below / ROW);
          if (fromEdge >= THICKNESS.length) {
            batches[1].push(left, snap(row * ROW), right - left, snap((row + 1) * ROW) - snap(row * ROW));
            continue;
          }
          // A whole number of device pixels tall, the same on every band of the row.
          const thickness = Math.max(1 / ratio, Math.round(THICKNESS[fromEdge] * ratio) / ratio);
          INKS.forEach((ink, band) => {
            batches[ink].push(left, snap(row * ROW + band * BAND + (BAND - thickness) / 2), right - left, thickness);
          });
        }
      });
      fillBatches(context, batches, colors);
      // On the canvas's pixel grid, like the lines above it: a fractional edge anti-aliases
      // against the black behind the layer and shows as a hairline beside the next column.
      const next = `path('${solid
        .map((y, i) => `M${snap(i * column)} ${snap(y)}H${snap((i + 1) * column)}V${height}H${snap(i * column)}Z`)
        .join("")}')`;
      if (layer && next !== clip) layer.style.clipPath = clip = next;
      surface.toggleAttribute("data-ready", true);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const resize = new ResizeObserver(() => {
      width = element.clientWidth;
      height = element.clientHeight;
      if (!width || !height) return;
      // Up to 2x within a 4 megapixel budget, and always a whole number of device pixels per
      // canvas pixel, so line edges stay hard instead of being resampled into a blur.
      const dpr = devicePixelRatio || 1;
      const raw = canvasRatio(width, height, 2, 4_194_304);
      ratio = raw >= dpr ? dpr : dpr / Math.ceil(dpr / raw);
      surface.width = Math.round(width * ratio);
      surface.height = Math.round(height * ratio);
      draw();
    });
    resize.observe(element);
    const abort = new AbortController();
    addEventListener("scroll", schedule, { passive: true, signal: abort.signal });
    addEventListener("resize", schedule, { passive: true, signal: abort.signal });
    still.addEventListener("change", schedule, { signal: abort.signal });
    return () => {
      abort.abort();
      resize.disconnect();
      cancelAnimationFrame(frame);
      surface.removeAttribute("data-ready");
      if (layer) layer.style.clipPath = "";
    };
  }, []);

  return (
    <div ref={root} aria-hidden className={`pointer-events-none ${className}`}>
      <canvas ref={canvas} className="field-canvas absolute inset-0 h-full w-full [image-rendering:pixelated]" />
    </div>
  );
}
