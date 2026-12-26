/**
 * What the viewer's Customize, Code and Install views draw (viewer.tsx). It loads with the docs layer, as
 * Try it does, because it reads the generated docs data. The viewer keeps the edits, so the values survive a switch of
 * view; each piece here reads them through Try it's own model (docs/try-it.tsx), so the controls are the ones the page
 * declared, and nothing is declared a second time.
 */
import { useMemo, type ReactNode } from "react";
import { Button } from "@/components/button";
import type { PageDocs } from "./kit";
import { componentDoc } from "./docs-data";
import { CodeBlock } from "./docs/code-block";
import { CopyButton } from "./docs/copy";
import { installCommands, setupCommand, usageSnippet } from "./docs/copy-prompt";
import { DocsBoundary } from "./docs/page-docs";
import { ControlRow, useTryItModel, type TryItProps } from "./docs/try-it";

export type Edits = Record<string, unknown>;

/** The component with the values you set: the Customize view's stage, and the Code view's once something is set. */
export function Configured({ tryIt, edits }: { tryIt: TryItProps; edits: Edits }) {
  const { shown } = useTryItModel(tryIt, edits);
  const Component = tryIt.component;
  return (
    <DocsBoundary>
      <Component {...shown} />
    </DocsBoundary>
  );
}

/** One control per prop the page offered, and Reset, which puts every one back to where the page started it. */
export function Customize({ tryIt, edits, setEdits }: { tryIt: TryItProps; edits: Edits; setEdits: (next: (old: Edits) => Edits) => void }) {
  const { controls, values, changed } = useTryItModel(tryIt, edits);
  return (
    <DocsBoundary>
      <div className="grid content-start gap-4" role="group" aria-label={`${tryIt.of} props`}>
        {controls.map((c) => (
          <ControlRow key={c.name} control={c} value={values[c.name]} onChange={(v) => setEdits((old) => ({ ...old, [c.name]: v }))} />
        ))}
        <div>
          <Button size="sm" variant="secondary" disabled={!changed} onClick={() => setEdits(() => ({}))}>
            Reset
          </Button>
        </div>
      </div>
    </DocsBoundary>
  );
}

const Block = ({ children }: { children: ReactNode }) => <div className="grid content-start gap-3">{children}</div>;

/** The JSX for the values you set, or for a page with no controls its usage snippet. */
export function Code({ tryIt, docs, edits }: { tryIt?: TryItProps; docs?: PageDocs; edits: Edits }) {
  return (
    <DocsBoundary>
      {tryIt ? <TryItCode tryIt={tryIt} edits={edits} /> : docs ? <UsageCode docs={docs} /> : null}
    </DocsBoundary>
  );
}

function TryItCode({ tryIt, edits }: { tryIt: TryItProps; edits: Edits }) {
  const { code } = useTryItModel(tryIt, edits);
  return (
    <Block>
      <CodeBlock code={code} label={`${tryIt.of} code`} copy={false} />
      <div>
        <CopyButton text={code}>Copy code</CopyButton>
      </div>
    </Block>
  );
}

function UsageCode({ docs }: { docs: PageDocs }) {
  const code = useMemo(() => usageSnippet(docs, docs.components.map(componentDoc)), [docs]);
  return (
    <Block>
      <CodeBlock code={code} label="Usage code" copy={false} />
      <div>
        <CopyButton text={code}>Copy code</CopyButton>
      </div>
    </Block>
  );
}

/** The registry's install command, as the component's page shows it under Install. */
export function Install({ docs, world }: { docs: PageDocs; world?: string }) {
  const command = useMemo(() => installCommands(docs.components.map(componentDoc), world, docs), [docs, world]);
  const setup = setupCommand(world);
  return (
    <DocsBoundary>
      <Block>
        {setup && (
          <>
            <p className="text-small text-fg-muted">First time in this app? Run this once. Then add the part.</p>
            <CodeBlock code={setup} lang="shell" label="Setup command" copy={false} />
            <div>
              <CopyButton text={setup}>Copy setup</CopyButton>
            </div>
          </>
        )}
        <CodeBlock code={command} lang="shell" label="Install command" copy={false} />
        <div>
          <CopyButton text={command}>Copy command</CopyButton>
        </div>
      </Block>
    </DocsBoundary>
  );
}

export type { TryItProps };
