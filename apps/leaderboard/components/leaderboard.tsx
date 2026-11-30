"use client";

import { useState } from "react";
import { families, familyKey, rankedOn, seriesStyle, TRACKS, X_METRICS, type ModelResult, type Track, type XMetric } from "@/lib/leaderboard";
import { LeaderboardTable } from "./leaderboard-table";
import { ScoreChart } from "./score-chart";
import { Segmented } from "./segmented";
import { META } from "./ui";
import { hoverOnly } from "./use-media";

/**
 * The chart and the table share the track they rank on, the x metric and the highlighted model. The tracks are
 * ranked apart, never pooled; the switch shows only when some row has results on the real-world track.
 */
export function Leaderboard({ models: all }: { models: ModelResult[] }) {
  const [track, setTrack] = useState<Track>("dashboard");
  const [metric, setMetric] = useState<XMetric>("costUsd");
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const tracks: Track[] = all.some((m) => m.tracks?.["real-world"]) ? ["dashboard", "real-world"] : ["dashboard"];
  const models = rankedOn(all, track);

  return (
    <div aria-label="Leaderboard" className="flex flex-col gap-e2e-40">
      {/* No panel around the chart: it sits on the page, as wide as the section. */}
      <figure>
        <div className="mb-e2e-20 flex flex-wrap items-center justify-between gap-e2e-20">
          <div className="flex flex-wrap items-center gap-e2e-20">
            {tracks.length > 1 && (
              <Segmented
                label="Rank on"
                value={track}
                // The highlighted model may have no row on the other track, so a switch lets go of it.
                onChange={(next) => {
                  setTrack(next);
                  setHighlighted(null);
                }}
                options={tracks.map((t) => ({ value: t, label: TRACKS[t].label }))}
              />
            )}
            <MetricToggle value={metric} onChange={setMetric} />
          </div>
          <ul className="flex flex-wrap items-center gap-x-e2e-20 gap-y-e2e-4 text-e2e-neutral-500">
            {families(models, all).map((family) => {
              const style = seriesStyle(family.series);
              const best = family.models.reduce((a, b) => (b.score.value > a.score.value ? b : a));
              const active = highlighted !== null && familyKey(models.find((m) => m.id === highlighted)!) === family.key;
              return (
                <li
                  key={family.key}
                  {...hoverOnly(
                    () => setHighlighted(best.id),
                    () => setHighlighted(null),
                  )}
                  // On touch, tapping a name picks the model's best point, and tapping it again lets go.
                  onPointerDown={(event) => {
                    if (event.pointerType !== "mouse") setHighlighted(active ? null : best.id);
                  }}
                  className={`type-body-s flex cursor-default items-center gap-e2e-8 transition-colors ${active ? "text-e2e-blank" : ""}`}
                >
                  <svg width="18" height="8" aria-hidden>
                    <line x1="0" x2="18" y1="4" y2="4" strokeWidth="2" strokeDasharray={style.dash} style={{ stroke: style.color }} />
                    <rect x="5" y="0" width="8" height="8" style={{ fill: style.color }} />
                  </svg>
                  {family.name}
                </li>
              );
            })}
            <li className={`${META} flex items-center gap-e2e-8`}>
              <svg width="18" height="4" aria-hidden className="text-e2e-neutral-500">
                <line x1="1" x2="17" y1="2" y2="2" stroke="currentColor" strokeWidth="2" strokeDasharray="2 4" />
              </svg>
              best value
            </li>
          </ul>
        </div>
        <ScoreChart models={models} all={all} metric={metric} highlighted={highlighted} onHighlight={setHighlighted} />
      </figure>
      <LeaderboardTable
        models={models}
        onMetricChange={setMetric}
        highlighted={highlighted}
        onHighlight={setHighlighted}
      />
    </div>
  );
}

function MetricToggle({ value, onChange }: { value: XMetric; onChange: (metric: XMetric) => void }) {
  return (
    <Segmented
      label="Compare score with"
      value={value}
      onChange={onChange}
      options={(Object.keys(X_METRICS) as XMetric[]).map((key) => ({ value: key, label: X_METRICS[key].label }))}
    />
  );
}
