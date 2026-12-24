/**
 * The docs under a part's stages, in one order for every world: Install, Usage, Use when and Skip when, Props, Keyboard,
 * Accessibility. Each section is an h2 with an id, so it can be linked (jump-row.tsx). Looks are part-docs.css.
 */
import { useContext, useId, useState, type ReactNode } from "react";
import { ChevronDownIcon } from "@/components/icons";
import { Kbd } from "@/components/kbd";
import { keyboardIn, listIn, WorldContext, type PageDocs } from "../kit";
import { componentDoc } from "../docs-data";
import { worldPageOf } from "../look";
import { CodeBlock } from "./code-block";
import { documentedExports, installCommands, REGISTRIES_ENTRY, shortInstallCommand, usageSnippet } from "./copy-prompt";
import { PropsTable } from "./props-table";

/* A title takes focus after a jump from the row under the h1 (jump-row.tsx), so it has tabindex -1, as the h1 does. */
const HEADING = "scroll-mt-24 text-balance outline-none";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid content-start gap-4">
      <h2 id={id} tabIndex={-1} className={HEADING}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * Props, which runs for thousands of pixels on a phone: below 640px it starts closed behind a button with
 * aria-expanded, and from 640px up it is open under a plain title (the button is hidden there, so no one meets a
 * control that does nothing). A jump to Props focuses its title, which opens it. Page checks open it in openVariants
 * (scripts/routes.mjs). The chevron turns on the responsive tier, as Variants' does; what it opens appears at once.
 */
function PropsSection({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  return (
    <section aria-labelledby="props" className="grid content-start gap-4">
      <h2
        id="props"
        tabIndex={-1}
        onFocus={(e) => {
          if (e.target === e.currentTarget) setOpen(true);
        }}
        className={HEADING}
      >
        <button
          type="button"
          data-props=""
          aria-expanded={open}
          aria-controls={panel}
          onClick={() => setOpen((o) => !o)}
          className="group/props matter-target relative -mx-2 flex h-control-sm items-center gap-1 rounded-control px-2 select-none [-webkit-tap-highlight-color:transparent] hover:text-fg focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus pointer-coarse:h-control-md sm:hidden"
        >
          Props
          <ChevronDownIcon className="transition-[rotate] duration-(--dur-responsive) ease-responsive group-aria-expanded/props:rotate-180" />
        </button>
        <span className="max-sm:hidden">Props</span>
      </h2>
      <div id={panel} className={open ? "grid gap-12" : "grid gap-12 max-sm:hidden"}>
        {children}
      </div>
    </section>
  );
}

function Rows({ items }: { items: string[] }) {
  return (
    <ul className="max-w-[65ch]">
      {items.map((item) => (
        <li key={item} className="py-3 text-small text-fg-muted">
          {item}
        </li>
      ))}
    </ul>
  );
}

function Keyboard({ rows }: { rows: NonNullable<PageDocs["keyboard"]> }) {
  return (
    <table className="w-full max-w-[65ch] text-left">
      <thead>
        <tr className="text-caption text-fg-subtle">
          <th scope="col" className="py-3 pr-6 sm:w-2/5">Keys</th>
          <th scope="col" className="py-3">What it does</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([keys, does]) => (
          <tr key={keys.join("+") + does} className="align-top">
            <th scope="row" className="py-3 pr-6 text-left">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {keys.map((k, i) => (
                  <span key={k} className="inline-flex items-center gap-2">
                    {i > 0 && <span className="text-caption text-fg-subtle">or</span>}
                    <Kbd>{k}</Kbd>
                  </span>
                ))}
              </span>
            </th>
            <td className="py-3 text-small text-fg-muted">{does}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function DocsSections({ docs }: { docs: PageDocs }) {
  const components = docs.components.map(componentDoc);
  const exportDocs = documentedExports(docs, components);
  /* Use when, Skip when and Accessibility in this world's own words (listIn), or the shared lists. */
  const own = useContext(WorldContext);
  /* A page in a world installs that world's own items, which draw what the page shows. */
  const world = worldPageOf(location.pathname, location.hash);

  return (
    <div className="part-doc-sections">
      <Section id="install" title="Install">
        <CodeBlock code={installCommands(components, world?.id, docs)} lang="shell" label="Install command" className="doc-example" />
        <div className="doc-setup">
          <p>
            Run in a shadcn project with Tailwind CSS v4.{" "}
            {world?.attribute ? (
              <>
                Set <code>data-material="{world.attribute}"</code> on <code>&lt;html&gt;</code> to enable {world.name}.
              </>
            ) : (
              world && `${world.name} is the default, so nothing goes on <html>.`
            )}
          </p>
          <details>
            <summary>Other install options <ChevronDownIcon /></summary>
            <div>
              <p>To include every world, use this command instead.</p>
              <CodeBlock code={installCommands(components, undefined, docs)} lang="shell" label="All worlds install command" className="doc-example" />
              <p>For short names, add this entry to <code>components.json</code>.</p>
              <CodeBlock code={REGISTRIES_ENTRY} lang="shell" label="Registry entry" className="doc-example" />
              <p>Then install with the <code>@matter</code> prefix. Installed tokens carry it too, like <code>--matter-accent</code>.</p>
              <CodeBlock code={shortInstallCommand(components, docs)} lang="shell" label="Short install command" className="doc-example" />
            </div>
          </details>
        </div>
      </Section>

      <Section id="usage" title="Usage">
        <CodeBlock code={usageSnippet(docs, components)} label="Usage code" className="doc-example" />
      </Section>

      <div className="doc-guidance">
        <Section id="use-when" title="Use when">
          <Rows items={listIn(docs, "use", own)} />
        </Section>
        <Section id="skip-when" title="Skip when">
          <Rows items={listIn(docs, "skip", own)} />
        </Section>
      </div>

      <PropsSection>
        {exportDocs.map((e) => (
          <PropsTable key={e.name} doc={e} />
        ))}
      </PropsSection>

      {docs.keyboard && docs.keyboard.length > 0 && (
        <Section id="keyboard" title="Keyboard">
          <Keyboard rows={keyboardIn(docs, own)!} />
        </Section>
      )}

      <Section id="accessibility" title="Accessibility">
        <Rows items={listIn(docs, "a11y", own)} />
      </Section>
    </div>
  );
}
