/**
 * First-class Depth study documentation page (/depth/study/<id>).
 *
 * Keeps the study's live preview mounted while inspecting its installable TSX,
 * CSS, and usage code, exposes one-click install and Markdown links, and
 * provides prev/next navigation across all ten Depth studies.
 */
import { Suspense, useEffect, useState } from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/icons";
import { DEPTH_STUDIES } from "../catalog";
import { CodeBlock } from "../docs/code-block";
import { CopyButton, ghostSm } from "../docs/copy";
import { installCommand, REGISTRIES_ENTRY } from "../docs/copy-prompt";
import { PreviewContext } from "../kit";
import { routeHref } from "../route";
import { SelfRunProvider } from "../self-run";
import { flatCollection } from "./collection";
import "../depth-doc.css";
import "../docs/depth-install.css";
import "../docs/depth-reference.css";

type StudySource = {
  meta: { component: string };
  files: { content: string }[];
};

type StageView = "preview" | "code";
type FileTab = "tsx" | "css" | "usage";

const STUDY_ENTRIES = [...flatCollection([], "Agents"), ...flatCollection([], "Tools")];

const TOGGLE_BASE =
  "matter-target relative inline-flex h-control-sm cursor-pointer items-center justify-center rounded-pill px-3.5 " +
  "text-small font-title select-none [-webkit-tap-highlight-color:transparent] " +
  "transition-colors duration-(--dur-instant) ease-matter " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:h-control-md ";

const TOGGLE_IDLE = "text-fg-muted hover:text-fg";
const TOGGLE_ACTIVE = "bg-surface-1 text-fg forced-colors:border";

const NAV_CARD =
  "matter-target relative flex min-h-14 min-w-0 items-center gap-3 rounded-surface bg-surface-1 px-4 py-3 " +
  "transition-colors duration-(--dur-instant) ease-matter hover:bg-surface-2 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export function DepthStudyPage({ id }: { id: string }) {
  const index = DEPTH_STUDIES.findIndex((s) => s.id === id);
  const meta = index >= 0 ? DEPTH_STUDIES[index] : undefined;
  const entry = STUDY_ENTRIES.find((e) => e.id === id);

  const [view, setView] = useState<StageView>("preview");
  const [fileTab, setFileTab] = useState<FileTab>("tsx");
  const [source, setSource] = useState<StudySource>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setView("preview");
    setFileTab("tsx");
    setSource(undefined);
    setError(false);
  }, [id]);

  useEffect(() => {
    if (!entry) return;
    const controller = new AbortController();
    fetch(`${import.meta.env.BASE_URL}r/depth/${entry.id}.json`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw Error();
        const data = await response.json();
        if (
          data.name !== "depth-" + entry.id ||
          !data.meta?.component ||
          !data.files?.[0]?.content ||
          !data.files?.[1]?.content
        ) {
          throw Error();
        }
        if (!controller.signal.aborted) setSource(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [entry, attempt]);

  if (!meta || !entry) {
    return (
      <section className="grid gap-4 py-24">
        <h1 tabIndex={-1} className="text-h3 text-fg outline-none">
          Study not found
        </h1>
        <p className="text-body text-fg-muted">
          There is no Depth study named {id}.{" "}
          <a href={routeHref("showcase")} className="underline underline-offset-4">
            Back to Showcase
          </a>
          .
        </p>
      </section>
    );
  }

  const titleId = `page-depth-${entry.id}`;
  const shortCmd = `npx shadcn@latest add @matter/depth-${entry.id}`;
  const directCmd = installCommand(entry.id, "depth");
  const markdownHref = `${import.meta.env.BASE_URL}docs/depth-${entry.id}.md`;

  const prev = DEPTH_STUDIES[(index - 1 + DEPTH_STUDIES.length) % DEPTH_STUDIES.length]!;
  const next = DEPTH_STUDIES[(index + 1) % DEPTH_STUDIES.length]!;

  const usageExample = source
    ? `import { ${source.meta.component} } from "@/components/matter/depth-${entry.id}";\n\nexport default function Example() {\n  return <${source.meta.component} />;\n}`
    : "";

  const activeCode =
    !source
      ? ""
      : fileTab === "tsx"
        ? source.files[0]!.content
        : fileTab === "css"
          ? source.files[1]!.content
          : usageExample;

  const activeLabel =
    fileTab === "tsx" ? "TSX code" : fileTab === "css" ? "CSS code" : "Usage code";

  return (
    <article aria-labelledby={titleId} className="depth-doc min-w-0">
      <header className="grid gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <h1 id={titleId} tabIndex={-1} className="text-h1 text-fg outline-none">
            {entry.title}
          </h1>
          <a
            href={markdownHref}
            aria-label="This study as Markdown, for coding agents"
            className={ghostSm}
          >
            <span className="matter-trim">Markdown</span>
          </a>
          <div className="depth-doc-install-action">
            <CopyButton key={entry.id} text={shortCmd}>
              Copy install
            </CopyButton>
          </div>
        </div>
        <p className="depth-lede">{entry.lede}</p>
      </header>

      <section aria-labelledby="study-stage" className="grid min-w-0 gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="study-stage" className="text-small font-title text-fg-muted">
            Interactive preview
          </h2>
          <div
            role="group"
            aria-label="Stage view"
            className="inline-flex items-center rounded-pill bg-surface-3 p-1"
          >
            <button
              type="button"
              aria-pressed={view === "preview"}
              onClick={() => setView("preview")}
              className={TOGGLE_BASE + (view === "preview" ? TOGGLE_ACTIVE : TOGGLE_IDLE)}
            >
              Preview
            </button>
            <button
              type="button"
              aria-pressed={view === "code"}
              onClick={() => setView("code")}
              className={TOGGLE_BASE + (view === "code" ? TOGGLE_ACTIVE : TOGGLE_IDLE)}
            >
              Code
            </button>
          </div>
        </div>

        {/* Keep the live preview mounted while inspecting code so interactive state stays alive. */}
        <div
          hidden={view === "code"}
          data-flat-study={entry.id}
          className={
            view === "code"
              ? "hidden"
              : "grid min-h-80 min-w-0 place-items-center rounded-surface bg-surface-2 p-4 sm:p-10"
          }
        >
          <div className="grid w-full min-w-0 place-items-center [&>*]:min-w-0">
            <PreviewContext.Provider value="tile">
              <SelfRunProvider on>
                <Suspense fallback={<span aria-hidden="true" className="depth-preview-placeholder" />}>
                  <entry.Component />
                </Suspense>
              </SelfRunProvider>
            </PreviewContext.Provider>
          </div>
        </div>

        {view === "code" && (
          <div className="depth-doc-sections">
            <div className="grid min-w-0 gap-3">
              {error ? (
                <p role="alert" className="text-small text-fg-muted">
                  Couldn’t load the files.{" "}
                  <button
                    type="button"
                    className="underline underline-offset-4"
                    onClick={() => {
                      setError(false);
                      setAttempt((n) => n + 1);
                    }}
                  >
                    Try again
                  </button>
                </p>
              ) : !source ? (
                <p role="status" className="text-small text-fg-muted">
                  Loading code…
                </p>
              ) : (
                <>
                  <div
                    role="group"
                    aria-label="Source files"
                    className="inline-flex w-fit items-center rounded-pill bg-surface-3 p-1"
                  >
                    {(
                      [
                        ["tsx", "TSX"],
                        ["css", "CSS"],
                        ["usage", "Usage"],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={fileTab === key}
                        onClick={() => setFileTab(key)}
                        className={TOGGLE_BASE + (fileTab === key ? TOGGLE_ACTIVE : TOGGLE_IDLE)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <CodeBlock
                    key={`${entry.id}-${fileTab}`}
                    code={activeCode}
                    lang={fileTab === "css" ? "shell" : "tsx"}
                    label={activeLabel}
                    className="depth-example"
                  />
                </>
              )}
            </div>
          </div>
        )}
      </section>

      <div className="depth-doc-sections">
        <section aria-labelledby="install" className="grid min-w-0 content-start gap-4">
          <h2 id="install" tabIndex={-1} className="outline-none">
            Install
          </h2>
          <CodeBlock code={shortCmd} lang="shell" label="Install command" className="depth-example" />
          <div className="depth-setup grid gap-3">
            <p>Or install directly from the registry URL:</p>
            <CodeBlock
              code={directCmd}
              lang="shell"
              label="Direct URL install command"
              className="depth-example"
            />
            <p>
              Installs a self-contained TSX and CSS pair with local state and no external component
              dependencies. Add <code>{REGISTRIES_ENTRY}</code> to <code>components.json</code> to
              use the <code>@matter</code> prefix.
            </p>
          </div>
        </section>
      </div>

      <nav aria-label="Study navigation" className="grid gap-6 pt-2">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <a href={routeHref(`flat/study/${prev.id}`)} className={NAV_CARD + " text-left"}>
            <ArrowLeftIcon aria-hidden="true" className="shrink-0 text-fg-muted" />
            <span className="grid min-w-0 gap-0.5">
              <span className="text-caption font-normal text-fg-muted">Previous study</span>
              <span className="truncate text-small font-title text-fg">{prev.title}</span>
            </span>
          </a>
          <a
            href={routeHref(`flat/study/${next.id}`)}
            className={NAV_CARD + " justify-end text-right"}
          >
            <span className="grid min-w-0 gap-0.5">
              <span className="text-caption font-normal text-fg-muted">Next study</span>
              <span className="truncate text-small font-title text-fg">{next.title}</span>
            </span>
            <ArrowRightIcon aria-hidden="true" className="shrink-0 text-fg-muted" />
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a href={routeHref("showcase")} className={ghostSm}>
            Back to Showcase
          </a>
          <a href={routeHref("instruments")} className={ghostSm}>
            All Instruments
          </a>
        </div>
      </nav>
    </article>
  );
}
