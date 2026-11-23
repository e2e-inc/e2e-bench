"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { bestPerModel, percent, rowId, type ModelResult } from "@/lib/leaderboard";
import { LabIcon } from "./lab-icon";
import { CARD_WIDTH, ModelCard } from "./model-card";
import { mountField, type FieldShape } from "./motion/field";
import { CONTAINER } from "./ui";

const CELL = 12;
const FLOOR = 2;
/** Rows kept clear above a full-score column for its label. */
const HEADROOM = 9;
/** Narrower columns show their rank and score, but not the model's name. */
const NAMED_WIDTH = 120;
/** Px from a column to its card. */
const CARD_GAP = 8;

/**
 * The leaderboard as a raster: one column of scan lines per model, at its best reasoning effort, as
 * tall as its score, rising from a floor that runs the full width of the page. The leader's column
 * gets a Pass line. Hovering a column, or focusing its label, opens the model's card; clicking
 * either goes to its row in the table.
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
  const best = Math.max(...models.map((m) => m.score.value));
  const rows = box ? Math.ceil(box.height / CELL) : 0;
  const columns = models.map((m) => Math.max(FLOOR + 1, Math.round(m.score.value * (rows - HEADROOM))));
  const width = box ? box.right - box.left : 0;
  const pitch = box ? width / models.length : 0;

  const shape = useRef<FieldShape>({ floor: FLOOR, columns: [], marked: [], left: 0, right: 0, hovered: -1 });
  const field = useRef<ReturnType<typeof mountField>>(undefined);
  useLayoutEffect(() => {
    shape.current = {
      floor: FLOOR,
      columns,
      marked: models.map((m) => m.score.value === best),
      left: box?.left ?? 0,
      right: box?.right ?? 0,
      hovered: active,
    };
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
    field.current = mountField(root.current, canvas.current, { shape: () => shape.current, cell: CELL, onHover: setHovered });
    return () => field.current?.destroy();
  }, []);

  // The card sits beside its column, on whichever side has room, resting on the field's floor.
  let card: { left: number } | null = null;
  if (box && active >= 0) {
    const columnLeft = active * pitch;
    const right = columnLeft + pitch + CARD_GAP;
    const left = right + CARD_WIDTH <= width ? right : columnLeft - CARD_GAP - CARD_WIDTH;
    card = { left: Math.max(0, Math.min(width - CARD_WIDTH, left)) };
  }

  return (
    <div
      ref={root}
      className={`relative w-full ${hovered >= 0 ? "cursor-pointer" : ""} ${className}`}
      onClick={() => {
        if (hovered >= 0) location.hash = rowId(models[hovered].id);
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
                  className="reveal-rise absolute pr-e2e-8"
                  style={
                    {
                      left: i * pitch,
                      width: pitch,
                      bottom: columns[i] * CELL + 12,
                      "--rise": `${columns[i] * CELL}px`,
                      "--d": `${80 + i * 40}ms`,
                    } as React.CSSProperties
                  }
                >
                  <a
                    href={`#${rowId(model.id)}`}
                    aria-label={`${model.name}: score ${percent(model.score.value)}. Go to its row in the table.`}
                    onFocus={() => setFocused(i)}
                    onBlur={() => setFocused(-1)}
                    // A tap focuses the link too; let go of it, so the card doesn't stay open behind the table.
                    onClick={(event) => event.currentTarget.blur()}
                    className="block outline-offset-4"
                  >
                    <span
                      className={`type-caption flex items-center gap-e2e-8 ${model.score.value === best ? "text-e2e-pass" : "text-e2e-neutral-500"}`}
                    >
                      {String(i + 1).padStart(2, "0")}
                      {pitch < NAMED_WIDTH && (
                        <LabIcon
                          modelId={model.id}
                          className={`size-4 transition-colors ${active === i ? "text-e2e-blank" : "text-e2e-neutral-400"}`}
                        />
                      )}
                    </span>
                    {pitch >= NAMED_WIDTH ? (
                      <span className="type-h5 mt-e2e-4 block">{percent(model.score.value)}</span>
                    ) : (
                      <span className="type-body-s mt-e2e-4 block">{percent(model.score.value, 0)}</span>
                    )}
                    {pitch >= NAMED_WIDTH && (
                      <span
                        className={`type-body-s flex items-center gap-e2e-8 transition-colors duration-(--duration-e2e-hover) ease-e2e-expo-out ${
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
                bottom: FLOOR * CELL + CARD_GAP,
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
  );
}

/** A full-width band of the raster that thins out toward its top. */
export function FieldBand({ className = "" }: { className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || !canvas.current) return;
    const field = mountField(el, canvas.current, {
      cell: CELL,
      fade: true,
      shape: () => ({
        floor: Math.ceil(el.clientHeight / CELL),
        columns: [],
        marked: [],
        left: el.clientWidth,
        right: el.clientWidth,
        hovered: -1,
      }),
    });
    return () => field?.destroy();
  }, []);

  return (
    <div ref={root} aria-hidden className={`relative w-full ${className}`}>
      <canvas ref={canvas} className="field-canvas pointer-events-none absolute inset-0 h-full w-full" />
    </div>
  );
}
