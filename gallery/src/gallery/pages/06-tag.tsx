import { Tag, type TagHue, type TagStatus } from "@/components/tag";
import { TokenInput } from "@/components/token-input";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "tag",
  title: "Tag",
  lede: "A small label that names, files or reports.",
  order: 3.08, group: "Selection",
  worlds: ["press", "device", "plain", "rack", "heat", "quiet", "calm"],
  summary:
    "A small label that names a thing, files it under a category or reports its state. A status tag colors its text, never the fill, and always says the status in words. A category can take one of the five data hues. A value in a field, one you can lift back out, takes the raised prop. Nothing about it moves.",
  tiers: [],
};

export const docs: PageDocs = {
  components: ["tag"],
  exports: ["Tag"],
  usage: `import { Tag, type TagStatus } from "@/components/tag";

// A plain label: the kind of thing, the client, the platform.
<Tag>Framer</Tag>

// A status: the text takes the status color, never the fill.
<Tag status="success">Live</Tag>
<Tag status="warning">In review</Tag>
<Tag status="danger">Failed</Tag>

// Neutral for states with no color. Two of them differ by their words.
<Tag status="neutral">Draft</Tag>
<Tag status="neutral">Idea</Tag>

// A category, filed under one of the five data hues: a tint and the hue's text tone.
<Tag hue="amber">Finance</Tag>
<Tag hue="blue">Clients</Tag>

// A value in a field that you can lift back out: a raised block. Combobox draws its picks this way.
<Tag raised>Identity</Tag>`,
  use: [
    "A short word names what something is: a kind (Framer, Landing), a client or a platform.",
    "A state is worth scanning for in a list: Live, In review, Failed. Put the tag next to the thing it describes.",
    "The label is one or two words. A tag never wraps, so a longer one runs out of room.",
    "Several tags sit on one item, such as a project card. Keep one status tag and let the rest be plain.",
    "Items fall into a few categories that people sort by eye, such as mail labels. Give each category one hue and keep it everywhere in the view.",
    "A value sits in a field and can be taken out again, as in a token field of your own. Pass the raised prop, so it reads as a value you can take back out.",
  ],
  skip: [
    "People press it to filter or select. Use the filter chips in List and cards, or a Button, because a tag is not a control and takes no focus.",
    "It would hold a sentence, or something that needs to be read. Put it in body text.",
    "It tells someone what just happened, such as saved or failed. Use Toast.",
    "It names a keyboard shortcut. Use Kbd.",
    "You want the accent. There is no accent tag, because the accent changes per project and its text is not promised 4.5:1 for caption text. A category takes a data hue instead.",
    "Every item gets its own hue, or the hue is only there to brighten the row. A hue carries a category (R7): with more than five categories, leave them plain.",
  ],
  keyboard: [[["Tab"], "Skips it. A tag is a label, so it never takes focus and has no key of its own."]],
  a11y: [
    "A tag is a plain span of text, so a screen reader reads its label like any other text.",
    "The status is the word, never the color alone. Write \"Failed\", not \"Red\", and check that the label would still make sense in grayscale.",
    "Every status color reaches 4.5:1 on the tag's block in light and dark, so the caption text is readable.",
    "A hue tag's text is the hue's text tone, which reaches 4.5:1 on its own tint in light and dark (check.mjs checks every pair). The category is in the word, so the hue is never the only signal.",
    "At 24px a tag is too small to be a touch target. If it must be pressed, build a chip or a Button at 32 or 44px.",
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

const LABELS: { name: string; hue: TagHue; mail: string; from: string }[] = [
  { name: "Finance", hue: "amber", mail: "Invoice #4821 is ready", from: "Stripe" },
  { name: "Clients", hue: "blue", mail: "Round two of the landing page", from: "Marlow Labs" },
  { name: "Hiring", hue: "teal", mail: "Portfolio for the motion role", from: "Ines Duarte" },
  { name: "Press", hue: "violet", mail: "Feature on studio tools", from: "Sidebar Weekly" },
  { name: "Finance", hue: "amber", mail: "March statement", from: "Ramp" },
];

function RaisedDemo() {
  return (
    <div className="grid w-full max-w-md gap-6">
      <div className="flex flex-wrap gap-2">
        <Tag raised>Identity</Tag>
        <Tag raised>Framer</Tag>
        <Tag raised>Type</Tag>
      </div>
      <TokenInput label="Project tags" defaultValue={["Identity", "Framer", "Type"]} placeholder="Add a tag" />
    </div>
  );
}

function CategoriesDemo() {
  return (
    <ul aria-label="Inbox" className="w-full max-w-2xl">
      {LABELS.map((m) => (
        <li key={m.mail} className="flex items-center gap-4 border-b border-line py-3 last:border-b-0">
          <span className="w-28 shrink-0 truncate text-small text-fg">{m.from}</span>
          <span className="w-0 min-w-0 flex-1 truncate text-small text-fg-subtle">{m.mail}</span>
          <Tag hue={m.hue}>{m.name}</Tag>
        </li>
      ))}
    </ul>
  );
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

const FILED: { name: string; hue: TagHue; take: string; note: string }[] = [
  { name: "Interviews", hue: "amber", take: "take_04.wav", note: "Nina, by the road, first question" },
  { name: "Ambience", hue: "blue", take: "take_02.wav", note: "The marsh at dawn, 20 minutes" },
  { name: "Room tone", hue: "teal", take: "take_03.wav", note: "The kitchen, with the fridge off" },
  { name: "Foley", hue: "violet", take: "take_06.wav", note: "Footsteps on gravel, three passes" },
  { name: "Interviews", hue: "amber", take: "take_05.wav", note: "Nina, the second answer" },
];

function FiledTakesDemo() {
  return (
    <ul aria-label="Takes by label" className="w-full max-w-2xl">
      {FILED.map((t) => (
        <li key={t.take} className="flex items-center gap-4 border-b border-line py-3 last:border-b-0">
          <span className="w-28 shrink-0 truncate text-small text-fg">{t.take}</span>
          <span className="w-0 min-w-0 flex-1 truncate text-small text-fg-subtle">{t.note}</span>
          <Tag hue={t.hue}>{t.name}</Tag>
        </li>
      ))}
    </ul>
  );
}

function TakeTagsDemo() {
  return (
    <div className="grid w-full max-w-md gap-6">
      <div className="flex flex-wrap gap-2">
        <Tag raised>Interview</Tag>
        <Tag raised>Lavalier</Tag>
        <Tag raised>Scene A</Tag>
      </div>
      <TokenInput label="Take tags" defaultValue={["Interview", "Lavalier", "Scene A"]} placeholder="Add a tag" />
    </div>
  );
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
  { issue: "Issue 13, a red sun in March", to: "412 readers", status: "success", label: "Sent", when: "Friday" },
  { issue: "Issue 14, the last of the spring series", to: "412 readers", status: "warning", label: "Scheduled", when: "Fri 9:00" },
  { issue: "Welcome letter", to: "3 readers", status: "danger", label: "Bounced", when: "1 h ago" },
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
        caption="A plain tag is 24px tall at the control radius: in Press a small block with a lit top edge, its word on the face, in the sans at the caption size and the label weight in fg-muted; in Depth the word in a grey pill; in Device the word engraved in capitals on a small plate. It names a kind or a platform and never asks to be pressed. Nothing moves."
        align="start"
        code="LabelsDemo"
        byWorld={{
          flat: {
            demo: <PostLabelsDemo />,
            code: "PostLabelsDemo",
            caption:
              "A plain tag is 24px tall at the control radius: the word in a pill, in the sans at the caption size and the label weight in fg-muted. The pill is white on the grey ground and the grey bubble inside a card. It names a kind or a platform and never asks to be pressed. Nothing moves.",
          },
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
        caption="Only the text takes the status color. The fill stays the tag's own, so a row of tags stays calm. Device adds a lamp in the status color, but every tag says its state in words, and neutral Draft and Idea differ by theirs."
        code="StatusDemo"
        byWorld={{
          flat: {
            demo: <PostStatusDemo />,
            code: "PostStatusDemo",
            caption:
              "A status is a small circle in the status color and its word in the ink, with no pill, so a row of tags stays calm. The color sits only on the circle; every tag says its state in words, and neutral Draft and Idea differ by theirs.",
          },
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
        title="Categories"
        caption="A hue tag files mail under a label. Each label keeps one of the five data hues everywhere in the view, so Finance reads as amber at a glance, and the word still says it. The fill is the hue's tint and the text its text tone, so it stays readable in both themes."
        align="start"
        code="CategoriesDemo"
        byWorld={{
          device: {
            demo: <FiledTakesDemo />,
            code: "FiledTakesDemo",
            caption:
              "A hue tag files a take under a label. Device has no data hues, so each label is the body's ink and its word says which it is, the same everywhere in the view.",
          },
        }}
      >
        <CategoriesDemo />
      </Stage>

      <Stage
        title="Raised, in a field"
        caption="A value someone put in a field and can lift back out is the raised block: the block's fill and its lift, the label in fg, and corners 2px tighter than the field's so they sit concentric inside it. Combobox draws its picks this way, standing up out of the cut. A disabled field lays them flat again."
        align="start"
        code="RaisedDemo"
        byWorld={{ device: { demo: <TakeTagsDemo />, code: "TakeTagsDemo" } }}
      >
        <RaisedDemo />
      </Stage>

      <Stage
        title="In a list of deploys"
        caption="A plain tag says where a build went and a status tag says how it did. Read in grayscale, the words still tell the story."
        align="start"
        code="DeploysDemo"
        byWorld={{
          flat: {
            demo: <LettersDemo />,
            title: "In a list of letters",
            code: "LettersDemo",
            caption: "A plain tag says who a letter went to and a status tag says how it did. Read in grayscale, the words still tell the story.",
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
