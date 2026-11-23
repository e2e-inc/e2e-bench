"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { percent } from "@/lib/leaderboard";
import { LabIcon } from "./lab-icon";
import { mountField, type FieldShape } from "./motion/field";
import { CONTAINER } from "./ui";

const CELL = 12;
const FLOOR = 2;
/** Rows kept clear above a full-score column for its label. */
const HEADROOM = 9;
/** Narrower columns show their rank and score, but not the model's name. */
const NAMED_WIDTH = 120;

type Column = { id: string; name: string; score: number };

/**
 * The leaderboard as a raster: one column of scan lines per model, as tall as its score, rising
 * from a floor that runs the full width of the page. The leader's column gets a Pass line.
 */
export function ScoreField({ models, className = "" }: { models: Column[]; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const region = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ height: number; left: number; right: number } | null>(null);
  const [hovered, setHovered] = useState(-1);
  const best = Math.max(...models.map((m) => m.score));
  const rows = box ? Math.ceil(box.height / CELL) : 0;
  const columns = models.map((m) => Math.max(FLOOR + 1, Math.round(m.score * (rows - HEADROOM))));
  const pitch = box ? (box.right - box.left) / models.length : 0;

  const shape = useRef<FieldShape>({ floor: FLOOR, columns: [], marked: [], left: 0, right: 0, hovered: -1 });
  const field = useRef<ReturnType<typeof mountField>>(undefined);
  useLayoutEffect(() => {
    shape.current = {
      floor: FLOOR,
      columns,
      marked: models.map((m) => m.score === best),
      left: box?.left ?? 0,
      right: box?.right ?? 0,
      hovered,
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

  return (
    <div ref={root} className={`relative w-full overflow-hidden ${className}`}>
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
                      "--d": `${200 + i * 120}ms`,
                    } as React.CSSProperties
                  }
                >
                  <span
                    className={`type-caption flex items-center gap-e2e-8 ${model.score === best ? "text-e2e-pass" : "text-e2e-neutral-500"}`}
                  >
                    {String(i + 1).padStart(2, "0")}
                    {pitch < NAMED_WIDTH && (
                      <LabIcon
                        modelId={model.id}
                        className={`size-4 transition-colors ${hovered === i ? "text-e2e-blank" : "text-e2e-neutral-400"}`}
                      />
                    )}
                  </span>
                  {pitch >= NAMED_WIDTH ? (
                    <span className="type-h5 mt-e2e-4 block">{percent(model.score)}</span>
                  ) : (
                    <span className="type-body-s mt-e2e-4 block">{percent(model.score, 0)}</span>
                  )}
                  {pitch >= NAMED_WIDTH && (
                    <span
                      className={`type-body-s flex items-center gap-e2e-8 transition-colors duration-(--duration-e2e-hover) ease-e2e-expo-out ${
                        hovered === i ? "text-e2e-blank" : "text-e2e-neutral-500"
                      }`}
                    >
                      <LabIcon modelId={model.id} className="size-4" />
                      <span className="truncate">{model.name}</span>
                    </span>
                  )}
                </li>
              ))}
            </ol>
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
