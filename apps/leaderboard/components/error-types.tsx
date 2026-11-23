import { percent, seriesColors, type ModelResult } from "@/lib/leaderboard";
import { Hint, InfoTip } from "./hint";
import { LabIcon } from "./lab-icon";
import { META } from "./ui";

const KINDS = [
  { key: "falsePass", label: "missed bug", hint: "Buggy run, final assert passed", color: "bg-e2e-fail" },
  { key: "falseFail", label: "false alarm", hint: "Clean run, final assert failed", color: "bg-e2e-blue-500" },
  {
    key: "unsupported",
    label: "skipped steps",
    hint: "Right verdict, but the agent didn't do the required steps",
    color: "bg-e2e-blue-200",
  },
  {
    key: "noVerdict",
    label: "no verdict",
    hint: "Got lost, crashed or timed out before giving a verdict",
    color: "bg-e2e-neutral-600",
  },
] as const;

/** Share of all attempts that went wrong, split by why. */
export function ErrorTypes({ models }: { models: ModelResult[] }) {
  const colors = seriesColors(models);
  const max = Math.max(...models.map((m) => wrong(m) / m.attempts.total));
  return (
    <div>
      <ul className={`${META} mb-e2e-20 flex flex-wrap gap-x-e2e-20 gap-y-e2e-4`}>
        {KINDS.map((kind) => (
          <li key={kind.key} className="flex items-center gap-e2e-8">
            <span className={`size-2 ${kind.color}`} />
            <InfoTip content={kind.hint}>{kind.label}</InfoTip>
          </li>
        ))}
      </ul>
      <div className="border-t border-e2e-neutral-800">
        {models.map((model, i) => (
          <div
            key={model.id}
            style={{ "--d": `${i * 70}ms` } as React.CSSProperties}
            className="reveal-row grid grid-cols-[8rem_1fr_3.5rem] items-center gap-e2e-20 border-b border-e2e-neutral-800 py-e2e-8 sm:grid-cols-[12rem_1fr_4rem]"
          >
            <div className="type-body-s flex min-w-0 items-center gap-e2e-8">
              <LabIcon modelId={model.id} className="size-4" style={{ color: colors.get(model.id) }} />
              <span className="truncate">{model.name}</span>
            </div>
            <div
              className="reveal-grow flex h-5 gap-px"
              style={
                {
                  width: `${(wrong(model) / model.attempts.total / max) * 100}%`,
                  "--d": `${200 + i * 70}ms`,
                } as React.CSSProperties
              }
            >
              {KINDS.map((kind) => {
                const count = model.errors[kind.key];
                if (!count) return null;
                return (
                  <Hint
                    key={kind.key}
                    content={`${kind.label}: ${count} of ${model.attempts.total} attempts`}
                    render={<div className={kind.color} style={{ flexGrow: count }} />}
                  />
                );
              })}
            </div>
            <div className="type-body-s text-right text-e2e-neutral-400">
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
  return e.falsePass + e.falseFail + e.unsupported + e.noVerdict;
}
