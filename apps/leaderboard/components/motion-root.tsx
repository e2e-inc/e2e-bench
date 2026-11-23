"use client";

import { useEffect } from "react";

/**
 * Plays each `data-reveal` element's entrances as it enters the view, by setting `data-in` (see
 * app/globals.css), and counts its `data-count` numbers up. Marks the header link of the section
 * in the middle of the view with `aria-current`.
 */
export function MotionRoot() {
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frames = new Set<number>();
    const play = (element: Element) => {
      element.setAttribute("data-in", "");
      element.querySelectorAll<HTMLElement>("[data-count]").forEach((counter) => {
        if (!reduced) frames.add(countUp(counter, frames));
      });
    };

    const reveals = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          reveals.unobserve(entry.target);
          play(entry.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    document.querySelectorAll("[data-reveal]").forEach((element) => {
      if (element.hasAttribute("data-in")) play(element);
      else reveals.observe(element);
    });

    const links = new Map(
      [...document.querySelectorAll<HTMLAnchorElement>("a[data-spy]")].map((link) => [link.hash.slice(1), link]),
    );
    const spy = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const link = links.get(entry.target.id);
          if (!link) continue;
          if (entry.isIntersecting) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    links.forEach((_, id) => {
      const section = document.getElementById(id);
      if (section) spy.observe(section);
    });

    return () => {
      reveals.disconnect();
      spy.disconnect();
      frames.forEach(cancelAnimationFrame);
    };
  }, []);
  return null;
}

/** Counts a number up from zero over 1100ms, the fade-up's time, easing out. */
function countUp(element: HTMLElement, frames: Set<number>) {
  const target = Number(element.dataset.count);
  const delay = parseFloat(getComputedStyle(element).getPropertyValue("--d")) || 0;
  let start: number | undefined;
  let frame = 0;
  const tick = (now: number) => {
    frames.delete(frame);
    start ??= now + delay;
    const p = Math.min(1, Math.max(0, (now - start) / 1100));
    element.textContent = Math.round(target * (1 - (1 - p) ** 4)).toLocaleString("en-US");
    if (p < 1) frames.add((frame = requestAnimationFrame(tick)));
  };
  element.textContent = "0";
  frame = requestAnimationFrame(tick);
  return frame;
}
