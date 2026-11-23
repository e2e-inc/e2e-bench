"use client";

import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { SEGMENTS, segment } from "./ui";

/**
 * A segmented control: one option pressed at a time, with arrow keys moving between them. Built on
 * Base UI's toggle group; pressing the current option again keeps it.
 */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <ToggleGroup
      aria-label={label}
      value={[value]}
      onValueChange={(next) => {
        if (next[0]) onChange(next[0] as T);
      }}
      className={SEGMENTS}
    >
      {options.map((option) => (
        <Toggle key={option.value} value={option.value} className={(state) => segment(state.pressed)}>
          {option.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
