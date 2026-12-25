import { useState } from "react";
import { BarList, type BarListItem } from "@/components/bar-list";
import { Kbd } from "@/components/kbd";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "bar-list",
  title: "Bar list",
  lede: "A ranked list with a thin bar for each share.",
  order: 10.05,
  group: "Charts",
  verbs: ["press"],
  summary:
    "A ranked list where each row carries a thin bar for its share: a label, a bar, a value in tabular figures and a change in words. The bars and values line up across rows, the list measures itself, and nothing about it moves.",
  fun: "Bars grow in rank order and their values count; change the data and rows slide past each other.",
  tiers: ["instant"],
};

export const docs: PageDocs = {
  components: ["bar-list"],
  exports: ["BarList"],
  usage: `import { BarList } from "@/components/bar-list";
import { Kbd } from "@/components/kbd";

// A ranked list. The label names it, and the bars share the largest value unless you pass max.
// unit is said after each number to screen readers: "Archive, 412 times".
<BarList
  label="Most-used shortcuts"
  unit={["time", "times"]}
  hue="blue"
  items={[
    { label: "Archive", value: 412, lead: <Kbd>E</Kbd> },
    { label: "Reply", value: 164, lead: <Kbd>R</Kbd> },
    { label: "Snooze", value: 31, lead: <Kbd>H</Kbd> },
  ]}
/>

// A change in words. The tone says whether it is good news, which is not the same as the direction.
<BarList
  label="Top repos"
  unit={["commit", "commits"]}
  items={[
    { label: "matter-studio/matter-design", value: 214, delta: "Up 15%", tone: "good" },
    { label: "matter-studio/halden-gallery", value: 168, delta: "Down 27%", tone: "bad" },
  ]}
/>

// A row with an href is a link. With onSelect, the other rows are buttons.
<BarList
  label="Pages by visits"
  unit={["visit", "visits"]}
  items={[{ label: "/work", value: 9870, href: "/work" }]}
  onSelect={(item, index) => track(item.label, index)}
/>`,
  use: [
    "A ranking is the point: top pages, most-used shortcuts, busiest repos, biggest clients. The bar shows each row's share, and the number gives the exact count.",
    "The rows have a short name, one number and perhaps a change. Add a lead (a key cap, an icon or a small avatar) when it helps the eye find the row.",
    "The list should work at any width. It measures its own box, so it fits a card, a sidebar and a phone.",
    "A row opens something. Give it an href or an onSelect and it becomes a link or a button.",
  ],
  skip: [
    "The numbers are the point and there are several columns. Use a Table, which lines up any number of columns.",
    "One value against a limit. Use a Meter, or a Gauge when the figure is the centerpiece.",
    "The shape over time matters. Use a Chart.",
    "More than a dozen rows. Show the top few and link to the rest, because a long ranking reads as noise.",
  ],
  keyboard: [
    [["Tab"], "Moves through the rows that are links or buttons. Static rows are skipped."],
    [["Enter"], "Follows a link row, or presses a button row."],
    [["Space"], "Presses a button row. A link row answers to Enter only."],
  ],
  a11y: [
    "The list is an ordered list named by its label, and each row is one item. A row reads as its label, its value with the unit and the change in words: \"Archive, 412 times\" or \"matter-studio/halden-gallery, 168 commits, Down 27%, bad news\".",
    "The bar is a picture of the number, so it is hidden from screen readers. The value is always written next to it.",
    "The lead is hidden from screen readers too. Put anything that matters in the label, because a key cap or an icon is not read.",
    "Color is never the only signal. A delta says the direction in words, and a hidden \"good news\" or \"bad news\" says what the green or the red shows. The hue of the bars is one meaning, the quantity.",
    "A link or button row is the whole row, at least 44px tall, with an inset focus ring in the focus color. A static row has no focus stop.",
    "Hover and press only change a fill, and nothing is revealed on hover, so touch loses nothing. Nothing moves, so there is nothing to reduce.",
  ],
};

function ShortcutsDemo() {
  return (
    <BarList
      className="w-full max-w-xl"
      label="Most-used shortcuts"
      unit={["time", "times"]}
      hue="blue"
      items={[
        { label: "Archive", value: 412, lead: <Kbd>E</Kbd> },
        {
          label: "Next and previous",
          value: 388,
          lead: (
            <>
              <Kbd>J</Kbd>
              <Kbd>K</Kbd>
            </>
          ),
        },
        { label: "Reply", value: 164, lead: <Kbd>R</Kbd> },
        { label: "Snooze", value: 31, lead: <Kbd>H</Kbd> },
      ]}
    />
  );
}

function RepoIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="text-fg-subtle"
    >
      <path d="M3.5 12.25V3.25a1.5 1.5 0 0 1 1.5-1.5h7.75v10.5H5a1.5 1.5 0 0 0-1.5 1.5v0A1.5 1.5 0 0 0 5 15.25h7.75" />
    </svg>
  );
}

const REPOS: BarListItem[] = [
  { label: "matter-studio/matter-design", value: 214, lead: <RepoIcon />, delta: "Up 15%", tone: "good" },
  { label: "matter-studio/halden-gallery", value: 168, lead: <RepoIcon />, delta: "Down 27%", tone: "bad" },
  { label: "matter-studio/marlow-launch", value: 131, lead: <RepoIcon />, delta: "Up 4%", tone: "good" },
  { label: "matter-studio/framer-templates", value: 96, lead: <RepoIcon />, delta: "No change" },
  { label: "matter-studio/atlas-portfolio", value: 42, lead: <RepoIcon />, delta: "Down 9%", tone: "bad" },
];

function ReposDemo() {
  return <BarList className="max-w-xl" label="Top repos by commits" unit={["commit", "commits"]} items={REPOS} />;
}

function PagesDemo() {
  return (
    <BarList
      className="w-full max-w-xl"
      label="Pages by visits"
      unit={["visit", "visits"]}
      items={[
        { label: "/", value: 18240, href: "#bar-list" },
        { label: "/work", value: 9870, href: "#bar-list" },
        { label: "/work/halden-gallery", value: 6415, href: "#bar-list" },
        { label: "/journal", value: 4102, href: "#bar-list" },
        { label: "/contact", value: 1236, href: "#bar-list" },
      ]}
    />
  );
}

function NarrowDemo() {
  const [opened, setOpened] = useState<string | null>(null);
  return (
    <div className="grid w-full max-w-[22.375rem] gap-4">
      <BarList label="Top repos by commits" unit={["commit", "commits"]} items={REPOS} onSelect={(item) => setOpened(item.label)} />
      <p aria-live="polite" className="min-h-5 text-caption font-normal text-fg-subtle">
        {opened ? `Opened ${opened}` : ""}
      </p>
    </div>
  );
}

const KINDS: BarListItem[] = [
  { label: "Video", value: 58, hue: "violet" },
  { label: "Images", value: 24, hue: "rose" },
  { label: "Documents", value: 9, hue: "blue" },
  { label: "Fonts", value: 3, hue: "amber" },
];

function KindsDemo() {
  return (
    <div className="w-full max-w-md">
      <BarList label="Storage by kind" items={KINDS} formatValue={(v) => `${v} GB`} max={100} />
    </div>
  );
}

/* ---------- the overview's tile ---------- */

function BarListTile() {
  return (
    <div className="w-full max-w-sm">
      <BarList
        label="Most-used shortcuts"
        unit={["time", "times"]}
        hue="blue"
        items={[
          { label: "Archive", value: 412, lead: <Kbd>E</Kbd> },
          { label: "Reply", value: 164, lead: <Kbd>R</Kbd> },
          { label: "Snooze", value: 31, lead: <Kbd>H</Kbd> },
        ]}
      />
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): the recorder's keys, scenes, takes and card, in the ink ---------- */

function RecorderKeysDemo() {
  return (
    <BarList
      className="w-full max-w-xl"
      label="Most-used keys on the recorder"
      unit={["press", "presses"]}
      items={[
        { label: "Record", value: 412, lead: <Kbd>R</Kbd> },
        {
          label: "Previous and next take",
          value: 388,
          lead: (
            <>
              <Kbd>[</Kbd>
              <Kbd>]</Kbd>
            </>
          ),
        },
        { label: "Slate", value: 164, lead: <Kbd>S</Kbd> },
        { label: "Mark", value: 31, lead: <Kbd>M</Kbd> },
      ]}
    />
  );
}

/** A slate, for a scene's row. */
function SlateIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="text-fg-subtle"
    >
      <path d="M2.25 6.75h11.5v6.5a1 1 0 0 1-1 1h-9.5a1 1 0 0 1-1-1zM2.25 6.75l.5-3.5 10.5-1.5.5 3.5M6 2.75l1.5 3M10 2.25l1.5 3" />
    </svg>
  );
}

const SCENE_ROWS: BarListItem[] = [
  { label: "Scene 12", value: 214, lead: <SlateIcon />, delta: "Up 15%", tone: "good" },
  { label: "Scene 13", value: 168, lead: <SlateIcon />, delta: "Down 27%", tone: "bad" },
  { label: "Room tone", value: 131, lead: <SlateIcon />, delta: "Up 4%", tone: "good" },
  { label: "Foley", value: 96, lead: <SlateIcon />, delta: "No change" },
  { label: "Field", value: 42, lead: <SlateIcon />, delta: "Down 9%", tone: "bad" },
];

function ScenesDemo() {
  return <BarList className="max-w-xl" label="Scenes by takes kept" unit={["take", "takes"]} items={SCENE_ROWS} />;
}

function TakePlaysDemo() {
  return (
    <BarList
      className="w-full max-w-xl"
      label="Takes by plays in the library"
      unit={["play", "plays"]}
      items={[
        { label: "take_04.wav", value: 1824, href: "#bar-list" },
        { label: "Mix · take_04", value: 987, href: "#bar-list" },
        { label: "dawn_chorus.wav", value: 641, href: "#bar-list" },
        { label: "room_tone_01.wav", value: 410, href: "#bar-list" },
        { label: "take_05.wav", value: 123, href: "#bar-list" },
      ]}
    />
  );
}

function ScenesNarrowDemo() {
  const [opened, setOpened] = useState<string | null>(null);
  return (
    <div className="grid w-full max-w-[22.375rem] gap-4">
      <BarList label="Scenes by takes kept" unit={["take", "takes"]} items={SCENE_ROWS} onSelect={(item) => setOpened(item.label)} />
      <p aria-live="polite" className="min-h-5 text-caption font-normal text-fg-subtle">
        {opened ? `Opened ${opened}` : ""}
      </p>
    </div>
  );
}

function CardKindsDemo() {
  return (
    <div className="w-full max-w-md">
      <BarList
        label="Card A by kind"
        items={[
          { label: "Takes", value: 58 },
          { label: "Safety tracks", value: 24 },
          { label: "Stems", value: 9 },
          { label: "Sound reports", value: 3 },
        ]}
        formatValue={(v) => `${v} GB`}
        max={128}
      />
    </div>
  );
}

function RecorderKeysTile() {
  return (
    <div className="w-full max-w-sm">
      <BarList
        label="Most-used keys on the recorder"
        unit={["press", "presses"]}
        items={[
          { label: "Record", value: 412, lead: <Kbd>R</Kbd> },
          { label: "Slate", value: 164, lead: <Kbd>S</Kbd> },
          { label: "Mark", value: 31, lead: <Kbd>M</Kbd> },
        ]}
      />
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): the posts readers read most ---------- */

const MOST_READ = [
  { label: "Open water", value: 612 },
  { label: "Dusk tide", value: 341 },
  { label: "What the garden did", value: 188 },
  { label: "Drawing the tide line", value: 63 },
];

function MostReadDemo() {
  return <BarList className="w-full max-w-xl" label="Most-read posts this week" unit={["read", "reads"]} hue="blue" items={MOST_READ} />;
}

function MostReadTile() {
  return (
    <div className="w-full max-w-sm">
      <BarList label="Most-read posts this week" unit={["read", "reads"]} hue="blue" items={MOST_READ.slice(0, 3)} />
    </div>
  );
}

export default function BarListPage() {
  return (
    <Page meta={meta} docs={docs} tile={<BarListTile />} tileByWorld={{ device: <RecorderKeysTile />, flat: <MostReadTile /> }}>
      <Stage
        title="Most-used shortcuts"
        code="ShortcutsDemo"
        byWorld={{
          heat: {
            demo: <ShortcutsDemo />,
            caption:
              "Each row is a key cap, a name, a square bar and a count. The bar is as wide as the row's share of the largest count, with no rail behind it. The leader is the strongest and the rest step back to grey. The key caps sit in a lead column up to 48px wide, so two fit. Every bar starts at the same place, and the counts line up on their right edge.",
          },
          rack: {
            demo: <ShortcutsDemo />,
            caption:
              "Each row is a key cap, a name, a square rail and a count. The rail is the Meter's: gray up to the row's share of the largest count, with a short ink line where it ends. The key caps sit in a lead column up to 48px wide, so two fit. Every bar starts and ends at the same place, and the counts line up on their right edge.",
          },
          flat: {
            demo: <MostReadDemo />,
            title: "Most-read posts",
            code: "MostReadDemo",
            caption:
              "Each row is a post, a 4px rail and a count of reads this week. The rail is the Meter's: a quiet track with the fill in the blue mark tone, as wide as the row's share of the largest count. Blue says these bars count reads and nothing else. Every bar starts and ends at the same place, and the counts line up on their right edge.",
          },
          device: {
            demo: <RecorderKeysDemo />,
            title: "Most-used keys",
            code: "RecorderKeysDemo",
            caption:
              "Each row is a key cap, a name, a 4px rail and a count of presses this week. The rail is the Meter's: a quiet track with the fill in the ink, as wide as the row's share of the largest count. No hue, because on Device colour is a signal and a count is not one. The key caps sit in a lead column up to 48px wide, so two fit. Every bar starts and ends at the same place, and the counts line up on their right edge.",
          },
        }}
        caption="Each row is a key cap, a name, a 4px rail and a count. The rail is the Meter's: a quiet track with the fill in the blue mark tone, as wide as the row's share of the largest count. Blue says these bars count presses and nothing else. The key caps sit in a lead column up to 48px wide, so two fit. Every bar starts and ends at the same place, and the counts line up on their right edge."
      >
        <ShortcutsDemo />
      </Stage>

      <Stage
        title="Top repos"
        align="start"
        code="ReposDemo"
        byWorld={{
          rack: {
            demo: <ReposDemo />,
            caption:
              "A small repo icon leads each row. The change is a word and a number at the caption size. Its arrow is green for news that is good and red for news that is bad, whichever way the number went, and the words stay ink. A hidden good news or bad news says it for screen readers. One row has no news.",
          },
          device: {
            demo: <ScenesDemo />,
            title: "Scenes by takes kept",
            code: "ScenesDemo",
            caption:
              "The bars are the ink. A small slate leads each row. The change since last week is a word and a number at the caption size, and the word says whether it is good news, so it never rests on a colour. A hidden good news or bad news says it for screen readers. One row has no news.",
          },
        }}
        caption="With no hue the bars are the foreground, the quiet default. A small repo icon leads each row. The change is a word and a number at the caption size. Green is for news that is good and red for news that is bad, whichever way the number went, so a fall in commits on a repo you care about is red. A hidden good news or bad news says it for screen readers. One row has no news and stays gray."
      >
        <ReposDemo />
      </Stage>

      <Stage
        title="Pages by visits"
        align="start"
        code="PagesDemo"
        byWorld={{ device: { demo: <TakePlaysDemo />, title: "Takes by plays", code: "TakePlaysDemo" } }}
        caption="A row with an href is a link. It fills with the foreground at 4% on hover, at the control radius, on the instant tier, and with 6% while a finger holds it. The fill is the only thing that changes, so the row never moves. The focus ring runs inside the row, because the rows are flush."
      >
        <PagesDemo />
      </Stage>

      <Stage
        title="Kinds in their hues"
        code="KindsDemo"
        byWorld={{
          rack: {
            demo: <KindsDemo />,
            caption:
              "The rails are drawn against the whole plan, so the empty track is the free space. Every bar is the same gray, because the names already say which kind is which.",
          },
          device: {
            demo: <CardKindsDemo />,
            title: "A card by kind",
            code: "CardKindsDemo",
            caption:
              "What fills Card A, kind by kind. On Device a kind takes no hue: the rails are the ink and the words name each kind. The rails are drawn against the whole 128 GB, so the empty track is the free space.",
          },
        }}
        caption="When the rows are kinds rather than one measure, each row can keep its own hue, the one that kind has everywhere on the page: video in violet, images in rose. The rails are drawn against the whole plan, so the empty track is the free space. One hue per kind, and the words and the numbers stay neutral."
      >
        <KindsDemo />
      </Stage>

      <Stage
        title="A narrow screen"
        align="start"
        code="NarrowDemo"
        byWorld={{ device: { demo: <ScenesNarrowDemo />, code: "ScenesNarrowDemo" } }}
        caption="The list measures its own width, not the window's. Under 28rem the bar moves under the label at the full width of the row, while the key, the count and the change stay on the first line. A long name truncates. With an onSelect, rows without a link are buttons, at least 44px tall. Press one."
      >
        <NarrowDemo />
      </Stage>
    </Page>
  );
}
