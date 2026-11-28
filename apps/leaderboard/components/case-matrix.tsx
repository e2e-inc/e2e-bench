"use client";

import { useState } from "react";
import { trackOf, tracksOf, TRACKS, type BenchCase, type ModelResult } from "@/lib/leaderboard";
import { Hint } from "./hint";
import { Segmented } from "./segmented";
import { StickyHead } from "./sticky-head";
import { META } from "./ui";
import { LabIcon } from "./lab-icon";

const VARIANTS = {
  buggy: { label: "buggy runs" },
  clean: { label: "clean runs" },
  decoy: { label: "decoy runs" },
} as const;

type Variant = keyof typeof VARIANTS;

// Case titles stay at the page's side padding while the table scrolls; the shadow hides cells passing under that
// padding, which is the frame's and, past 1600px, the centred content's margin too (the scroller's own inset).
const PINNED =
  "sticky left-0 z-10 bg-e2e-terminal shadow-[calc((var(--spacing-e2e-legacy-frame)+max(0px,(100cqw-1600px)/2))*-1)_0_0_0_var(--color-e2e-terminal),0_0_0_1px_var(--color-e2e-terminal)]";

const LEGEND = [
  { label: "all correct, counts", cell: "full" },
  { label: "flaky, scores 0", cell: "some" },
  { label: "none correct", cell: "none" },
] as const;

/** Every case against every model, for the buggy, the clean or the decoy variant. Decoy shows once a run has it. */
export function CaseMatrix({ cases, models }: { cases: BenchCase[]; models: ModelResult[] }) {
  const [variant, setVariant] = useState<Variant>("buggy");
  const variants = (Object.keys(VARIANTS) as Variant[]).filter(
    (key) => key !== "decoy" || models.some((m) => m.decoysPassed),
  );
  // Modules grouped by track, dashboard first. With more than one track, each track opens with a heading.
  const tracks = tracksOf(cases);
  const modules = tracks.flatMap((track) => [...new Set(cases.filter((c) => trackOf(c) === track).map((c) => c.module))]);
  const opensTrack = new Map(tracks.map((track) => [modules.find((m) => cases.some((c) => c.module === m && trackOf(c) === track))!, track]));
  // Past a handful of columns, names run upright in narrow columns so none of them overlap.
  const upright = models.length > 8;
  // Cells scan in line by line, top to bottom, like the raster.
  const line = new Map(modules.flatMap((m) => cases.filter((c) => c.module === m)).map((c, i) => [c.id, i]));

  return (
    <div>
      <div className="mb-e2e-20 flex flex-wrap items-center justify-between gap-e2e-20">
        <Segmented
          label="Variant"
          value={variant}
          onChange={setVariant}
          options={variants.map((key) => ({ value: key, label: VARIANTS[key].label }))}
        />
        <ul className={`${META} flex flex-wrap gap-x-e2e-20 gap-y-e2e-4`}>
          {LEGEND.map((item) => (
            <li key={item.cell} className="flex items-center gap-e2e-8">
              <span className="size-2" style={{ background: `var(--cell-${item.cell})` }} />
              {item.label}
            </li>
          ))}
        </ul>
      </div>
      {models.length > 3 && (
        <p className={`${META} mb-e2e-8 sm:hidden`} aria-hidden>
          swipe for more models →
        </p>
      )}
      {/* The table scrolls across the whole page, so its cells run to the screen's edge instead of being cut
          at the content column. Its side padding is the page frame's (components/ui.ts, CONTAINER), plus
          the frame's own margin once the page is wider than its 1600px cap, so the table starts on the
          same edge as every other section. */}
      <StickyHead>
        <div className="relative left-1/2 w-[100cqw] -translate-x-1/2 overflow-x-auto px-e2e-legacy-2 [scrollbar-width:thin] md:px-[calc(var(--spacing-e2e-legacy-frame)+max(0px,(100cqw-1600px)/2))]">
          {/* A phone's case column is half as wide, so a few models show beside it before the table scrolls. */}
          <table
            className={`w-full table-fixed border-separate border-spacing-px ${
              upright
                ? "min-w-[calc(9rem+var(--models)*2.5rem)] sm:min-w-[calc(18rem+var(--models)*2.75rem)]"
                : "min-w-[calc(9rem+var(--models)*5rem)] sm:min-w-[880px]"
            }`}
            style={{ "--models": models.length } as React.CSSProperties}
          >
            <thead>
              <tr>
                <th className={`${PINNED} w-36 sm:w-72`} />
                {models.map((model) => (
                  <th
                    key={model.id}
                    className={`type-body-s px-e2e-4 pb-e2e-8 font-normal text-e2e-neutral-400 ${upright ? "align-bottom" : "align-top"}`}
                  >
                    <div className={`flex items-center gap-e2e-8 ${upright ? "flex-col" : "flex-col-reverse"}`}>
                      {upright ? (
                        <span className="origin-bottom rotate-[30deg]">
                          <span className="block rotate-180 whitespace-nowrap [writing-mode:vertical-rl]">
                            {model.name}
                          </span>
                        </span>
                      ) : (
                        <span>{model.name}</span>
                      )}
                      <LabIcon modelId={model.id} className="size-4 shrink-0" />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            {modules.map((module) => (
              <tbody key={module}>
                {tracks.length > 1 && opensTrack.has(module) && (
                  <tr>
                    <th colSpan={models.length + 1} className="pt-e2e-40 text-left font-normal">
                      <span className="type-body-m sticky left-0 inline-block text-e2e-blank">{TRACKS[opensTrack.get(module)!].heading}</span>
                    </th>
                  </tr>
                )}
                <tr>
                  {/* 12px shows between a label and its first case's name, which sits centred in a 32px row: the
                    label is a block with no padding under it, pulled 1px into the row below and drawn over that
                    row's pinned cell. The 28px above it are the room its old inline line box gave it. */}
                  <th colSpan={models.length + 1} className="pt-[28px] pb-0 text-left font-normal">
                    <span className={`${META} sticky left-0 z-20 -mb-px block w-fit`}>[ {module} ]</span>
                  </th>
                </tr>
                {cases
                  .filter((c) => c.module === module)
                  .map((c) => (
                    <tr key={c.id}>
                      {/* A case's title is a label, so it shows lowercase like the page's other labels; the data keeps its case. */}
                      <th
                        className={`${PINNED} type-body-s py-e2e-4 pr-e2e-8 text-left leading-snug font-normal text-e2e-neutral-300 lowercase sm:py-0 sm:pr-e2e-20`}
                      >
                        {c.title}
                      </th>
                      {models.map((model, column) => {
                        const tally = model.cases[c.id]?.[variant];
                        const delay = `${60 + (line.get(c.id) ?? 0) * 40 + column * 10}ms`;
                        if (!tally?.attempts)
                          return (
                            <td
                              key={model.id}
                              className="reveal-cell"
                              style={{ background: "var(--cell-empty)", "--d": delay } as React.CSSProperties}
                            />
                          );
                        const cell = cellKind(tally.correct / tally.attempts);
                        return (
                          <Hint
                            key={model.id}
                            content={`${model.name}: ${tally.correct} of ${tally.attempts} correct`}
                            render={
                              <td
                                className="reveal-cell h-8 text-center font-cassette-mono text-xs tabular-nums transition-colors"
                                style={
                                  {
                                    background: `var(--cell-${cell})`,
                                    color: `var(--cell-${cell}-text)`,
                                    "--d": delay,
                                  } as React.CSSProperties
                                }
                              />
                            }
                          >
                            {tally.correct}/{tally.attempts}
                          </Hint>
                        );
                      })}
                    </tr>
                  ))}
              </tbody>
            ))}
          </table>
        </div>
      </StickyHead>
    </div>
  );
}

/** Pass when every attempt was right, Fail when none was. In between is flaky, which scores the same as Fail. */
function cellKind(share: number) {
  if (share === 1) return "full";
  return share === 0 ? "none" : "some";
}
