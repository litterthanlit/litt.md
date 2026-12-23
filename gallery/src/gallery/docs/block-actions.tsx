/**
 * A block page's actions, without the docs data a component page loads: Copy install beside the title, the command under
 * Install, and its source on GitHub beside About.
 */
import { ArrowUpRightIcon } from "@/components/icons";
import { CodeBlock } from "./code-block";
import { CopyButton, ghostSm } from "./copy";
import { installCommand, sourceUrl } from "./copy-prompt";
import "./part-docs.css";

export default function BlockActions({ block, show }: { block: string; show: "copy" | "command" | "source" }) {
  if (show === "copy")
    return (
      <div className="doc-install-action">
        <CopyButton text={installCommand(block)}>Copy install</CopyButton>
      </div>
    );
  if (show === "command")
    return (
      <div className="part-doc-sections">
        <section aria-labelledby="install" className="grid content-start gap-4">
          <h2 id="install" tabIndex={-1} className="scroll-mt-24 outline-none">
            Install
          </h2>
          <CodeBlock code={installCommand(block)} lang="shell" label="Install command" className="doc-example" />
        </section>
      </div>
    );
  return (
    <a href={sourceUrl(`gallery/src/blocks/${block}.tsx`)} target="_blank" rel="noopener noreferrer" aria-label="Block source on GitHub, opens in a new tab" className={ghostSm + " justify-self-start"}>
      <span className="matter-trim">Source</span>
      <ArrowUpRightIcon />
    </a>
  );
}
