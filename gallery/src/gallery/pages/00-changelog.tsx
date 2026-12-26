import { Fragment, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/button";
import { Tag } from "@/components/tag";
import { useMaterial } from "@/motion";
import { CodeBlock } from "../docs/code-block";
import { pages } from "../registry";
import { PageTitle, type PageMeta } from "../kit";
import { routeHref } from "../route";
import changelog from "../../generated/changelog.json";

export const meta: PageMeta = {
  id: "changelog",
  title: "Changelog",
  lede: "What changed, release by release.",
  order: 0.5,
  summary:
    "Every change to the registry, newest first. Each release is named by its date, and every file you install says which release it came from, so you can tell what changed since.",
  tiers: [],
};

type Entry = { kind: string; items: string[]; text: string; migrate?: string };
type Release = { version: string; date: string; title: string; intro: string[]; entries: Entry[] };

const KIND_LABEL: Record<string, string> = { added: "Added", changed: "Changed", fixed: "Fixed", breaking: "Breaking", removed: "Removed" };
const KIND_STATUS: Record<string, "danger" | "warning" | undefined> = { breaking: "danger", removed: "warning" };

/* The whole history is far too long for one page; the rest waits behind a button, and the Markdown copy has all of it. */
const RECENT = 10;

const pageIds = new Set(pages.map((p) => p.id));

/** `code` spans in an entry's words, in mono. */
function Words({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("`") && part.endsWith("`") ? (
          <code key={i} className="rounded-control bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] px-1 font-mono text-small text-fg [overflow-wrap:anywhere]">
            {part.slice(1, -1)}
          </code>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/** An item name, linked to its page when it has one. */
function Item({ name }: { name: string }) {
  const body = <span className="font-mono text-small">{name}</span>;
  if (!pageIds.has(name)) return <span className="text-fg">{body}</span>;
  return (
    <a href={routeHref(name)} className="rounded-control text-fg underline decoration-line-strong underline-offset-4 transition-colors duration-(--dur-instant) ease-matter hover:decoration-fg">
      {body}
    </a>
  );
}

function Items({ names }: { names: string[] }): ReactNode {
  return names.map((n, i) => (
    <Fragment key={n}>
      {i > 0 && ", "}
      <Item name={n} />
    </Fragment>
  ));
}

const releaseId = (release: Release) => `release-${release.version.replaceAll(".", "-")}`;

function ReleaseSection({ release }: { release: Release }) {
  /* In Matte yellow means something needs you. */
  const matte = useMaterial() === "matte";
  const id = releaseId(release);
  const when = new Date(release.date + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <section aria-labelledby={id} className="grid grid-cols-[minmax(0,1fr)] content-start gap-4">
      <header className="grid grid-cols-[minmax(0,1fr)] gap-1">
        <h2 id={id} tabIndex={-1} className="text-h3 text-fg text-balance outline-none">
          {release.title}
        </h2>
        <p className="tabular-nums text-caption font-normal text-fg-subtle">
          <time dateTime={release.date}>{when}</time> · {release.version}
        </p>
      </header>
      {release.intro.map((p) => (
        <p key={p} className="max-w-[65ch] text-body text-fg-muted">
          <Words text={p} />
        </p>
      ))}
      <ul aria-label={`${release.title}: changes`} className="max-w-[72ch] divide-y divide-line border-y border-line">
        {release.entries.map((e, i) => (
          <li key={i} className="grid grid-cols-[minmax(0,1fr)] gap-3 py-4 sm:grid-cols-[6rem_1fr] sm:gap-6">
            <span>
              <Tag status={matte && e.kind === "removed" ? undefined : KIND_STATUS[e.kind]}>{KIND_LABEL[e.kind] ?? e.kind}</Tag>
            </span>
            <div className="grid min-w-0 gap-2 [overflow-wrap:anywhere]">
              <p className="text-body text-fg-muted">
                <Items names={e.items} />: <Words text={e.text} />
              </p>
              {e.migrate && (
                <p className="text-small text-fg-muted">
                  <span className="text-fg">Migrate:</span> <Words text={e.migrate} />
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function ChangelogPage() {
  const releases = changelog.releases as Release[];
  const latest = releases[0];
  const [all, setAll] = useState(false);
  /* The button goes, so focus moves to the first release it brought. */
  const showOlder = () => {
    flushSync(() => setAll(true));
    document.getElementById(releaseId(releases[RECENT]))?.focus({ preventScroll: true });
  };
  return (
    <article aria-labelledby="page-changelog" className="grid grid-cols-[minmax(0,1fr)] gap-12 pb-24">
      <PageTitle id="page-changelog" title="Changelog" lede={meta.lede} />

      <section aria-labelledby="update-title" className="grid grid-cols-[minmax(0,1fr)] content-start gap-4">
        <h2 id="update-title" className="-mb-3 text-h4 text-fg">
          Update an item
        </h2>
        <p className="max-w-[65ch] text-body text-fg-muted">
          The first lines of an installed file name its release, for example <Words text={`\`// @matter/button ${latest.version}\``} />. Read the entries since then, follow any Migrate step, and install the item again over your copy. Agents can read this page as Markdown.
        </p>
        <CodeBlock
          lang="shell"
          label="Update command"
          code={`npx shadcn@latest add https://matterui.dev/r/button.json --overwrite\n\n# the same page as Markdown\nhttps://matterui.dev/changelog.md`}
        />
      </section>

      {(all ? releases : releases.slice(0, RECENT)).map((r) => (
        <ReleaseSection key={r.version} release={r} />
      ))}
      {!all && releases.length > RECENT && (
        <div>
          <Button variant="secondary" onClick={showOlder}>
            Show older releases
          </Button>
        </div>
      )}
    </article>
  );
}
