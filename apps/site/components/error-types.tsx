import { percent, type ModelResult } from "@/lib/leaderboard";

const KINDS = [
  { key: "missedBug", label: "Missed bug", hint: "Buggy run, final assert passed", color: "#ef4444" },
  { key: "falseAlarm", label: "False alarm", hint: "Clean run, final assert failed", color: "#f59e0b" },
  {
    key: "skippedSteps",
    label: "Skipped steps",
    hint: "Right verdict, but the agent didn't do the required steps",
    color: "#8b5cf6",
  },
  { key: "noVerdict", label: "No verdict", hint: "Crashed or timed out before the final assert", color: "#71717a" },
] as const;

/** Share of all attempts that went wrong, split by why. */
export function ErrorTypes({ models }: { models: ModelResult[] }) {
  const max = Math.max(...models.map((m) => wrong(m) / m.attempts.total));
  return (
    <div>
      <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-zinc-500">
        {KINDS.map((kind) => (
          <li key={kind.key} className="flex items-center gap-1.5" title={kind.hint}>
            <span className="size-2.5 rounded-sm" style={{ background: kind.color }} />
            {kind.label}
          </li>
        ))}
      </ul>
      <div className="space-y-2">
        {models.map((model) => (
          <div
            key={model.id}
            className="grid grid-cols-[9rem_1fr_3.5rem] items-center gap-3 text-sm sm:grid-cols-[11rem_1fr_3.5rem]"
          >
            <div className="truncate">{model.name}</div>
            <div
              className="flex h-4 overflow-hidden rounded"
              style={{ width: `${(wrong(model) / model.attempts.total / max) * 100}%` }}
            >
              {KINDS.map((kind) => {
                const count = model.errors[kind.key];
                if (!count) return null;
                return (
                  <div
                    key={kind.key}
                    title={`${kind.label}: ${count} of ${model.attempts.total} attempts`}
                    style={{ flexGrow: count, background: kind.color }}
                  />
                );
              })}
            </div>
            <div className="text-right text-zinc-500 tabular-nums">
              {percent(wrong(model) / model.attempts.total, 0)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function wrong(model: ModelResult) {
  const e = model.errors;
  return e.missedBug + e.falseAlarm + e.skippedSteps + e.noVerdict;
}
