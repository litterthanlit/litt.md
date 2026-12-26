/**
 * A block page's actions, without the docs data a component page loads: Copy install beside the title, the commands under
 * Install with a screen's usage after them, and its source on GitHub beside About. The commands themselves are
 * InstallSteps, which a part's page draws too.
 */
import type { ReactNode } from "react";
import { ArrowUpRightIcon, ChevronDownIcon } from "@/components/icons";
import { worldPageOf, type MaterialInfo } from "../look";
import { CodeBlock } from "./code-block";
import { CopyButton, ghostSm } from "./copy";
import { installCommand, oneWorldWords, REGISTRIES_ENTRY, SETUP_WORDS, setupCommand, sourceUrl } from "./copy-prompt";
import "./part-docs.css";

/** What a host sets for the world a page is drawn in, said under the install command. Part pages say it too. */
export function WorldSetting({ world }: { world: MaterialInfo }) {
  return world.attribute ? (
    <>
      Set <code>data-material="{world.attribute}"</code> on <code>&lt;html&gt;</code> to enable {world.name}. In Next.js that is in <code>app/layout.tsx</code>.
    </>
  ) : (
    <>{`${world.name} is the default, so nothing goes on <html>.`}</>
  );
}

/** Beside the title: the page's own install and, before it, the world's setup, which a new app needs first. */
export function CopyInstall({ command, world }: { command: string; world?: string }) {
  const setup = setupCommand(world);
  return (
    <div className="doc-install-action">
      {setup && (
        <CopyButton text={setup} variant="ghost" label="Copy setup, once per app">
          Copy setup
        </CopyButton>
      )}
      <CopyButton text={command}>Copy install</CopyButton>
    </div>
  );
}

/**
 * What a reader runs, in order: the world's setup, once per app, then the command for what the page shows. `all` is the
 * same install with every world's body, and `children` more ways to run it.
 */
export function InstallSteps({ command, all, world, children }: { command: string; all: string; world: MaterialInfo | null; children?: ReactNode }) {
  const setup = setupCommand(world?.id);
  return (
    <>
      {setup && world && (
        <>
          <div className="doc-setup">
            <p>First time in this app? Run this once.</p>
          </div>
          <CodeBlock code={setup} lang="shell" label="Setup command" className="doc-example" />
          <div className="doc-setup">
            <p>
              {SETUP_WORDS} <WorldSetting world={world} />
            </p>
            <p>Then add this to the app.</p>
          </div>
        </>
      )}
      <CodeBlock code={command} lang="shell" label="Install command" className="doc-example" />
      <div className="doc-setup">
        <p>
          Run in a shadcn project with Tailwind CSS v4. To make one, run <code>npx shadcn@latest init</code>. {world && !setup && <WorldSetting world={world} />}
        </p>
        {world && <p>{oneWorldWords(world.name)}</p>}
        <details>
          <summary>
            Other install options <ChevronDownIcon />
          </summary>
          <div>
            {world && (
              <>
                <p>To include every world, use this command instead.</p>
                <CodeBlock code={all} lang="shell" label="All worlds install command" className="doc-example" />
              </>
            )}
            {children}
          </div>
        </details>
      </div>
    </>
  );
}

/** The @matter prefix, which names the all-worlds items; one world's are @matter/<world>/<name>. */
export function ShortNames({ command, world }: { command: string; world: MaterialInfo | null }) {
  return (
    <>
      <p>
        For short names, add this entry to <code>components.json</code>.
      </p>
      <CodeBlock code={REGISTRIES_ENTRY} lang="shell" label="Registry entry" className="doc-example" />
      <p>
        Then install with the <code>@matter</code> prefix. Installed tokens carry it too, like <code>--matter-accent</code>.
      </p>
      <CodeBlock code={world ? command.replaceAll("@matter/", `@matter/${world.id}/`) : command} lang="shell" label="Short install command" className="doc-example" />
    </>
  );
}

export default function BlockActions({ block, show, usage }: { block: string; show: "copy" | "command" | "source"; usage?: string }) {
  const world = worldPageOf(location.pathname, location.hash);
  if (show === "copy") return <CopyInstall command={installCommand(block, world?.id)} world={world?.id} />;
  if (show === "command")
    return (
      <div className="part-doc-sections">
        <section aria-labelledby="install" className="grid content-start gap-4">
          <h2 id="install" tabIndex={-1} className="scroll-mt-24 outline-none">
            Install
          </h2>
          <InstallSteps command={installCommand(block, world?.id)} all={installCommand(block)} world={world}>
            <ShortNames command={`npx shadcn@latest add @matter/${block}`} world={world} />
          </InstallSteps>
        </section>
        {usage && (
          <section aria-labelledby="usage" className="grid content-start gap-4">
            <h2 id="usage" className="scroll-mt-24">Usage</h2>
            <CodeBlock code={usage} label="Usage code" className="doc-example" />
          </section>
        )}
      </div>
    );
  return (
    <a href={sourceUrl(`gallery/src/blocks/${block}.tsx`)} target="_blank" rel="noopener noreferrer" aria-label="Block source on GitHub, opens in a new tab" className={ghostSm + " justify-self-start"}>
      <span className="matter-trim">Source</span>
      <ArrowUpRightIcon />
    </a>
  );
}
