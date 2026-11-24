"use client";

import { useState } from "react";
import { percent, type ModelResult, type SideTracking as Tracking, type Spread } from "@/lib/leaderboard";
import { InfoTip } from "./hint";
import { Segmented } from "./segmented";
import { Select } from "./select";
import { META } from "./ui";
import { LabIcon } from "./lab-icon";

const GROUPS = [
  { key: "all", label: "all" },
  { key: "correct", label: "correct" },
  { key: "incorrect", label: "incorrect" },
] as const;
type Group = (typeof GROUPS)[number]["key"];

const COLUMNS: { label: string; hint: string; cell: (t: Tracking) => React.ReactNode }[] = [
  {
    label: "went off-path",
    hint: "Attempts where the agent visited a page outside the test's allowed path.",
    cell: (t) => percent(t.offPathShare, 0),
  },
  { label: "off-path pages", hint: "Distinct off-path pages per attempt", cell: (t) => <Median spread={t.offPathPages} /> },
  {
    label: "extra actions",
    hint: "Extra actions compared with a scripted run. Negative means fewer.",
    cell: (t) => <Median spread={t.extraActions} signed />,
  },
  {
    label: "extra calls",
    hint: "Extra model calls compared with a scripted run. Negative means fewer.",
    cell: (t) => <Median spread={t.extraModelCalls} signed />,
  },
  {
    label: "reasoning tokens",
    hint: "Reasoning tokens per attempt",
    cell: (t) => (t.tokens.reasoning ? <Median spread={t.tokens.reasoning} format={tokens} /> : "–"),
  },
];

const CELL = "type-body-m py-e2e-8 pl-e2e-20 text-right whitespace-nowrap";

/** How far each model wandered from the path the cases need. Rows follow the leaderboard's order. */
export function SideTracking({ models }: { models: ModelResult[] }) {
  const [group, setGroup] = useState<Group>("all");
  // Phones show one measure at a time, for every model.
  const [measure, setMeasure] = useState(COLUMNS[0].label);
  const column = COLUMNS.find((col) => col.label === measure) ?? COLUMNS[0];
  const rows = models.filter((m) => m.sideTracking);

  return (
    <div>
      <div className="mb-e2e-20 flex flex-wrap items-center justify-between gap-e2e-20">
        <Segmented
          label="Attempts"
          value={group}
          onChange={setGroup}
          options={GROUPS.map((g) => ({ value: g.key, label: g.label }))}
        />
        <p className={`${META} hidden lg:block`}>median · p90 below</p>
      </div>
      <div className="lg:hidden">
        <div className="mb-e2e-8 flex flex-wrap items-center justify-between gap-e2e-8">
          <Select
            label="measure"
            value={measure}
            onChange={setMeasure}
            options={COLUMNS.map((col) => ({ value: col.label, label: col.label }))}
          />
          {/* The first measure is a share of attempts; the rest are spreads. */}
          {column !== COLUMNS[0] && <p className={META}>median · p90 below</p>}
        </div>
        <p className="type-body-s mb-e2e-20 text-pretty text-e2e-neutral-400">{column.hint}</p>
        <ul className="border-t border-e2e-neutral-700">
          {rows.map((model, i) => {
            const tracking = model.sideTracking?.[group];
            return (
              <li
                key={model.id}
                className="reveal-row grid grid-cols-[1fr_auto] items-center gap-e2e-20 border-b border-e2e-neutral-800 py-e2e-8"
                style={{ "--d": `${Math.min(i, 12) * 25}ms` } as React.CSSProperties}
              >
                <div className="min-w-0">
                  <div className="type-body-s flex items-center gap-e2e-8">
                    <LabIcon modelId={model.id} className="size-4 shrink-0 text-e2e-blank" />
                    <span className="truncate">{model.name}</span>
                  </div>
                  <div className="type-caption mt-e2e-4 pl-6 text-e2e-neutral-500">{tracking?.attempts ?? 0} attempts</div>
                </div>
                <div className="type-body-m text-right whitespace-nowrap text-e2e-neutral-300">
                  {tracking ? column.cell(tracking) : "–"}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="hidden overflow-x-auto [scrollbar-width:thin] lg:block">
        <table className="w-full min-w-[720px] border-collapse">
          <thead>
            <tr className="border-b border-e2e-neutral-700 text-left">
              <th className="type-caption py-e2e-8 pr-e2e-20 font-normal whitespace-nowrap text-e2e-neutral-500">model</th>
              <th className="type-caption py-e2e-8 pl-e2e-20 text-right font-normal whitespace-nowrap text-e2e-neutral-500">attempts</th>
              {COLUMNS.map((col) => (
                <th key={col.label} className="type-caption py-e2e-8 pl-e2e-20 text-right font-normal whitespace-nowrap text-e2e-neutral-500">
                  <InfoTip content={col.hint}>{col.label}</InfoTip>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((model, i) => {
              const tracking = model.sideTracking?.[group];
              return (
                <tr
                  key={model.id}
                  className="reveal-row border-b border-e2e-neutral-800"
                  style={{ "--d": `${i * 25}ms` } as React.CSSProperties}
                >
                  <td className="type-body-m py-e2e-8 pr-e2e-20 whitespace-nowrap">
                    <span className="flex items-center gap-e2e-8">
                      <LabIcon modelId={model.id} className="size-4 text-e2e-blank" />
                      {model.name}
                    </span>
                  </td>
                  <td className={`${CELL} text-e2e-neutral-500`}>{tracking?.attempts ?? 0}</td>
                  {COLUMNS.map((col) => (
                    <td key={col.label} className={`${CELL} text-e2e-neutral-300`}>
                      {tracking ? col.cell(tracking) : "–"}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Median({ spread, signed, format = String }: { spread: Spread; signed?: boolean; format?: (v: number) => string }) {
  const show = (v: number) => (signed && v > 0 ? `+${format(v)}` : format(v));
  return (
    <>
      <div>{show(spread.median)}</div>
      <div className="type-caption text-e2e-neutral-500">p90 {show(spread.p90)}</div>
    </>
  );
}

function tokens(value: number) {
  return value >= 1000 ? `${Math.round(value / 1000)}k` : String(Math.round(value));
}
