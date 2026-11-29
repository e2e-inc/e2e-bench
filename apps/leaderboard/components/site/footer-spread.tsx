"use client";

// The footer's scroll scene, from `footer` in e2e.com's components/motion/site-scenes.ts.

import { type ReactNode, useEffect, useRef } from "react";
import { logos } from "../logo";
import { clamp } from "../motion/raster";

const smooth = (value: number) => value * value * (3 - 2 * value);
const KEYS = ["x", "y", "width", "height"] as const;

/**
 * The `<footer>`. Its bars start as the sign, squeezed into the middle, and spread bar by bar
 * into the wide bars the SVG renders, while the footer sits stuck to the bottom of the viewport
 * (app/globals.css, `footer`); rows start one after another, top first. With reduced motion the
 * bars rest wide and nothing sticks.
 */
export function FooterSpread({ className, children }: { className?: string; children: ReactNode }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = root.current;
    const inner = element?.querySelector<HTMLElement>("[data-footer-inner]");
    const logo = element?.querySelector<HTMLElement>("[data-footer-logo]");
    const svg = logo?.querySelector("svg");
    if (!element || !inner || !logo || !svg) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const byRow = (a: { y: number; x: number }, b: { y: number; x: number }) => a.y - b.y || a.x - b.x;
    const wide = [...svg.querySelectorAll("rect")]
      .map((rect) => ({
        rect,
        x: rect.x.baseVal.value,
        y: rect.y.baseVal.value,
        width: rect.width.baseVal.value,
        height: rect.height.baseVal.value,
      }))
      .sort(byRow);
    const rows = [...new Set(wide.map((bar) => bar.y))];
    const [, , signWidth, signHeight] = logos.sign.viewBox.split(" ").map(Number);
    const scale = svg.viewBox.baseVal.height / signHeight;
    const offset = (svg.viewBox.baseVal.width - signWidth * scale) / 2;
    const narrow = logos.sign.rects
      .map(([x, y, width, height]) => ({
        x: offset + x * scale,
        y: y * scale,
        width: width * scale,
        height: height * scale,
      }))
      .sort(byRow);
    const draw = (p: number) => {
      // Below md the scanlines close over the last fifth of the spread (components.css).
      logo.style.setProperty("--footer-landed", smooth(clamp((p - 0.8) / 0.2)).toFixed(3));
      const span = 1 - (rows.length - 1) * 0.07;
      wide.forEach((bar, i) => {
        const t = smooth(clamp((p - rows.indexOf(bar.y) * 0.07) / span));
        const from = narrow[i] ?? bar;
        for (const key of KEYS) bar.rect.setAttribute(key, (from[key] + (bar[key] - from[key]) * t).toFixed(1));
      });
    };
    // A flick covers the spacer in a few frames and the bars jumped with it, so the drawn
    // progress follows the scroll's through an exponential ease (a 160ms time constant): a flick
    // plays the spread out, and a wheel scrub lags it by less than a frame's worth of change.
    let shown = -1,
      target = 1,
      frame = 0,
      last = 0,
      queued = 0;
    const step = (now: number) => {
      frame = 0;
      shown += (target - shown) * (1 - Math.exp(-Math.max(0, Math.min(80, now - last)) / 160));
      last = now;
      if (Math.abs(target - shown) < 0.002) shown = target;
      else frame = requestAnimationFrame(step);
      draw(shown);
    };
    const follow = (next: number) => {
      target = next;
      if (shown < 0) {
        shown = target;
        draw(target);
      } else if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(step);
      }
    };
    const scene = () => {
      queued = 0;
      const canPin = !still.matches;
      const top = innerHeight - inner.offsetHeight;
      inner.style.top = canPin ? `${top}px` : "";
      follow(
        canPin
          ? clamp((top - element.getBoundingClientRect().top) / Math.max(1, element.offsetHeight - inner.offsetHeight))
          : 1,
      );
    };
    const schedule = () => {
      if (!queued) queued = requestAnimationFrame(scene);
    };
    scene();
    const abort = new AbortController();
    const resize = new ResizeObserver(schedule);
    resize.observe(element);
    addEventListener("scroll", schedule, { passive: true, signal: abort.signal });
    addEventListener("resize", schedule, { passive: true, signal: abort.signal });
    still.addEventListener("change", schedule, { signal: abort.signal });
    return () => {
      abort.abort();
      resize.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(queued);
      inner.style.top = "";
      logo.style.removeProperty("--footer-landed");
      wide.forEach((bar) => {
        for (const key of KEYS) bar.rect.setAttribute(key, String(bar[key]));
      });
    };
  }, []);

  return (
    <footer ref={root} data-footer className={className}>
      {children}
    </footer>
  );
}
