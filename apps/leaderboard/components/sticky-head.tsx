"use client";

import { useEffect, useRef, useState } from "react";
import { WIDE } from "./use-media";

/** Px of the bar's title row, over the copied column headers. */
const TITLE = 40;

/**
 * Below lg, keeps a long table's title and column headers in view: wrap the table's sideways scroller
 * in it. Once the table's own header reaches the navigation, a bar takes its place there, with the
 * section's title and a copy of the header row, and leaves with the table's last rows.
 *
 * The header row cannot stick by itself: the sideways scroller is its scroll container, and that never
 * scrolls down. So the bar is a sticky sibling of the scroller, which the page scrolls natively, and
 * only its sideways position follows the scroller from script. The copy is for the eye only
 * (`aria-hidden`); the table keeps its real header. A control marked `data-sticky-action` in the real
 * header (a sort button) works from the copy too.
 */
export function StickyHead({ children }: { children: React.ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [title, setTitle] = useState("");

  useEffect(() => {
    const wrapEl = wrap.current,
      barEl = bar.current,
      stripEl = strip.current;
    const table = wrapEl?.querySelector<HTMLTableElement>(":scope > :not([data-sticky-head]) table, :scope > table");
    const scroller = table?.parentElement;
    if (!wrapEl || !barEl || !stripEl || !table || !scroller) return;
    const wide = matchMedia(WIDE);
    const abort = new AbortController();
    let frame = 0;

    // The header row again, in a table as wide as the real one with its columns' measured widths.
    const build = () => {
      const head = table.tHead;
      if (wide.matches || !head?.rows[0]) {
        stripEl.replaceChildren();
        return;
      }
      setTitle(wrapEl.closest("section")?.querySelector("h2")?.textContent?.trim() ?? "");
      const copy = document.createElement("table");
      copy.className = table.className;
      copy.style.cssText = table.style.cssText;
      Object.assign(copy.style, {
        width: `${table.offsetWidth}px`,
        minWidth: "0",
        tableLayout: "fixed",
        transform: "translateX(calc(var(--x, 0px) * -1))",
      });
      const columns = document.createElement("colgroup");
      for (const cell of head.rows[0].cells) {
        const width = cell.getBoundingClientRect().width;
        if (!width) continue;
        const column = document.createElement("col");
        column.style.width = `${width}px`;
        columns.append(column);
      }
      const row = head.cloneNode(true) as HTMLTableSectionElement;
      for (const control of row.querySelectorAll<HTMLElement>("a, button, [tabindex]")) {
        control.tabIndex = -1;
        // A copied control that does nothing here, such as a term's explanation, must not look tappable.
        if (!control.matches("[data-sticky-action]"))
          Object.assign(control.style, { cursor: "default", textDecoration: "none" });
      }
      // The real table's pinned cell sticks to the scroller's edge; here it rides against the row's shift.
      [...head.querySelectorAll<HTMLElement>("th, td")].forEach((cell, i) => {
        if (getComputedStyle(cell).position === "sticky") {
          row.querySelectorAll<HTMLElement>("th, td")[i].style.transform = "translateX(var(--x, 0px))";
        }
      });
      copy.append(columns, row);
      stripEl.replaceChildren(copy);
      wrapEl.style.setProperty("--head", `${head.offsetHeight}px`);
      place();
    };

    // Shown while it is stuck under the navigation or leaving with the end of the table.
    const place = () => {
      const navigation = document.querySelector(".site-navigation")?.getBoundingClientRect().bottom ?? 0;
      barEl.style.top = `${navigation}px`;
      barEl.style.setProperty("--x", `${scroller.scrollLeft}px`);
      barEl.toggleAttribute("data-stuck", !wide.matches && barEl.getBoundingClientRect().top <= navigation + 0.5);
    };
    const schedule = (task: () => void) => () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(task);
    };

    build();
    const resize = new ResizeObserver(schedule(build));
    resize.observe(table);
    const changes = new MutationObserver(schedule(build));
    if (table.tHead)
      changes.observe(table.tHead, { attributes: true, childList: true, characterData: true, subtree: true });
    addEventListener("scroll", place, { passive: true, signal: abort.signal });
    addEventListener("resize", schedule(build), { passive: true, signal: abort.signal });
    wide.addEventListener("change", build, { signal: abort.signal });
    scroller.addEventListener("scroll", () => barEl.style.setProperty("--x", `${scroller.scrollLeft}px`), {
      passive: true,
      signal: abort.signal,
    });
    // A tap on a copied control goes to the real one.
    stripEl.addEventListener(
      "click",
      (event) => {
        const control = (event.target as Element).closest("[data-sticky-action]");
        if (!control) return;
        const index = [...stripEl.querySelectorAll("[data-sticky-action]")].indexOf(control);
        table.tHead?.querySelectorAll<HTMLElement>("[data-sticky-action]")[index]?.click();
      },
      { signal: abort.signal },
    );
    return () => {
      abort.abort();
      resize.disconnect();
      changes.disconnect();
      cancelAnimationFrame(frame);
      stripEl.replaceChildren();
    };
  }, []);

  return (
    <div ref={wrap}>
      {/* As wide as the screen, like the scroller. It starts a title row above the table, so its copied headers
          land exactly on the real ones at the moment it sticks, and it is as tall as the title and the headers,
          so it leaves when the table's end reaches its foot. The scroller is pulled up under it by the same
          height, so the bar takes no room on the page. */}
      <div
        ref={bar}
        aria-hidden
        data-sticky-head
        style={{ marginTop: -TITLE, height: `calc(${TITLE}px + var(--head, 0px))` }}
        className="invisible sticky z-30 mx-[calc((100%-100cqw)/2)] overflow-hidden bg-e2e-terminal px-e2e-legacy-2 opacity-0 transition-[opacity,visibility] duration-(--duration-e2e-hover) data-stuck:visible data-stuck:opacity-100 md:px-e2e-legacy-frame lg:hidden motion-reduce:transition-none [&_*]:[animation:none]!"
      >
        <p style={{ height: TITLE }} className="type-body-m flex items-center text-e2e-blank">
          {title}
        </p>
        <div ref={strip} />
      </div>
      {/* No scroll anchoring on the table below lg: a sort from the bar reorders the rows on screen, and the
          browser would scroll the page after whichever row it had anchored to. */}
      <div className="max-lg:mt-[calc(var(--head,0px)*-1)] max-lg:[overflow-anchor:none]">{children}</div>
    </div>
  );
}
