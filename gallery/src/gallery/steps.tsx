import { Button } from "@/components/button";
import { CheckIcon, CopyIcon } from "@/components/icons";
import { useMaterial } from "@/motion";
import { CopyMark } from "@/motion/copied";
import { CopyStatus, useCopy } from "./docs/copy";
import { SETUP_WORDS, setupCommand } from "./docs/copy-prompt";
import { materialOf, type Material } from "./look";
import { routeHref } from "./route";

export const ORIGIN = "https://matterui.dev";

/** The hash is the page's route, so the hero reaches the steps by focus, as "Skip to blocks" does, not by a link. */
export function toStart() {
  document.getElementById("start-title")?.focus();
}

/** A line to paste: the text in the mono, scrolling sideways if it must, and a copy button beside it, never over it. */
export function Paste({ text, label }: { text: string; label: string }) {
  const [state, copy] = useCopy();
  const matte = useMaterial() === "matte";
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-surface bg-surface-2 py-2 pr-2 pl-4 shadow-[inset_0_0_0_1px_var(--line)]">
      <pre tabIndex={0} role="group" aria-label={label} className="min-w-0 flex-1 overflow-x-auto py-1 font-mono text-small text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus">
        <code>{text}</code>
      </pre>
      <Button icon={matte ? <CopyMark done={state === "copied"} /> : state === "copied" ? <CheckIcon /> : <CopyIcon />} variant="ghost" size="sm" aria-label={`Copy: ${label}`} onClick={() => copy(text)} />
      <CopyStatus state={state} />
    </div>
  );
}

/** One step, as a row: what you do in a few words, then the one thing to paste. */
export function Step({ n, title, text, paste, label }: { n: number; title: string; text: string; paste: string; label: string }) {
  return (
    <li className="grid min-w-0 gap-4 py-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-12">
      <div className="grid content-start gap-1">
        <p className="text-caption text-fg-subtle tabular-nums">Step {n}</p>
        <h3 className="text-body font-title text-fg">{title}</h3>
        <p className="max-w-[48ch] text-small text-fg-muted">{text}</p>
      </div>
      <Paste text={paste} label={label} />
    </li>
  );
}

/**
 * The three things to do with matter, each with its paste: the language for Claude, a part for the app, and the score.
 * The AI tools page has the MCP setup for each tool.
 */
export function Start({ material }: { material?: Material }) {
  const attribute = material ? materialOf(material).attribute : null;
  const first = attribute ? 1 : 0;
  const setup = setupCommand(material);
  return (
    <section aria-labelledby="start-title" className="grid gap-6">
      {/* Focusable from code only, for the hero's Get started. */}
      <h2 id="start-title" tabIndex={-1} className="max-w-[64ch] scroll-mt-24 text-h2 text-balance outline-none">
        <span className="text-fg">Build with your agent.</span>{" "}
        <span className="font-normal text-fg-subtle">The taste comes with the parts: Claude reads the rules, installs the components and checks its own work.</span>
      </h2>
      {/* Under Flat, space alone holds the steps apart: Flat draws no lines between things (plans/audits/flat.md, finding 9).
          Outside any world <html> is Flat too, so the gallery's own overview loses these lines as well, on purpose. */}
      <ol className="grid divide-y divide-line border-y border-line in-[[data-material=flat],[data-material=matte]]:divide-y-0 in-[[data-material=flat],[data-material=matte]]:border-y-0">
        {attribute && (
          <Step
            n={1}
            title="Set the material"
            text={`${materialOf(material!).name} is one attribute on <html>. Set it in the layout, not from an effect, so it reaches every portal and paints first.`}
            paste={`<html lang="en" data-material="${attribute}">`}
            label="Set the material"
          />
        )}
        <Step
          n={1 + first}
          title="Give Claude the language"
          text="The Matter UI plugin: the rules, the specs and the workflows to build, critique and check."
          paste={"claude plugin marketplace add litterthanlit/matter-ui\nclaude plugin install matter-ui@matter"}
          label="Install the plugin"
        />
        {setup && <Step n={2 + first} title="Set the app up, once" text={SETUP_WORDS} paste={setup} label="Set the app up" />}
        <Step
          n={2 + first + (setup ? 1 : 0)}
          title="Add any part"
          text={
            material
              ? `Every component installs with shadcn, on Matter UI's own tokens, so your theme stays untouched. From r/${material}/, a part brings ${materialOf(material).name}'s body alone, and ${materialOf(material).name}'s tokens.`
              : "Every component installs with shadcn, on Matter UI's own tokens, so your theme stays untouched."
          }
          paste={`npx shadcn@latest add ${ORIGIN}/r/${material ? `${material}/` : ""}button.json`}
          label="Add a component"
        />
        <Step
          n={3 + first + (setup ? 1 : 0)}
          title="Score your app"
          text="Ask Claude, and it measures your code against Matter UI out of 100, with every fix."
          paste="How closely does this app follow Matter UI?"
          label="Ask Claude"
        />
      </ol>
      <p className="text-small text-fg-subtle">
        Cursor, VS Code and Codex:{" "}
        <a
          href={routeHref("ai")}
          className="rounded-control text-fg underline decoration-[color-mix(in_oklab,var(--accent-text)_40%,transparent)] underline-offset-2 transition-colors duration-(--dur-instant) ease-matter hover:decoration-accent-text focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
        >
          AI tools
        </a>{" "}
        has the setup, through shadcn's MCP server.
      </p>
    </section>
  );
}

