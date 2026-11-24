"use client";

import { useEffect } from "react";

/**
 * Plays each `data-reveal` element's entrances as it enters the view, by setting `data-in` (see
 * app/globals.css).
 */
export function MotionRoot() {
  useEffect(() => {
    const play = (element: Element) => element.setAttribute("data-in", "");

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

    return () => reveals.disconnect();
  }, []);
  return null;
}
