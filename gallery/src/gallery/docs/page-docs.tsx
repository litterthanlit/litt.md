/**
 * The docs layer of a page: the header actions and the sections under the stages.
 * kit.tsx loads this module only for pages that pass `docs`, so the generated docs
 * data, the highlighter and the prompt builder stay out of every other page.
 */
import { Component, useMemo, type ErrorInfo, type ReactNode } from "react";
import { ArrowUpRightIcon, StatusDot } from "@/components/icons";
import type { PageDocs, PageMeta } from "../kit";
import { useCustomize } from "../customize-state";
import { componentDoc } from "../docs-data";
import { lookStep, worldPageOf } from "../look";
import { CopyButton, ghostSm } from "./copy";
import { useTunedCss } from "./knobs";
import { buildPrompt, installCommands, installStems, markdownUrl, SITE, sourceUrl } from "./copy-prompt";
import { DocsSections as Sections } from "./sections";
import "./part-docs.css";

/** A wrong stem in `docs.components` should say so on the page, not blank the whole gallery. */
export class DocsBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <p role="alert" className="flex items-center gap-1.5 text-small text-fg">
        <StatusDot tone="danger" />
        Docs failed to render: <span className="font-mono text-fg-muted">{this.state.error.message}</span>
      </p>
    );
  }
}


function Actions({ meta, docs }: { meta: Pick<PageMeta, "id" | "title" | "summary">; docs: PageDocs }) {
  const components = useMemo(() => docs.components.map(componentDoc), [docs]);
  const { look } = useCustomize();
  const tuned = useTunedCss();
  /* Built during render, so the click handler already holds the text. It must not await. */
  const built = useMemo(
    () => buildPrompt({
      meta, docs, components,
      sources: installStems(components, docs).map(componentDoc),
      lookStep: lookStep(look, SITE),
      world: worldPageOf(location.pathname, location.hash),
    }),
    [meta, docs, components, look],
  );
  /* What Try it's knobs were set to goes with the prompt. */
  const prompt = tuned ? `${built}\n\nPress feel\nAdd this CSS after Matter UI's tokens:\n${tuned}` : built;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <CopyButton text={prompt}>Copy prompt</CopyButton>
      <a
        href={sourceUrl(components[0]!.file)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Source on GitHub, opens in a new tab"
        className={ghostSm}
      >
        <span className="matter-trim">Source</span>
        <ArrowUpRightIcon />
      </a>
      {/* The same page for agents (scripts/gen-llms.mjs). A path of its own, because the gallery routes by hash. */}
      <a href={markdownUrl(meta.id).replace(/^https:\/\/[^/]+/, "")} aria-label="This page as Markdown, for coding agents" className={ghostSm}>
        <span className="matter-trim">Markdown</span>
      </a>
    </div>
  );
}

/** The header copies the same complete command as the Install section. */
function InstallAction({ docs }: { docs: PageDocs }) {
  const commands = installCommands(docs.components.map(componentDoc), worldPageOf(location.pathname, location.hash)?.id, docs);
  return (
    <div className="doc-install-action">
      <CopyButton text={commands}>Copy install</CopyButton>
    </div>
  );
}

export function DocsActions(props: { meta: Pick<PageMeta, "id" | "title" | "summary">; docs: PageDocs; primaryOnly?: boolean }) {
  return (
    <DocsBoundary>
      {props.primaryOnly ? <InstallAction docs={props.docs} /> : <Actions {...props} />}
    </DocsBoundary>
  );
}

export function DocsSections({ docs }: { docs: PageDocs }) {
  return (
    <DocsBoundary>
      <Sections docs={docs} />
    </DocsBoundary>
  );
}
