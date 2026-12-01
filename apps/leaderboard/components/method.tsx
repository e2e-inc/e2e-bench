import { withBase } from "@/lib/base-path";
import type { Leaderboard } from "@/lib/leaderboard";
import { E2BLogo } from "./e2b-logo";
import { MotionContent } from "./site/motion";
import { DottedIcon, type DottedIconName } from "./site/primitives";
import { CONTAINER, EYEBROW, META } from "./ui";

const RULE = "border-e2e-neutral-800";

/**
 * How the benchmark is run and scored, set as a document: the heading with the data button
 * beside it, the method as a two-column list (an icon, then each group's name running into its
 * statements), and under a last rule the run's configuration as labels and values.
 */
export function Method({ board }: { board: Leaderboard }) {
  const { setup } = board;
  const decoys = board.models.some((m) => m.decoysPassed);
  const realWorld = board.cases.filter((c) => c.track === "real-world").length;
  const generated = new Date(board.generatedAt)
    .toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })
    .toLowerCase();

  // In reading order, which a phone's single column keeps. `place` is each group's cell in the two
  // columns from md: scope over scoring on the left, correctness over test conditions on the right.
  const groups: { title: string; icon: DottedIconName; place: string; statements: string[] }[] = [
    {
      title: "scope & limitations",
      icon: "crosshair",
      place: "md:order-1",
      statements: realWorld
        ? [
            `this pilot covers ${board.cases.length} supplied tasks in two tracks: ${board.cases.length - realWorld} in one synthetic dashboard with planted bugs, and ${realWorld} on real bugs fixed upstream in open-source web apps, each run at the release with the bug and the release with its fix. the headline joins the two tracks, each weighing half, and each track is also ranked on its own. it does not measure general browser-testing ability or autonomous bug discovery. authentication, permissions, uploads and downloads are covered separately and do not contribute to this score.`,
            "dashboard cases were refined after inspecting model results, so they are a development set. real-world cases were admitted before any model ran them, and leave the set only for a defect a check without a model can show.",
          ]
        : [
            `this pilot covers ${board.cases.length} supplied tasks in one synthetic dashboard. it does not measure general browser-testing ability or autonomous bug discovery. authentication, permissions, uploads and downloads are covered separately and do not contribute to this score.`,
            "pilot cases were refined after inspecting model results; this is a development set, not a held-out evaluation.",
          ],
    },
    {
      title: "test conditions",
      icon: "flask",
      place: "md:order-4",
      statements: [
        "each test runs with and without a known bug. the agent receives the same instructions for both.",
        ...(decoys
          ? ["each test also runs with a decoy: something on screen that looks wrong but isn't what the test checks."]
          : []),
      ],
    },
    {
      title: "correctness & reliability",
      icon: "check",
      place: "md:order-2",
      statements: [
        "a correct result requires completing the test's steps and reporting the expected pass or fail.",
        `a test version counts only when all ${setup.attemptsPerVariant} attempts are correct. a flaky agent scores nothing for it. infrastructure failures are rerun, model failures are not.`,
      ],
    },
    {
      title: "scoring",
      icon: "hash",
      place: "md:order-3",
      statements: [
        decoys
          ? "the score averages the bug detection rate and the correct pass rate on clean and decoy tests, weighted equally."
          : "the score averages the bug detection rate and the correct pass rate on clean tests, weighted equally.",
      ],
    },
  ];

  const configuration: { label: string; value: React.ReactNode }[] = [
    { label: "cases", value: `${board.cases.length}, with and without bugs${decoys ? ", and with decoys" : ""}` },
    { label: "attempts", value: `${setup.attemptsPerVariant} per case version and model, each in a fresh sandbox` },
    {
      label: "sandbox",
      value: (
        <>
          {setup.sandbox.cpu} cpu cores, {setup.sandbox.memoryGiB} GiB memory, {setup.sandbox.diskGiB} GiB disk, on{" "}
          <a
            href="https://e2b.dev"
            target="_blank"
            rel="noopener"
            className="inline-flex translate-y-[0.1em] text-e2e-neutral-300 transition-colors hover:text-e2e-blank"
          >
            <E2BLogo className="h-[0.85em] w-auto" />
          </a>
        </>
      ),
    },
    { label: "agent", value: `e2e ${setup.e2eVersion}, models through ${setup.gateway}` },
    { label: "app", value: <span className="type-code-s break-all">{setup.appCommit}</span> },
    { label: "updated", value: generated },
  ];

  return (
    <section id="method" className="scroll-mt-12">
      <div className={`${CONTAINER} py-e2e-80 md:py-e2e-120`}>
        {/* The data button sits at the frame's other edge, its foot level with the heading's. */}
        <div data-reveal className="flex flex-wrap items-end justify-between gap-x-e2e-40 gap-y-e2e-20">
          <div>
            <p className={`${EYEBROW} e2e-label-reveal`}>[ method ]</p>
            <h2 className="type-h2 e2e-lines-reveal mt-e2e-8">
              <span>evaluation method</span>
            </h2>
          </div>
          {/* The design system's outline button: its border turns Blank on hover and its label scrambles.
              On a phone every button is as wide as the page's content. */}
          <MotionContent>
            <a href={withBase("/leaderboard.json")} className="e2e-button e2e-button-outline e2e-fade-up whitespace-nowrap max-sm:w-full">
              <span data-glitch-text>leaderboard.json</span>
            </a>
          </MotionContent>
        </div>

        <div data-reveal>
          {/* The method as a two-column list, after e2e.com's ambassador tracks: a 16px dotted icon centred
              on the first line, then the group's name running into its statements. */}
          <ul className="grid gap-x-e2e-20 py-e2e-20 md:grid-cols-2">
            {groups.map((group, i) => (
              <li
                key={group.title}
                className={`reveal-row flex gap-e2e-20 py-e2e-20 ${group.place}`}
                style={{ "--d": `${i * 60}ms` } as React.CSSProperties}
              >
                <span className="type-body-l flex h-[1lh] shrink-0 items-center text-e2e-neutral-400 [&>svg]:size-4">
                  <DottedIcon name={group.icon} />
                </span>
                <div className="type-body-l max-w-[610px] text-pretty text-e2e-neutral-400">
                  <h3 className="inline text-e2e-blank">{group.title}</h3>
                  <span className="text-e2e-blank">.</span> {group.statements.join(" ")}
                </div>
              </li>
            ))}
          </ul>

          {/* The run's configuration, under a last rule that closes the method: label and value in three
              columns from md, with no rules of their own. */}
          <dl
            className={`reveal-row grid gap-e2e-40 border-t pt-e2e-40 md:grid-cols-3 ${RULE}`}
            style={{ "--d": `${groups.length * 60}ms` } as React.CSSProperties}
          >
            {configuration.map(({ label, value }) => (
              <div key={label}>
                <dt className={META}>{label}</dt>
                <dd className="type-body-m mt-e2e-8 text-e2e-blank">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
