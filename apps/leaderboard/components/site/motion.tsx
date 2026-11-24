"use client";

// The navigation's motion, from e2e-site: the hover scramble of `data-glitch-text` labels
// (apps/design-system/components/scramble.ts) and the GitHub button's blue glitch burst
// (`glitchCopy` in apps/site/components/motion/site-scenes.ts).

import { type ReactNode, useEffect, useRef } from "react";

const GLYPHS = "!<>-_\\/[]{}=+*^?#$%&01";
const DURATION = 450;

/**
 * While the control around `element` is hovered with a mouse, the label's glyphs scramble and
 * settle over 450ms, left to right. An `aria-hidden` overlay draws them, so the accessible name
 * never changes.
 */
function mountScramble(element: HTMLElement, signal: AbortSignal) {
  const trigger = element.closest<HTMLElement>("a, button, label") ?? element;
  let frame = 0,
    overlay: HTMLSpanElement | null = null;
  const color = element.style.color;
  const reset = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    overlay?.remove();
    overlay = null;
    element.style.color = color;
  };
  element.classList.add("e2e-scramble");
  trigger.addEventListener(
    "pointerenter",
    (event) => {
      if (event.pointerType !== "mouse" || frame || !element.getBoundingClientRect().width) return;
      const text = element.textContent ?? "";
      const ink = getComputedStyle(element).color;
      overlay = document.createElement("span");
      overlay.ariaHidden = "true";
      overlay.className = "e2e-scramble-overlay";
      overlay.style.color = ink;
      element.append(overlay);
      element.style.color = "transparent";
      const settle = [...text].map((_, i) => (i / text.length) * 0.7 + Math.random() * 0.3);
      const start = performance.now();
      const tick = (now: number) => {
        const amount = (now - start) / DURATION;
        if (amount >= 1 || !overlay?.isConnected) {
          reset();
          return;
        }
        overlay.textContent = [...text]
          .map((ch, i) =>
            ch === " " || amount > settle[i] ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
          )
          .join("");
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    },
    { signal },
  );
  return reset;
}

const GLITCH_EVERY = 30_000;
const GLITCH_BURST = 1755;
const GLITCH_OFF = { opacity: 0, clipPath: "inset(50% 0 50% 0)", transform: "none" };
const glitchSlice = (inset: string, x: number) => ({
  opacity: 1,
  clipPath: `inset(${inset})`,
  transform: `translateX(${x}px)`,
});
const GLITCH_FRAMES: Keyframe[] = (
  [
    [0, GLITCH_OFF],
    [270, glitchSlice("30% 0 50% 0", 3)],
    [351, glitchSlice("52% 0 24% 0", -2)],
    [427, GLITCH_OFF],
    [1125, glitchSlice("40% 0 38% 0", -3)],
    [1192, glitchSlice("16% 0 64% 0", 2)],
    [1260, GLITCH_OFF],
    [1665, glitchSlice("0 0 78% 0", 2)],
    [GLITCH_BURST, GLITCH_OFF],
  ] as const
).map(([at, frame]) => ({ ...frame, offset: at / GLITCH_BURST, easing: "steps(1, end)" }));

/** The button's blue copy flashes once on load, then every 30s, and when a mouse moves onto it. */
function mountGlitchCopy(copy: HTMLElement, signal: AbortSignal) {
  let burst: Animation | undefined;
  const play = () => {
    if (!document.hidden && burst?.playState !== "running") burst = copy.animate(GLITCH_FRAMES, GLITCH_BURST);
  };
  copy.parentElement!.addEventListener(
    "pointerenter",
    (event) => {
      if (event.pointerType === "mouse") play();
    },
    { signal },
  );
  play();
  const timer = setInterval(play, GLITCH_EVERY);
  return () => {
    clearInterval(timer);
    burst?.cancel();
  };
}

const SELECTOR = "[data-glitch-text], [data-glitch-copy]";

/** Plays the motion of everything inside it, including content mounted later, as a menu's. */
export function MotionContent({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const scope = root.current;
    if (!scope || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const abort = new AbortController();
    const cleanups: (() => void)[] = [];
    const mounted = new WeakSet<Element>();
    const mount = (node: Node) => {
      if (!(node instanceof HTMLElement)) return;
      const elements = [...(node.matches(SELECTOR) ? [node] : []), ...node.querySelectorAll<HTMLElement>(SELECTOR)];
      for (const element of elements) {
        if (mounted.has(element)) continue;
        mounted.add(element);
        cleanups.push(
          element.hasAttribute("data-glitch-copy")
            ? mountGlitchCopy(element, abort.signal)
            : mountScramble(element, abort.signal),
        );
      }
    };
    mount(scope);
    const added = new MutationObserver((records) => {
      for (const record of records) record.addedNodes.forEach(mount);
    });
    added.observe(scope, { childList: true, subtree: true });
    return () => {
      added.disconnect();
      abort.abort();
      cleanups.forEach((cleanup) => cleanup());
    };
  }, []);
  return (
    <div ref={root} className="contents">
      {children}
    </div>
  );
}
