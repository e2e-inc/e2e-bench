import { families, familyKey, formatMetric, percent, seriesStyle, X_METRICS, type ModelResult, type XMetric } from "@/lib/leaderboard";
import { LabIcon } from "./lab-icon";

export const CARD_WIDTH = 300;

/**
 * Everything about one leaderboard row at a glance: the model and its reasoning effort, the score
 * with its interval and the two rates behind it, and each per-attempt metric with a bar and a rank
 * against every other row. Bars are in the model's series colour; lower is better for the metrics.
 * `bare` drops the card's own frame and width, for a surface that brings its own, such as the drawer.
 */
export function ModelCard({
  model,
  models,
  all,
  bare = false,
}: {
  model: ModelResult;
  models: ModelResult[];
  all?: ModelResult[];
  bare?: boolean;
}) {
  const family = families(models, all).find((f) => f.key === familyKey(model));
  const color = seriesStyle(family?.series ?? 0).color;
  const rank = models.findIndex((m) => m.id === model.id) + 1;
  const effort = model.reasoningEffort === "default" ? "default reasoning effort" : `${model.reasoningEffort} reasoning effort`;

  return (
    <div
      className={bare ? "" : "border border-e2e-neutral-700 bg-e2e-terminal p-e2e-20"}
      style={bare ? undefined : { width: CARD_WIDTH }}
    >
      <div className="flex items-center justify-between gap-e2e-20">
        <div className="type-body-m flex min-w-0 items-center gap-e2e-8">
          <LabIcon modelId={model.id} className="size-4" />
          <span className="truncate">{family?.name ?? model.name}</span>
        </div>
        <span className={`type-caption shrink-0 ${rank === 1 ? "text-e2e-pass" : "text-e2e-neutral-500"}`}>
          #{String(rank).padStart(2, "0")} of {models.length}
        </span>
      </div>
      <div className="type-caption mt-e2e-8 flex items-center gap-e2e-8 text-e2e-neutral-400">
        <span className="size-2 shrink-0" style={{ background: color }} />
        {effort}
      </div>

      <div className="mt-e2e-20 flex items-end justify-between gap-e2e-20 border-t border-e2e-neutral-800 pt-e2e-20">
        <span className="type-h5">{percent(model.score.value)}</span>
        <span className="type-caption text-right text-e2e-neutral-500">
          score
          <br />
          95%: {Math.round(model.score.ci95[0] * 100)}–{percent(model.score.ci95[1], 0)}
        </span>
      </div>
      <dl className="mt-e2e-8 flex flex-col gap-e2e-4">
        <Rate label="bugs caught" value={model.bugsCaught.value} color={color} />
        <Rate label="clean passed" value={model.cleanPassed.value} color={color} />
        {model.decoysPassed && <Rate label="decoys passed" value={model.decoysPassed.value} color={color} />}
      </dl>

      <div className="mt-e2e-20 flex items-baseline justify-between border-t border-e2e-neutral-800 pt-e2e-20">
        <span className="type-caption text-e2e-neutral-400">per attempt</span>
        <span className="type-caption text-e2e-neutral-500">rank, lowest first</span>
      </div>
      <dl className="mt-e2e-8 flex flex-col gap-e2e-4">
        {(Object.keys(X_METRICS) as XMetric[]).map((metric) => (
          <Metric key={metric} metric={metric} model={model} models={models} color={color} />
        ))}
      </dl>
      <p className="type-caption mt-e2e-20 text-e2e-neutral-500">{model.attempts.total} attempts</p>
    </div>
  );
}

function Rate({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr_3.5rem] items-center gap-e2e-8">
      <dt className="type-body-s text-e2e-neutral-400">{label}</dt>
      <dd className="h-1 bg-e2e-neutral-800">
        <div className="h-full" style={{ width: percent(value), background: color }} />
      </dd>
      <dd className="type-body-s text-right">{percent(value, 0)}</dd>
    </div>
  );
}

function Metric({ metric, model, models, color }: { metric: XMetric; model: ModelResult; models: ModelResult[]; color: string }) {
  const value = model.perAttempt[metric];
  const max = Math.max(...models.map((m) => m.perAttempt[metric]));
  // Ties share a rank: one more than the number of rows strictly better.
  const rank = models.filter((m) => m.perAttempt[metric] < value).length + 1;
  return (
    <div className="grid grid-cols-[3.5rem_4rem_1fr_2.5rem] items-center gap-e2e-8">
      <dt className="type-body-s text-e2e-neutral-400">{X_METRICS[metric].label.toLowerCase()}</dt>
      <dd className="type-body-s text-right">{formatMetric(metric, value)}</dd>
      <dd className="h-1 bg-e2e-neutral-800">
        <div className="h-full" style={{ width: `${(value / max) * 100}%`, background: color }} />
      </dd>
      <dd className={`type-caption text-right ${rank === 1 ? "text-e2e-pass" : "text-e2e-neutral-500"}`}>#{rank}</dd>
    </div>
  );
}
