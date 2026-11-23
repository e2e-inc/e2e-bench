"use client";

import { useEffect } from "react";

/**
 * Plays each `data-reveal` element's entrances as it enters the view, by setting `data-in` (see
 * app/globals.css). Marks the header link of the section
 * in the middle of the view with `aria-current`.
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
    };
  }, []);
  return null;
}
