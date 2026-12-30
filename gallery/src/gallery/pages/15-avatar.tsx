import type { ReactNode } from "react";
import { BrexLogo, StripeLogo, VercelLogo } from "@/components/brand-logos";
import { Avatar, AvatarGroup, type AvatarStatus } from "@/components/avatar";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "avatar",
  title: "Avatar",
  lede: "A face for a person or a company.",
  order: 7.04,
  group: "Layout",
  summary:
    "A face for a person, a client or a company: a photo when there is one, else initials on a colour the name picks, the same one everywhere. A status dot shows only when you say whether they are there, and the word is in the avatar's name. A stack shows three and a count, and every name is in its label. Nothing about it moves.",
  summaryByWorld: {
    matte:
      "A face for a person, a client or a company: a photo when there is one, else a small bright painting made from the name, the same one everywhere. A company keeps its mark or grey initials. A status dot shows only when you say whether they are there, and the word is in the avatar's name. A stack shows three and a count, and every name is in its label.",
  },
  tiers: [],
};

export const docs: PageDocs = {
  components: ["avatar", "brand-logos"],
  exports: ["Avatar", "AvatarGroup"],
  usage: `import { Avatar, AvatarGroup } from "@/components/avatar";

// Initials, on a colour that comes from the name. The same name gets the same colour everywhere.
<Avatar name="Ines Duarte" />

// The name is written beside it, so hide the avatar from screen readers like any other element.
<div className="flex items-center gap-3">
  <Avatar name="Stripe" aria-hidden />
  <span>Stripe</span>
</div>

// Presence: a dot, and the word in its name ("Ines Duarte, online"). src takes a photo.
<Avatar name="Ines Duarte" status="online" size="lg" />

// A stack shows three and a count. Pass the first few and the total.
<AvatarGroup total={26}>
  <Avatar name="Ines Duarte" />
  <Avatar name="Tomas Berg" />
  <Avatar name="Ava Okafor" />
</AvatarGroup>`,
  use: [
    "A person, a client or a company needs a face: a list of senders, an owner column, a profile header.",
    "A row of names is easier to scan with a mark beside each one. The colour is the same every time, so the eye learns it.",
    "A project card shows who works on it. A stack shows three and counts the rest.",
    "You only have a name. Initials on a colour are a finished mark, not a placeholder, and a photo can replace them later.",
    "Whether someone is there matters to the task: a chat, a call, an assignee picker. Set `status`.",
  ],
  skip: [
    "Presence does not matter. Leave `status` out: a dot that is always there is noise.",
    "The mark would say how a thing stands, such as live or failed. Use a Tag with a status. The dot is for a person's presence only.",
    "You need every person told apart by colour alone. Five colours cannot do it, so two names can share one. Keep the name beside the avatar, or use photos.",
    "It would decorate a heading or a button. An avatar means a who, so use an icon for anything else.",
    "The avatar itself must open a profile. Wrap it in a link or a Button yourself, because an Avatar takes no focus and has no hover.",
  ],
  keyboard: [[["Tab"], "Skips it. An avatar is a mark, so it never takes focus and has no key of its own."]],
  a11y: [
    "A company (`company`) reads the same, by its name. Its mark is decoration inside the image, and in forced colours it is drawn in the text colour.",
    "An avatar is one image named by the name, so a screen reader says \"Ines Duarte\". With a status it says \"Ines Duarte, online\": the word is part of the name, and the dot is never the only signal. Offline is a hollow dot.",
    "When the name is written beside the avatar, set aria-hidden on it, and the name is read once.",
    "A stack is one image whose label lists every name and the rest: \"Ines Duarte, Tomas Berg, Ava Okafor and 23 more\". Its faces are not read again.",
    "The initials are the colour's text tone on its tint, which reaches 4.5:1 in light and dark (check.mjs checks every pair). The colour is never the only signal: the initials say who it is.",
    "A photo gets an inset hairline, so a white photo keeps its edge on a white card. A photo that fails to load falls back to the initials.",
    "Nothing moves and nothing takes focus. At 24px an avatar is too small to press, so if it must be a control, give the control a 32 or 44px target.",
  ],
};

const SENDERS = [
  { name: "Stripe", subject: "Invoice #4821 is ready", when: "9:41" },
  { name: "Ramp", subject: "Your March statement", when: "9:12" },
  { name: "Brex", subject: "Card limit raised to 25,000 USD", when: "Yesterday" },
  { name: "Sidebar Weekly", subject: "Feature on studio tools", when: "Yesterday" },
  { name: "Vercel", subject: "Deploy ready: founder-landing", when: "Mon" },
];

function InboxDemo() {
  return (
    <ul aria-label="Inbox" className="w-full max-w-2xl">
      {SENDERS.map((m) => (
        <li key={m.name} className="flex items-center gap-4 border-b border-line py-3 last:border-b-0">
          <Avatar name={m.name} aria-hidden />
          <div className="grid min-w-0 flex-1 gap-1 sm:flex sm:items-center sm:gap-4">
            <span className="truncate text-small font-title text-fg sm:w-28 sm:shrink-0">{m.name}</span>
            <span className="truncate text-small text-fg-subtle sm:min-w-0 sm:flex-1">{m.subject}</span>
          </div>
          <span className="shrink-0 tabular-nums text-caption font-normal text-fg-subtle">{m.when}</span>
        </li>
      ))}
    </ul>
  );
}
const TEAM = ["Ines Duarte", "Tomas Berg", "Priya Nair", "Eli Brandt", "Ava Okafor", "Hana Ito"];

const STATUSES: AvatarStatus[] = ["online", "away", "busy", "offline"];

/** The same inbox where a sender is a company: its mark on white, or a grey initial when there is none. */
function CompanyInboxDemo() {
  const marks: Record<string, ReactNode> = { Stripe: <StripeLogo />, Brex: <BrexLogo />, Vercel: <VercelLogo /> };
  return (
    <ul aria-label="Inbox" className="w-full max-w-2xl">
      {SENDERS.map((m) => (
        <li key={m.name} className="flex items-center gap-4 border-b border-line py-3 last:border-b-0">
          <Avatar name={m.name} company={marks[m.name] ?? true} aria-hidden />
          <div className="grid min-w-0 flex-1 gap-1 sm:flex sm:items-center sm:gap-4">
            <span className="truncate text-small font-title text-fg sm:w-28 sm:shrink-0">{m.name}</span>
            <span className="truncate text-small text-fg-subtle sm:min-w-0 sm:flex-1">{m.subject}</span>
          </div>
          <span className="shrink-0 tabular-nums text-caption font-normal text-fg-subtle">{m.when}</span>
        </li>
      ))}
    </ul>
  );
}

function SizesAndStatusDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-8">
      <div className="flex flex-wrap items-end gap-8">
        {(["sm", "md", "lg"] as const).map((size, i) => (
          <div key={size} className="grid justify-items-center gap-2">
            <Avatar name="Ines Duarte" size={size} />
            <span className="tabular-nums text-caption font-normal text-fg-subtle">{["24", "32", "44"][i]}</span>
          </div>
        ))}
      </div>
      <ul aria-label="Status" className="flex flex-wrap gap-8">
        {STATUSES.map((status) => (
          <li key={status} className="grid justify-items-center gap-2">
            {/* The word under the face says the status, so the face is hidden from a screen reader: it hears "Ines Duarte, online" once. */}
            <Avatar name="Ines Duarte" size="lg" status={status} aria-hidden="true" />
            <span className="text-caption font-normal text-fg-subtle">
              <span className="sr-only">Ines Duarte, </span>
              {status}
            </span>
          </li>
        ))}
        <li className="grid justify-items-center gap-2">
          <Avatar name="Tomas Berg" size="lg" aria-hidden="true" />
          <span className="text-caption font-normal text-fg-subtle">
            <span className="sr-only">Tomas Berg, </span>
            no status
          </span>
        </li>
      </ul>
    </div>
  );
}

function PresenceDemo() {
  const people: { name: string; status: AvatarStatus; role: string }[] = [
    { name: "Ines Duarte", status: "online", role: "Design lead" },
    { name: "Tomas Berg", status: "away", role: "Engineering" },
    { name: "Priya Nair", status: "busy", role: "In a review" },
    { name: "Eli Brandt", status: "offline", role: "Back Monday" },
  ];
  return (
    <ul aria-label="Team" className="w-full max-w-2xl">
      {people.map((m) => (
        <li key={m.name} className="flex items-center gap-4 border-b border-line py-3 last:border-b-0">
          <Avatar name={m.name} status={m.status} aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-small font-title text-fg">
            {m.name}
            <span className="sr-only">, {m.status}</span>
          </span>
          <span className="shrink-0 text-small text-fg-subtle">{m.role}</span>
        </li>
      ))}
    </ul>
  );
}

function TeamDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-8">
      <div className="matter-raised flex flex-wrap items-center justify-between gap-4 rounded-surface p-4">
        <div className="grid min-w-0 grow basis-24 gap-1">
          <span className="truncate text-body font-title text-fg">Founder landing</span>
          <span className="truncate text-small text-fg-subtle">Marlow Labs, in review</span>
        </div>
        <AvatarGroup total={26} className="max-w-full shrink-0">
          {TEAM.map((name) => (
            <Avatar key={name} name={name} />
          ))}
        </AvatarGroup>
      </div>
      <div className="flex flex-wrap items-center gap-8">
        {(["sm", "md", "lg"] as const).map((size) => (
          <AvatarGroup key={size} size={size}>
            {TEAM.slice(0, 2).map((name) => (
              <Avatar key={name} name={name} />
            ))}
          </AvatarGroup>
        ))}
      </div>
    </div>
  );
}

/* Small inline SVG portraits stand in for photos, so the page never fetches an image. */
function portrait(background: string, skin: string, hair: string, shirt: string) {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='${background}'/>` +
    `<path d='M10 64c0-13 9-21 22-21s22 8 22 21z' fill='${shirt}'/>` +
    `<circle cx='32' cy='27' r='11' fill='${skin}'/>` +
    `<path d='M20 27c0-9 5-14 13-14s12 5 11 14c-3-5-7-7-12-7s-9 2-12 7z' fill='${hair}'/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const INES = portrait("lightsteelblue", "burlywood", "saddlebrown", "slategray");
const TOMAS = portrait("white", "peru", "black", "darkolivegreen");
const BROKEN = "data:image/png;base64,AAAA";

function PhotosDemo() {
  return (
    <ul aria-label="Photos" className="flex flex-wrap items-start gap-8">
      <li className="grid justify-items-center gap-2">
        <Avatar name="Ines Duarte" src={INES} size="lg" />
        <span className="text-caption font-normal text-fg-subtle">photo</span>
      </li>
      <li className="grid justify-items-center gap-2">
        <Avatar name="Tomas Berg" src={TOMAS} size="lg" />
        <span className="text-caption font-normal text-fg-subtle">white photo</span>
      </li>
      <li className="grid justify-items-center gap-2">
        <Avatar name="Ava Okafor" src={BROKEN} size="lg" />
        <span className="text-caption font-normal text-fg-subtle">fails to load</span>
      </li>
      <li className="grid justify-items-center gap-2">
        <AvatarGroup size="lg">
          <Avatar name="Ines Duarte" src={INES} />
          <Avatar name="Tomas Berg" src={TOMAS} />
          <Avatar name="Priya Nair" />
        </AvatarGroup>
        <span className="text-caption font-normal text-fg-subtle">mixed</span>
      </li>
    </ul>
  );
}

/* ---------- Device's own (plans/024, phase 3): the crew on a take, by name ---------- */

const TAKE_ACTIVITY = [
  { name: "Ines Duarte", did: "Shared take_04.wav", when: "9:41" },
  { name: "Tomas Berg", did: "Kept Scene 12, take 3", when: "9:12" },
  { name: "Ava Okafor", did: "Signed the sound report for Card A", when: "Yesterday" },
  { name: "Rui Matos", did: "Bounced Mix · take_04 at −14 LUFS", when: "Yesterday" },
  { name: "Lena Voss", did: "Jammed timecode at 25 fps", when: "Mon" },
];

function TakeActivityDemo() {
  return (
    <ul aria-label="Activity on Scene 12" className="w-full max-w-2xl">
      {TAKE_ACTIVITY.map((m) => (
        <li key={m.name} className="flex items-center gap-4 border-b border-line py-3 last:border-b-0">
          <Avatar name={m.name} aria-hidden />
          <div className="grid min-w-0 flex-1 gap-1 sm:flex sm:items-center sm:gap-4">
            <span className="truncate text-small font-title text-fg sm:w-28 sm:shrink-0">{m.name}</span>
            <span className="truncate text-small text-fg-subtle sm:min-w-0 sm:flex-1">{m.did}</span>
          </div>
          <span className="shrink-0 tabular-nums text-caption font-normal text-fg-subtle">{m.when}</span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Flat's own (plans/024, phase 3): the readers who wrote back ---------- */

const REPLIES = [
  { name: "Mara Lindqvist", said: "The dusk picture is going on my wall.", when: "9:41" },
  { name: "Tomas Berg", said: "Which pier was this? I want to walk there.", when: "9:12" },
  { name: "Ava Okafor", said: "Shared it with my dad, who fishes there.", when: "Yesterday" },
  { name: "Rui Matos", said: "More of the slow brush ones, please.", when: "Yesterday" },
  { name: "Lena Voss", said: "First letter I have read to the end in months.", when: "Mon" },
];

function RepliesDemo() {
  return (
    <ul aria-label="Replies to issue 13" className="w-full max-w-2xl">
      {REPLIES.map((m) => (
        <li key={m.name} className="flex items-center gap-4 border-b border-line py-3 last:border-b-0">
          <Avatar name={m.name} aria-hidden />
          <div className="grid min-w-0 flex-1 gap-1 sm:flex sm:items-center sm:gap-4">
            <span className="truncate text-small font-title text-fg sm:w-28 sm:shrink-0">{m.name}</span>
            <span className="truncate text-small text-fg-subtle sm:min-w-0 sm:flex-1">{m.said}</span>
          </div>
          <span className="shrink-0 tabular-nums text-caption font-normal text-fg-subtle">{m.when}</span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- the overview's tile ---------- */

const TILE_TEAM = ["Ines Duarte", "Tomas Berg", "Ava Okafor", "Rui Matos", "Lena Voss"];

function AvatarTile() {
  return (
    <div className="grid justify-items-center gap-4">
      <AvatarGroup total={26} size="lg">
        {TILE_TEAM.map((n) => (
          <Avatar key={n} name={n} />
        ))}
      </AvatarGroup>
      <div className="flex items-center gap-3">
        <Avatar name="Ines Duarte" status="online" aria-hidden />
        <span className="grid">
          <span className="text-small font-title text-fg">Ines Duarte</span>
          <span className="text-caption font-normal text-fg-subtle">Design lead, online</span>
        </span>
      </div>
    </div>
  );
}

export default function AvatarPage() {
  return (
    <Page meta={meta} docs={docs} tile={<AvatarTile />}>
      <Stage
        title="Senders in an inbox"
        code="InboxDemo"
        byWorld={{
          matte: {
            demo: <CompanyInboxDemo />,
            code: "CompanyInboxDemo",
            caption:
              "Five senders, all companies. Stripe, Brex and Vercel show their own marks. Ramp and Sidebar Weekly have none here, so each is a quiet grey initial. The name is written beside each, so the avatar is hidden from screen readers.",
          },
          flat: {
            demo: <RepliesDemo />,
            title: "Readers who wrote back",
            code: "RepliesDemo",
            caption:
              "The replies to issue 13, newest first. The name is written beside each avatar, so the avatar is hidden from screen readers and the name is heard once. Each reader keeps the colour their name gives them, so Mara is the same colour here as in every other list. Nothing moves.",
          },
          device: {
            demo: <TakeActivityDemo />,
            title: "Who touched the take",
            code: "TakeActivityDemo",
            caption:
              "Who did what to Scene 12, newest first. The name is written beside each avatar, so the avatar is hidden from screen readers and the name is heard once. Each person keeps the mark their name gives them, so Ines is the same here as in every other list. Nothing moves.",
          },
        }}
        caption="The name is written beside each avatar, so the avatar is hidden from screen readers and the name is heard once. Each sender keeps the colour its name gives it, so Stripe is the same colour here as in every other list. The colour is who it is, not what the mail is about. Nothing moves."
      >
        <InboxDemo />
      </Stage>

      <Stage
        title="Sizes and presence"
        align="start"
        code="SizesAndStatusDemo"
        caption="Small is 24 for dense rows and md is 32 for list rows. Large is 44 for a profile header. The status dot appears only when you pass `status`, and the word is part of the avatar's name: a screen reader says &quot;Ines Duarte, online&quot;. Offline is a hollow dot, so no state is colour alone."
      >
        <SizesAndStatusDemo />
      </Stage>

      <Stage
        title="Who is here"
        align="start"
        code="PresenceDemo"
        caption="A team list where presence matters. The name is written beside each avatar, but here the avatar stays in the reading order so the status word is heard: &quot;Priya Nair, busy&quot;. Without a status the avatar would be hidden instead."
      >
        <PresenceDemo />
      </Stage>

      <Stage
        title="A team stack"
        align="start"
        code="TeamDemo"
        caption="A stack shows three faces overlapping by a quarter of their size, the first on top, then a count of the rest, taken from the total when only some are passed. Its label lists every name you gave it and then the rest, so a screen reader hears one sentence and no face twice. One face is cut out of the next, so it looks right on a card or on the page."
      >
        <TeamDemo />
      </Stage>

      <Stage
        title="Photos"
        align="start"
        code="PhotosDemo"
        caption="A photo fills the circle and a hairline sits over it, so a white photo keeps its edge. If the photo fails to load, the initials take its place. These portraits are small inline images, so the page fetches nothing."
      >
        <PhotosDemo />
      </Stage>

      <TryIt of="Avatar" component={Avatar} props={{ name: "Mira Halden", size: "lg", status: "online" }} controls={["name", "size", { name: "status", options: ["online", "away", "busy", "offline"], optional: true }]} />
    </Page>
  );
}
