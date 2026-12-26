/**
 * A block page's actions, without the docs data a component page loads: Copy install beside the title, the command under
 * Install with a screen's usage after it, and its source on GitHub beside About.
 */
import { ArrowUpRightIcon } from "@/components/icons";
import { worldPageOf, type MaterialInfo } from "../look";
import { CodeBlock } from "./code-block";
import { CopyButton, ghostSm } from "./copy";
import { installCommand, sourceUrl } from "./copy-prompt";
import "./part-docs.css";

/** What a host sets for the world a page is drawn in, said under the install command. Part pages say it too. */
export function WorldSetting({ world }: { world: MaterialInfo }) {
  return world.attribute ? (
    <>
      Set <code>data-material="{world.attribute}"</code> on <code>&lt;html&gt;</code> to enable {world.name}.
    </>
  ) : (
    <>{`${world.name} is the default, so nothing goes on <html>.`}</>
  );
}

export default function BlockActions({ block, show, usage }: { block: string; show: "copy" | "command" | "source"; usage?: string }) {
  if (show === "copy")
    return (
      <div className="doc-install-action">
        <CopyButton text={installCommand(block)}>Copy install</CopyButton>
      </div>
    );
  const world = worldPageOf(location.pathname, location.hash);
  if (show === "command")
    return (
      <div className="part-doc-sections">
        <section aria-labelledby="install" className="grid content-start gap-4">
          <h2 id="install" tabIndex={-1} className="scroll-mt-24 outline-none">
            Install
          </h2>
          <CodeBlock code={installCommand(block)} lang="shell" label="Install command" className="doc-example" />
          {world && (
            <div className="doc-setup">
              <p>
                <WorldSetting world={world} />
              </p>
            </div>
          )}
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
