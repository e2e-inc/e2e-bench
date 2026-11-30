import { CaseMatrix } from "@/components/case-matrix";
import { Command } from "@/components/command";
import { SandboxCredit } from "@/components/e2b-logo";
import { ErrorLegend, ErrorTypes } from "@/components/error-types";
import { ScoreField } from "@/components/field";
import { HintProvider } from "@/components/hint";
import { Leaderboard } from "@/components/leaderboard";
import { Method } from "@/components/method";
import { MotionRoot } from "@/components/motion-root";
import { SideTracking } from "@/components/side-tracking";
import { Curtain } from "@/components/site/curtain";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { MotionContent } from "@/components/site/motion";
import { CONTAINER, EYEBROW, LABELLED, META } from "@/components/ui";
import { rankedOn, rankingsOf } from "@/lib/leaderboard";
import { loadLeaderboard } from "@/lib/load";

export default async function Home() {
  const board = await loadLeaderboard();
  // The hero, the errors and the case matrix follow the headline ranking: both tracks joined when there are two.
  const headline = rankingsOf(board.models)[0];
  const ranked = rankedOn(board.models, headline);
  return (
    <>
      <MotionRoot />
      <SiteHeader />

      <HintProvider>
        <main className="@container overflow-x-clip">
          <section>
            <div data-reveal data-in className={`${CONTAINER} pt-e2e-80`}>
              {/* The heading on the left, and from lg its description and credit on the right, resting on
                  the heading's last line, as e2e.com's section headings do. Below lg they stack. */}
              <div className="flex flex-col gap-e2e-40 lg:flex-row lg:items-end lg:justify-between">
                {/* The heading keeps its two lines; the description gives way when the row is tight. */}
                <div className="lg:shrink-0">
                  <p className={`${EYEBROW} e2e-label-reveal`}>[ e2e bench · {board.version} ]</p>
                  <h1 className="type-h1 e2e-lines-reveal mt-e2e-20 max-w-[16ch] text-balance">
                    <span>a benchmark for</span>
                    <span>agentic testing.</span>
                  </h1>
                </div>
                <div className="max-w-[640px] lg:max-w-[440px] lg:min-w-0">
                  <p
                    className="type-body-l e2e-fade-up text-pretty text-e2e-neutral-400"
                    style={{ "--d": "100ms" } as React.CSSProperties}
                  >
                    we evaluate models on browser tests with and without bugs, measuring accuracy, cost, and speed.
                  </p>
                  <div className="e2e-fade-up mt-e2e-20" style={{ "--d": "140ms" } as React.CSSProperties}>
                    <SandboxCredit />
                  </div>
                </div>
              </div>

              {board.sample && (
                <div
                  role="note"
                  className="e2e-fade-up mt-e2e-40 flex flex-col gap-e2e-8 border border-e2e-neutral-700 p-e2e-20 sm:flex-row sm:gap-e2e-20"
                >
                  <p className="type-caption shrink-0 text-e2e-blue-300">[ sample data ]</p>
                  <p className="type-body-s text-e2e-neutral-400">
                    sample data for preview only. benchmark results will follow after the pilot.
                  </p>
                </div>
              )}
            </div>
            {headline === "combined" && (
              <p className={`${CONTAINER} ${META} mt-e2e-40`}>score on both tracks, synthetic and real-world, weighted equally</p>
            )}
            <ScoreField models={ranked} className={`${headline === "combined" ? "mt-e2e-20" : "mt-e2e-40"} h-[420px]`} />
          </section>

          <Section
            id="results"
            eyebrow="results"
            title="model performance"
          >
            <Leaderboard models={board.models} />
          </Section>

          <Section
            eyebrow="mistakes"
            title="errors by type"
            // Inset like the rows, so the legend starts where the bars do.
            aside={<ErrorLegend className="lg:pl-e2e-20" />}
          >
            <ErrorTypes models={ranked} />
          </Section>

          {board.models.some((m) => m.sideTracking) && (
            <Section
              eyebrow="side-tracking"
              title="agent efficiency"
            >
              <SideTracking models={board.models} />
            </Section>
          )}

          <Section
            id="cases"
            eyebrow="cases"
            title="results by test case"
          >
            <CaseMatrix cases={board.cases} models={ranked} />
          </Section>

          <Method board={board} />

          {/* e2e.com's closing: the raster curtain comes down the black page onto the Pipeline
              blue this section and the footer stand on. The top padding clears the curtain's
              resting band. The last 2px are Pipeline under the layer too, so no black shows
              where the section meets the footer on a fractional pixel. */}
          <section
            aria-label="try e2e"
            data-curtain
            className="relative isolate overflow-hidden bg-linear-to-t from-e2e-pipeline from-[2px] to-e2e-terminal to-[2px]"
          >
            <div data-curtain-layer className="absolute inset-0 -z-10 bg-e2e-pipeline" />
            <Curtain className="absolute inset-0 -z-10" />
            <div data-reveal className={`${CONTAINER} flex flex-col items-end pt-[256px] pb-e2e-legacy-12`}>
              <div className="flex w-full flex-col gap-e2e-legacy-4 md:flex-row md:items-end md:justify-between">
                <div>
                  <p className={`${EYEBROW} e2e-label-reveal`}>[ try e2e ]</p>
                  <h2 className="type-h2 e2e-lines-reveal mt-e2e-8">
                    <span>test your app</span>
                    <span>with e2e.</span>
                  </h2>
                </div>
                <p
                  className="type-body-l e2e-fade-up max-w-[440px] text-pretty text-e2e-neutral-300"
                  style={{ "--d": "80ms" } as React.CSSProperties}
                >
                  write tests in plain english. run them in a real browser with the agent behind this benchmark.
                </p>
              </div>
              <MotionContent>
                <div
                  className="e2e-fade-up mt-e2e-40 flex flex-wrap items-center justify-end gap-e2e-legacy-2"
                  style={{ "--d": "120ms" } as React.CSSProperties}
                >
                  <Command command="npx e2e init" />
                  <a href="https://e2e.com/docs" className="e2e-button e2e-button-outline border-e2e-blank max-sm:w-full">
                    <span data-glitch-text>read the docs</span>
                  </a>
                </div>
              </MotionContent>
            </div>
          </section>
        </main>
      </HintProvider>

      <SiteFooter />
    </>
  );
}

function Section({
  id,
  eyebrow,
  title,
  aside,
  children,
}: {
  id?: string;
  eyebrow: string;
  title: string;
  /** Sits beside the heading from lg, over the chart's plot (LABELLED), such as a legend; under it below lg. */
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-12">
      <div className={`${CONTAINER} py-e2e-80 md:py-e2e-120`}>
        <div data-reveal className={`mb-e2e-40 ${aside ? `${LABELLED} lg:items-end` : ""}`}>
          <div>
            <p className={`${EYEBROW} e2e-label-reveal`}>[ {eyebrow} ]</p>
            <h2 className="type-h2 e2e-lines-reveal mt-e2e-8">
              <span>{title}</span>
            </h2>
          </div>
          {/* The padding centres a caption on the heading's line. */}
          {aside ? <div className="mt-e2e-20 lg:mt-0 lg:pb-e2e-20">{aside}</div> : null}
        </div>
        <div data-reveal>{children}</div>
      </div>
    </section>
  );
}
