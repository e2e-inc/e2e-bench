"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { bestPerModel, percent, rowId, type ModelResult } from "@/lib/leaderboard";
import { LabIcon } from "./lab-icon";
import { CARD_WIDTH, ModelCard } from "./model-card";
import { ModelDrawer } from "./model-drawer";
import { mountField, type FieldShape } from "./motion/field";
import { CONTAINER } from "./ui";
import { useMedia, WIDE } from "./use-media";

/** Px between columns. */
const GAP = 12;
/** Px kept clear above the best column's label. */
const TOP = 40;
/** Px from a label to the top of its column. */
const LABEL_GAP = 8;
/** A label's height: the rank, the score and the model's name; without the name on a narrow column. */
const LABEL_HEIGHT = { named: 98, narrow: 40 };
/** Narrower columns show their rank and score, but not the model's name. */
const NAMED_WIDTH = 120;
/** Px from a column to its card. */
const CARD_GAP = 8;

/**
 * The leaderboard as a raster: one column of scan lines per model, at its best reasoning effort, as
 * tall as its score, with the best column filling the field under its label. Hovering a column, or
 * focusing its label, opens the model's card; clicking either goes to its row in the table. Below
 * the wide layout there is no hover, so a tap on a column or its label opens the card in a drawer.
 */
export function ScoreField({ models: all, className = "" }: { models: ModelResult[]; className?: string }) {
  const models = bestPerModel(all);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const region = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ height: number; left: number; right: number } | null>(null);
  const [hovered, setHovered] = useState(-1);
  const [focused, setFocused] = useState(-1);
  const active = hovered >= 0 ? hovered : focused;
  const wide = useMedia(WIDE);
  /** The column whose model the drawer shows, or -1. */
  const [sheet, setSheet] = useState(-1);
  const best = Math.max(...models.map((m) => m.score.value));
  const width = box ? box.right - box.left : 0;
  const pitch = box ? (width + GAP) / models.length : 0;
  const columnWidth = Math.max(0, pitch - GAP);
  const named = columnWidth >= NAMED_WIDTH;
  // A column is its score's share of the best one, which takes what the field has under its label.
  const tallest = box ? Math.max(0, box.height - TOP - LABEL_HEIGHT[named ? "named" : "narrow"] - LABEL_GAP) : 0;
  const columns = models.map((m) => (best > 0 ? m.score.value / best : 0) * tallest);

  const shape = useRef<FieldShape>({ columns: [], left: 0, right: 0, gap: GAP, hovered: -1 });
  const field = useRef<ReturnType<typeof mountField>>(undefined);
  useLayoutEffect(() => {
    shape.current = { columns, left: box?.left ?? 0, right: box?.right ?? 0, gap: GAP, hovered: active };
    field.current?.redraw();
  });

  useLayoutEffect(() => {
    const el = root.current;
    const inner = region.current;
    if (!el || !inner) return;
    const measure = () => {
      const outer = el.getBoundingClientRect();
      const rect = inner.getBoundingClientRect();
      setBox({ height: outer.height, left: rect.left - outer.left, right: rect.right - outer.left });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!root.current || !canvas.current) return;
    field.current = mountField(root.current, canvas.current, { shape: () => shape.current, onHover: setHovered });
    return () => field.current?.destroy();
  }, []);

  // The card sits beside its column, on whichever side has room, resting on the field's floor.
  let card: { left: number } | null = null;
  if (box && active >= 0) {
    const columnLeft = active * pitch;
    const right = columnLeft + columnWidth + CARD_GAP;
    const left = right + CARD_WIDTH <= width ? right : columnLeft - CARD_GAP - CARD_WIDTH;
    card = { left: Math.max(0, Math.min(width - CARD_WIDTH, left)) };
  }

  return (
    <>
    <div
      ref={root}
      className={`relative w-full ${hovered >= 0 ? "cursor-pointer" : ""} ${className}`}
      onClick={(event) => {
        // A click on a label is its link's own. A click on a column acts as one on its label: the mouse's
        // hovered column, or under a finger the column (with its label) at that point.
        if ((event.target as HTMLElement).closest("a") || !region.current) return;
        let column = hovered;
        if (column < 0) {
          const rect = region.current.getBoundingClientRect();
          const index = Math.floor((event.clientX - rect.left) / pitch);
          const inColumn = index >= 0 && index < models.length && event.clientX - rect.left - index * pitch <= columnWidth;
          const reach = columns[index] + LABEL_GAP + LABEL_HEIGHT[named ? "named" : "narrow"];
          if (inColumn && rect.bottom - event.clientY <= reach) column = index;
        }
        if (column >= 0) root.current?.querySelectorAll<HTMLAnchorElement>("ol a")[column]?.click();
      }}
    >
      <canvas ref={canvas} aria-hidden className="field-canvas pointer-events-none absolute inset-0 h-full w-full" />
      <div className={`${CONTAINER} absolute inset-x-0 inset-y-0`}>
        <div ref={region} className="relative h-full">
          {box && (
            <ol aria-label="Scores, best first">
              {models.map((model, i) => (
                <li
                  key={model.id}
                  className="reveal-rise absolute"
                  style={
                    {
                      left: i * pitch,
                      width: columnWidth,
                      bottom: columns[i] + LABEL_GAP,
                      "--rise": `${columns[i]}px`,
                      "--d": `${80 + i * 40}ms`,
                    } as React.CSSProperties
                  }
                >
                  <a
                    href={`#${rowId(model.id)}`}
                    aria-label={`${model.name}: score ${percent(model.score.value)}. ${wide ? "Go to its row in the table." : "Show its numbers."}`}
                    aria-haspopup={wide ? undefined : "dialog"}
                    // Only focus a reader can see, from the keyboard, lifts the column and shows the card. A tap
                    // focuses the link too, and so does the drawer when it closes and hands focus back.
                    onFocus={(event) => {
                      if (event.currentTarget.matches(":focus-visible")) setFocused(i);
                    }}
                    onBlur={() => setFocused(-1)}
                    onClick={(event) => {
                      if (wide) {
                        // Let go of the link, so the card doesn't stay open behind the table.
                        event.currentTarget.blur();
                        return;
                      }
                      // Without the wide layout the numbers come to the reader, instead of the page scrolling to
                      // them. The link keeps focus, which is where the drawer returns it when it closes.
                      event.preventDefault();
                      setSheet(i);
                    }}
                    className="block outline-offset-4"
                  >
                    <span
                      className={`type-caption flex items-center gap-e2e-8 ${model.score.value === best ? "text-e2e-pass" : "text-e2e-neutral-500"}`}
                    >
                      {named ? `[ ${String(i + 1).padStart(2, "0")} ]` : String(i + 1).padStart(2, "0")}
                      {!named && (
                        <LabIcon
                          modelId={model.id}
                          className={`size-4 transition-colors ${active === i ? "text-e2e-blank" : "text-e2e-neutral-400"}`}
                        />
                      )}
                    </span>
                    {named ? (
                      <span className="type-h5 mt-e2e-20 block pt-e2e-4">{percent(model.score.value)}</span>
                    ) : (
                      <span className="type-body-s mt-e2e-4 block">{percent(model.score.value, 0)}</span>
                    )}
                    {named && (
                      <span
                        className={`type-body-s mt-e2e-8 flex items-center gap-e2e-8 transition-colors duration-(--duration-e2e-hover) ease-e2e-expo-out ${
                          active === i ? "text-e2e-blank" : "text-e2e-neutral-500"
                        }`}
                      >
                        <LabIcon modelId={model.id} className="size-4" />
                        <span className="truncate">{model.name}</span>
                      </span>
                    )}
                  </a>
                </li>
              ))}
            </ol>
          )}
          {card && active >= 0 && (
            <div
              aria-hidden
              className="tooltip-in pointer-events-none absolute z-20"
              style={{
                left: card.left,
                bottom: CARD_GAP,
                transform: "none",
                transition: "left 250ms var(--ease-e2e-expo-out)",
              }}
            >
              <ModelCard model={models[active]} models={models} all={all} />
            </div>
          )}
        </div>
      </div>
    </div>
    {/* Beside the field, not inside it: a tap in the drawer must not reach the field's own click. */}
    <ModelDrawer model={sheet >= 0 ? (models[sheet] ?? null) : null} models={models} all={all} onClose={() => setSheet(-1)} />
    </>
  );
}
