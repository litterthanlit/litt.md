import { useId, useRef, useState } from "react";
import { Tag, type TagStatus } from "@/components/tag";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "tag",
  title: "Tag",
  lede: "A small label. The word leads.",
  order: 3.08, group: "Selection",
  summary:
    "A small label that names a thing or says how it stands. The word leads: grey words on a soft tint, with no border and no icon unless it is a status mark. A status tag puts its mark beside the word, and only the mark takes the colour. A removable tag shows its × when you reach for it, and in a field Backspace removes the last one. Nothing moves.",
  tiers: [],
};

export const docs: PageDocs = {
  components: ["tag"],
  exports: ["Tag"],
  usage: `import { Tag } from "@/components/tag";

// A plain label: the kind of thing, the client, the platform.
<Tag>Framer</Tag>

// A status: a mark in the status colour beside the word.
<Tag status="success">Ready</Tag>
<Tag status="warning">In review</Tag>
<Tag status="danger">Failed</Tag>
<Tag status="neutral">Draft</Tag>

// A removable tag: the × shows on hover or focus, and always on touch. It is named "Remove Billing".
<Tag onRemove={() => remove("Billing")}>Billing</Tag>`,
  use: [
    "A short word names what something is: a kind (Framer, Landing), a client or a platform.",
    "A state is worth scanning for in a list: Ready, In review, Failed. Put the tag next to the thing it describes.",
    "The label is one or two words. A tag never wraps, so a longer one runs out of room.",
    "Several tags sit on one item, such as a project card. Keep one status tag and let the rest be plain.",
    "Values someone added and can take away again, such as an item's labels. Pass onRemove, and let Backspace in the field remove the last one.",
  ],
  skip: [
    "People press it to filter or select. Use the filter chips in List and cards, or a Button, because a tag is not a control.",
    "It would hold a sentence, or something that needs to be read. Put it in body text.",
    "It tells someone what just happened, such as saved or failed. Use Toast.",
    "It names a keyboard shortcut. Use Kbd.",
    "You want it to stand out with a colour. A tag's colour is only ever its status mark.",
  ],
  keyboard: [
    [["Tab"], "Skips a plain tag: it is a label and never takes focus. On a removable tag it reaches the ×."],
    [["Enter", "Space"], "On the ×, removes the tag."],
    [["Backspace"], "In a field that holds tags, with nothing typed, removes the last tag. The field handles the key."],
  ],
  a11y: [
    "A tag is a plain span of text, so a screen reader reads its label like any other text.",
    "The status is the word, never the colour alone. Write \"Failed\", not \"Red\", and check that the label would still make sense in greyscale. The mark is hidden from assistive tech.",
    "The words reach 4.5:1 on the tag's tint in light and dark. The status mark reaches 3:1 as a graphic.",
    "A removable tag's × is a real button named \"Remove\" and the tag's word, so a row of them reads \"Remove Billing\", \"Remove Q1\". It is 24px under a mouse and 44px on a touch screen, and it stays in the tab order while it is hidden; focus shows it.",
    "When a tag is removed, move focus somewhere sensible, such as the field it sat in.",
    "Nothing moves, so there is nothing to reduce under reduced motion.",
  ],
};

const WORK = [
  { name: "Founder landing", client: "Marlow Labs", tags: ["Framer", "Landing"] },
  { name: "Framer template 14", client: "Matter Templates", tags: ["Template", "Framer"] },
  { name: "Type foundry site", client: "Grotta Type", tags: ["Site", "Type", "Research"] },
];

function LabelsDemo() {
  return (
    <ul aria-label="Projects" className="grid w-full max-w-3xl gap-8 sm:grid-cols-3">
      {WORK.map((p) => (
        <li key={p.name} className="grid content-start gap-4">
          <div className="grid gap-1">
            <span className="text-body font-title text-fg">{p.name}</span>
            <span className="text-caption text-fg-subtle">{p.client}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {p.tags.map((t) => (
              <Tag key={t}>{t}</Tag>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

const STATES = [
  { tag: <Tag status="success">Live</Tag>, means: "Published and reachable. Also Passed and Synced." },
  { tag: <Tag status="warning">In review</Tag>, means: "Waiting on someone. Also Building and Stale." },
  { tag: <Tag status="danger">Failed</Tag>, means: "Needs action. Also Blocked and Overdue." },
  { tag: <Tag status="neutral">Draft</Tag>, means: "Nothing to report. Also Archived." },
  { tag: <Tag status="neutral">Idea</Tag>, means: "Not started. The word tells it from Draft." },
];

function StatusDemo() {
  return (
    <dl className="grid w-full max-w-xl gap-3">
      {STATES.map(({ tag, means }) => (
        <div key={means} className="grid grid-cols-[7.5rem_1fr] items-center gap-4 border-b border-line pb-3 last:border-b-0 last:pb-0">
          <dt className="flex">{tag}</dt>
          <dd className="text-small text-fg-subtle">{means}</dd>
        </div>
      ))}
    </dl>
  );
}

const DEPLOYS: { site: string; env: string; status: TagStatus; label: string; when: string }[] = [
  { site: "atelier-nord.com", env: "Production", status: "success", label: "Live", when: "2 min ago" },
  { site: "founder-landing.framer.website", env: "Preview", status: "warning", label: "Building", when: "Just now" },
  { site: "gallery-identity.framer.website", env: "Preview", status: "danger", label: "Failed", when: "1 h ago" },
];

function DeploysDemo() {
  return (
    <ul aria-label="Recent deploys" className="w-full max-w-2xl min-w-0 rounded-surface p-1 shadow-[inset_0_0_0_1px_var(--line)]">
      {DEPLOYS.map((d) => (
        <li
          key={d.site}
          className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-4 last:border-b-0"
        >
          <span className="min-w-0 basis-full truncate text-body font-title text-fg sm:flex-1 sm:basis-0">{d.site}</span>
          <span className="flex sm:w-24">
            <Tag>{d.env}</Tag>
          </span>
          <span className="flex sm:w-24">
            <Tag status={d.status}>{d.label}</Tag>
          </span>
          <span className="ml-auto text-right text-caption text-fg-subtle sm:ml-0 sm:w-20">{d.when}</span>
        </li>
      ))}
    </ul>
  );
}

/** Tags in a field: Enter adds what you typed, the × removes one, and Backspace with nothing typed removes the last. */
function TagFieldDemo({ label, start, placeholder }: { label: string; start: string[]; placeholder: string }) {
  const [tags, setTags] = useState(start);
  const [said, setSaid] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const remove = (t: string) => {
    setTags((all) => all.filter((x) => x !== t));
    setSaid(`Removed ${t}`);
    input.current?.focus();
  };
  return (
    <div className="grid w-full max-w-md gap-1.5">
      <label htmlFor={id} className="text-small text-fg-muted">
        {label}
      </label>
      <div className="flex min-h-control-md flex-wrap items-center gap-1.5 rounded-control bg-field px-2 py-1.5 shadow-[inset_0_0_0_1px_var(--line-control),var(--field-shade)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus">
        {tags.map((t) => (
          <Tag key={t} onRemove={() => remove(t)}>
            {t}
          </Tag>
        ))}
        <input
          ref={input}
          id={id}
          placeholder={placeholder}
          className="h-6 min-w-24 flex-1 bg-transparent px-1 text-body text-fg outline-none placeholder:text-fg-subtle"
          onKeyDown={(e) => {
            const v = e.currentTarget.value.trim();
            if (e.key === "Enter" && v) {
              e.preventDefault();
              if (!tags.includes(v)) setTags([...tags, v]);
              setSaid(`Added ${v}`);
              e.currentTarget.value = "";
            } else if (e.key === "Backspace" && !e.currentTarget.value && tags.length) {
              remove(tags[tags.length - 1]!);
            }
          }}
        />
      </div>
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}

function LabelsFieldDemo() {
  return <TagFieldDemo label="Labels" start={["Billing", "Q1"]} placeholder="Add a label" />;
}

/* ---------- Device's own (plans/024, phase 3): a recorder's takes, their states, labels and exports ---------- */

const TAKES = [
  { name: "take_04.wav", scene: "Scene A · by the road", tags: ["Interview", "Lavalier"] },
  { name: "take_03.wav", scene: "Scene A · the kitchen", tags: ["Room tone", "Stereo"] },
  { name: "take_02.wav", scene: "Scene B · the marsh", tags: ["Ambience", "Stereo", "Dawn"] },
];

function TakeLabelsDemo() {
  return (
    <ul aria-label="Takes" className="grid w-full max-w-3xl gap-8 sm:grid-cols-3">
      {TAKES.map((t) => (
        <li key={t.name} className="grid content-start gap-4">
          <div className="grid gap-1">
            <span className="text-body font-title text-fg">{t.name}</span>
            <span className="text-caption text-fg-subtle">{t.scene}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {t.tags.map((tag) => (
              <Tag key={tag}>{tag}</Tag>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

const TAKE_STATES = [
  { tag: <Tag status="success">Saved</Tag>, means: "On the card and backed up. Also Exported and Synced." },
  { tag: <Tag status="warning">Copying</Tag>, means: "Under way. Also Indexing and Queued." },
  { tag: <Tag status="danger">Failed</Tag>, means: "Needs a hand. Also Clipped and Card full." },
  { tag: <Tag status="neutral">Scratch</Tag>, means: "Nothing to report. Also Archived." },
  { tag: <Tag status="neutral">Planned</Tag>, means: "Not recorded yet. The word tells it from Scratch." },
];

function TakeStatusDemo() {
  return (
    <dl className="grid w-full max-w-xl gap-3">
      {TAKE_STATES.map(({ tag, means }) => (
        <div key={means} className="grid grid-cols-[7.5rem_1fr] items-center gap-4 border-b border-line pb-3 last:border-b-0 last:pb-0">
          <dt className="flex">{tag}</dt>
          <dd className="text-small text-fg-subtle">{means}</dd>
        </div>
      ))}
    </dl>
  );
}

function TakeTagsDemo() {
  return <TagFieldDemo label="Take tags" start={["Interview", "Lavalier"]} placeholder="Add a tag" />;
}

const EXPORTS: { file: string; to: string; status: TagStatus; label: string; when: string }[] = [
  { file: "take_04.wav", to: "Card A", status: "success", label: "Saved", when: "2 min ago" },
  { file: "take_04.mp3", to: "Phone", status: "warning", label: "Copying", when: "Just now" },
  { file: "take_03.wav", to: "Card B", status: "danger", label: "Failed", when: "1 h ago" },
];

function ExportsDemo() {
  return (
    <ul aria-label="Recent exports" className="w-full max-w-2xl min-w-0 rounded-surface p-1 shadow-[inset_0_0_0_1px_var(--line)]">
      {EXPORTS.map((x) => (
        <li key={x.file} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-4 last:border-b-0">
          <span className="min-w-0 basis-full truncate text-body font-title text-fg sm:flex-1 sm:basis-0">{x.file}</span>
          <span className="flex sm:w-24">
            <Tag>{x.to}</Tag>
          </span>
          <span className="flex sm:w-24">
            <Tag status={x.status}>{x.label}</Tag>
          </span>
          <span className="ml-auto text-right text-caption text-fg-subtle sm:ml-0 sm:w-20">{x.when}</span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Flat's own (plans/024, phase 3): a small site's posts and its letter ---------- */

const POSTS = [
  { name: "Open water", series: "Spring series · 4 min read", tags: ["Coast", "Long exposure"] },
  { name: "What the garden did", series: "The garden · 5 min read", tags: ["Garden", "Rain"] },
  { name: "Drawing the tide line", series: "Pencil studies · 4 min read", tags: ["Drawing", "Coast", "Notes"] },
];

function PostLabelsDemo() {
  return (
    <ul aria-label="Posts" className="grid w-full max-w-3xl gap-8 sm:grid-cols-3">
      {POSTS.map((p) => (
        <li key={p.name} className="grid content-start gap-4">
          <div className="grid gap-1">
            <span className="text-body font-title text-fg">{p.name}</span>
            <span className="text-caption text-fg-subtle">{p.series}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {p.tags.map((t) => (
              <Tag key={t}>{t}</Tag>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

const POST_STATES = [
  { tag: <Tag status="success">Published</Tag>, means: "On the site for every reader. Also Sent and Confirmed." },
  { tag: <Tag status="warning">Scheduled</Tag>, means: "Goes out on its own. Also Sending and Paused." },
  { tag: <Tag status="danger">Bounced</Tag>, means: "Needs you. Also Failed and Too large." },
  { tag: <Tag status="neutral">Draft</Tag>, means: "Only you can see it. Also Hidden." },
  { tag: <Tag status="neutral">Idea</Tag>, means: "Not started. The word tells it from Draft." },
];

function PostStatusDemo() {
  return (
    <dl className="grid w-full max-w-xl gap-3">
      {POST_STATES.map(({ tag, means }) => (
        <div key={means} className="grid grid-cols-[7.5rem_1fr] items-center gap-4 border-b border-line pb-3 last:border-b-0 last:pb-0">
          <dt className="flex">{tag}</dt>
          <dd className="text-small text-fg-subtle">{means}</dd>
        </div>
      ))}
    </dl>
  );
}

const LETTERS: { issue: string; to: string; status: TagStatus; label: string; when: string }[] = [
  { issue: "Issue thirteen, a red sun in March", to: "Every reader", status: "success", label: "Sent", when: "Friday" },
  { issue: "Issue fourteen, the last of the spring series", to: "Every reader", status: "warning", label: "Scheduled", when: "Fri 9:00" },
  { issue: "Welcome letter", to: "Three readers", status: "danger", label: "Bounced", when: "1 h ago" },
];

function LettersDemo() {
  return (
    <ul aria-label="Recent letters" className="w-full max-w-2xl min-w-0 rounded-surface p-1 shadow-[inset_0_0_0_1px_var(--line)]">
      {LETTERS.map((x) => (
        <li key={x.issue} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-4 last:border-b-0">
          <span className="min-w-0 basis-full truncate text-body font-title text-fg sm:flex-1 sm:basis-0">{x.issue}</span>
          <span className="flex sm:w-24">
            <Tag>{x.to}</Tag>
          </span>
          <span className="flex sm:w-24">
            <Tag status={x.status}>{x.label}</Tag>
          </span>
          <span className="ml-auto text-right text-caption text-fg-subtle sm:ml-0 sm:w-20">{x.when}</span>
        </li>
      ))}
    </ul>
  );
}

export default function TagPage() {
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="Labels"
        caption="The word leads: grey words on a soft tint, 24px tall at the control radius, with no border and no icon. A tag names a kind or a platform and never asks to be pressed. Nothing moves."
        align="start"
        code="LabelsDemo"
        byWorld={{
          flat: { demo: <PostLabelsDemo />, code: "PostLabelsDemo" },
          device: {
            demo: <TakeLabelsDemo />,
            code: "TakeLabelsDemo",
            caption:
              "A recorder's takes, each with the kind of sound and the mic. A plain tag is the word engraved in capitals on a small plate, at the control radius. It names a kind and never asks to be pressed. Nothing moves.",
          },
        }}
      >
        <LabelsDemo />
      </Stage>

      <Stage
        title="Status"
        caption="A status tag puts its mark beside the word, and only the mark takes the colour, so a row of tags stays calm. Every tag says its state in words, and neutral Draft and Idea differ by theirs."
        code="StatusDemo"
        byWorld={{
          flat: { demo: <PostStatusDemo />, code: "PostStatusDemo" },
          device: {
            demo: <TakeStatusDemo />,
            code: "TakeStatusDemo",
            caption:
              "A take's state, as the chip says it: a glyph before the word, and a fault in red. The fill stays the tag's own, so a row of tags stays calm. Every tag says its state in words, and Scratch and Planned differ by theirs.",
          },
        }}
      >
        <StatusDemo />
      </Stage>

      <Stage
        title="Removable, in a field"
        caption="Hover a tag, or Tab to it: its × shows, named for its tag (Remove Billing). On a touch screen the × always shows, at 44px. Type a label and press Enter to add it; press Backspace with nothing typed to remove the last one. Focus stays in the field."
        align="start"
        code="LabelsFieldDemo"
        byWorld={{ device: { demo: <TakeTagsDemo />, code: "TakeTagsDemo" } }}
      >
        <LabelsFieldDemo />
      </Stage>

      <Stage
        title="In a list of deploys"
        caption="A plain tag says where a build went and a status tag says how it did. Read in greyscale, the words still tell the story."
        align="start"
        code="DeploysDemo"
        byWorld={{
          flat: {
            demo: <LettersDemo />,
            title: "In a list of letters",
            code: "LettersDemo",
            caption: "A plain tag says who a letter went to and a status tag says how it did. Read in greyscale, the words still tell the story.",
          },
          device: {
            demo: <ExportsDemo />,
            title: "In a list of exports",
            code: "ExportsDemo",
            caption: "A plain tag says where a take went and a status tag says how it did. Read in greyscale, the words still tell the story.",
          },
        }}
      >
        <DeploysDemo />
      </Stage>

      <TryIt of="Tag" component={Tag} props={{ children: "In review" }} />
    </Page>
  );
}
