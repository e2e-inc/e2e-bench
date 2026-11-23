"use client";

import { createContext, useContext, useState } from "react";
import { bestPerModel, type ModelResult } from "@/lib/leaderboard";
import { Segmented } from "./segmented";

type Efforts = "best" | "all";

const EffortsContext = createContext<[Efforts, (value: Efforts) => void]>(["best", () => {}]);

/**
 * Whether the page lists each model once, at its best reasoning effort, or every model at every
 * effort. Every section shares the choice, so switching it in one switches it in all.
 */
export function EffortsProvider({ children }: { children: React.ReactNode }) {
  const state = useState<Efforts>("best");
  return <EffortsContext value={state}>{children}</EffortsContext>;
}

/** The rows to show: one per model, or all of them. */
export function useShownModels(models: ModelResult[]) {
  const [efforts] = useContext(EffortsContext);
  return efforts === "best" ? bestPerModel(models) : models;
}

export function EffortsToggle() {
  const [efforts, setEfforts] = useContext(EffortsContext);
  return (
    <Segmented
      label="Reasoning efforts"
      value={efforts}
      onChange={setEfforts}
      options={[
        { value: "best", label: "best effort" },
        { value: "all", label: "all efforts" },
      ]}
    />
  );
}
