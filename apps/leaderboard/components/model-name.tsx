import type { ModelResult } from "@/lib/leaderboard";

/** A model's name with its reasoning effort set back, so the model reads first and the effort second. */
export function ModelName({ model }: { model: ModelResult }) {
  const effort = ` (${model.reasoningEffort})`;
  if (!model.name.endsWith(effort)) return model.name;
  return (
    <>
      {model.name.slice(0, -effort.length)}
      <span className="text-e2e-neutral-500">{effort}</span>
    </>
  );
}

/** A model's name without its reasoning effort, and the effort as its own caption, for a narrow column. */
export const shortName = (model: ModelResult) => model.name.replace(` (${model.reasoningEffort})`, "");
export const effortLabel = (model: ModelResult) =>
  model.reasoningEffort === "default" ? "default effort" : `${model.reasoningEffort} effort`;
