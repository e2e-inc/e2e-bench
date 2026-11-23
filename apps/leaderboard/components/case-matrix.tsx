"use client";

import { useState } from "react";
import type { BenchCase, ModelResult } from "@/lib/leaderboard";
import { EffortsToggle, useShownModels } from "./efforts";
import { Hint } from "./hint";
import { Segmented } from "./segmented";
import { META } from "./ui";
import { LabIcon } from "./lab-icon";

const VARIANTS = {
  buggy: { label: "buggy runs" },
  clean: { label: "clean runs" },
  decoy: { label: "decoy runs" },
} as const;

type Variant = keyof typeof VARIANTS;

const LEGEND = [
  { label: "all correct", cell: "full" },
  { label: "half or more", cell: "most" },
  { label: "under half", cell: "some" },
  { label: "none correct", cell: "none" },
] as const;

/** Every case against every model, for the buggy, the clean or the decoy variant. Decoy shows once a run has it. */
export function CaseMatrix({ cases, models: all }: { cases: BenchCase[]; models: ModelResult[] }) {
  const models = useShownModels(all);
  const [variant, setVariant] = useState<Variant>("buggy");
  const variants = (Object.keys(VARIANTS) as Variant[]).filter((key) => key !== "decoy" || models.some((m) => m.decoysPassed));
  const modules = [...new Set(cases.map((c) => c.module))];
  // Cells scan in line by line, top to bottom, like the raster.
  const line = new Map(modules.flatMap((m) => cases.filter((c) => c.module === m)).map((c, i) => [c.id, i]));

  return (
    <div>
      <div className="mb-e2e-20 flex flex-wrap items-center justify-between gap-e2e-20">
        <div className="flex flex-wrap items-center gap-e2e-8">
          <Segmented
            label="Variant"
            value={variant}
            onChange={setVariant}
            options={variants.map((key) => ({ value: key, label: VARIANTS[key].label }))}
          />
          <EffortsToggle />
        </div>
        <ul className={`${META} flex flex-wrap gap-x-e2e-20 gap-y-e2e-4`}>
          {LEGEND.map((item) => (
            <li key={item.cell} className="flex items-center gap-e2e-8">
              <span className="size-2" style={{ background: `var(--cell-${item.cell})` }} />
              {item.label}
            </li>
          ))}
        </ul>
      </div>
      <div className="overflow-x-auto [scrollbar-width:thin]">
        <table className="w-full min-w-[880px] table-fixed border-separate border-spacing-px">
          <thead>
            <tr>
              <th className="w-72" />
              {models.map((model) => (
                <th
                  key={model.id}
                  className="type-body-s px-e2e-4 pb-e2e-8 align-top font-normal text-e2e-neutral-400"
                >
                  <LabIcon modelId={model.id} className="mx-auto mb-e2e-8 size-4" />
                  {model.name}
                </th>
              ))}
            </tr>
          </thead>
          {modules.map((module) => (
            <tbody key={module}>
              <tr>
                <th colSpan={models.length + 1} className="pt-e2e-20 pb-e2e-8 text-left font-normal">
                  <span className={META}>[ {module} ]</span>
                </th>
              </tr>
              {cases
                .filter((c) => c.module === module)
                .map((c) => (
                  <tr key={c.id}>
                    <th className="type-body-s pr-e2e-20 text-left font-normal text-e2e-neutral-300">{c.title}</th>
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
    </div>
  );
}

/** Pass when every attempt was right, Fail when none was, and two steps in between. */
function cellKind(share: number) {
  if (share === 1) return "full";
  if (share === 0) return "none";
  return share >= 0.5 ? "most" : "some";
}
