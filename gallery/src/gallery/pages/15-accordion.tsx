import { useState } from "react";
import { Accordion } from "@/components/accordion";
import { Card, CardBody, CardDescription, CardTitle } from "@/components/card";
import { Switch } from "@/components/switch";
import { Tag } from "@/components/tag";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "accordion",
  title: "Accordion",
  lede: "Sections that open in place.",
  order: 7.06,
  group: "Layout",
  verbs: ["open"],
  summary:
    "Sections that open in place. The open section's title is the loud thing; the rest are titles in ink, split by hairlines, with a grey chevron at the end. Opening pushes what is below, and nothing animates on first paint.",
  tiers: ["instant", "responsive"],
};

export const docs: PageDocs = {
  components: ["accordion"],
  exports: ["Accordion"],
  usage: `import { useState } from "react";
import { Accordion } from "@/components/accordion";

// One section open at a time. Pressing the open one closes it again.
const [open, setOpen] = useState("start");
<Accordion
  value={open}
  onValueChange={setOpen}
  items={[
    { id: "start", title: "How does a project start?", content: "With a call about what the site has to do, then a one-page brief." },
    { id: "timing", title: "How long does a Framer site take?", content: "Most sites launch four to six weeks after the brief." },
  ]}
/>

// Several open at once: the value is a list.
const [groups, setGroups] = useState<string[]>(["domain"]);
<Accordion multiple value={groups} onValueChange={setGroups} items={settings} />

// Under a card's h3 title, the titles sit in h4 headings. The size does not change.
<Accordion headingLevel={4} items={checklist} />`,
  use: [
    "Questions and answers, where people scan the questions and open the one they have.",
    "Groups of settings most people never open, such as redirects or password protection for a site.",
    "A long spec or checklist split into named parts, where seeing every part's name matters more than reading it all.",
    "Sections inside a card that is one object. The accordion brings no card of its own, so put it in one.",
  ],
  skip: [
    "Content nearly everyone needs, or reads in order. Show it on the page, because each closed section costs a press.",
    "Switching between views of the same thing, such as Preview and Code. Use Tabs.",
    "Navigation. Links belong in the sidebar (App shell) or a Menu, not in sections that open.",
    "The steps of a run, with their status. Use Plan.",
  ],
  keyboard: [
    [["Tab"], "Moves through the titles and into open content, in page order."],
    [["Enter", "Space"], "Opens or closes the focused section."],
    [["ArrowDown"], "Moves to the next title, and from the last back to the first. Disabled ones are skipped."],
    [["ArrowUp"], "Moves to the previous title, and from the first to the last."],
    [["Home"], "Moves to the first title."],
    [["End"], "Moves to the last title."],
  ],
  a11y: [
    "Each title is a real <button> inside a heading, h3 unless you set headingLevel, so a screen reader can list the sections by heading. Pick the level that fits the page's outline.",
    "The button carries aria-expanded and aria-controls. The open content is a region named by its title.",
    "Closed content is not in the page, so Tab skips it and the browser's find does not reach it. Keep anything people search for out of a closed section.",
    "Open and closed differ in the chevron's direction, the title's weight and the content being there, never in color alone.",
    "Keyboard focus draws the 2px focus ring at a 2px offset around the title. Mouse and touch presses do not show it.",
    "Titles are 44px tall at least. A coarse pointer has no hover, so a pressed title fills there instead.",
    "Under reduced motion nothing moves: the content appears and the chevron turns at once.",
    "A disabled section is greyed out, skipped by Tab and the arrow keys, and cannot open. Say why near the accordion if it is not obvious.",
  ],
};

/* ---------- (a) Studio questions: one open at a time ---------- */

const QUESTIONS = [
  {
    id: "start",
    q: "How does a project start?",
    a: "With a call about what the site has to do, then a one-page brief you sign off. The brief names the pages, the launch date and who writes the copy.",
  },
  {
    id: "timing",
    q: "How long does a Framer site take?",
    a: "Most sites launch four to six weeks after the brief. The launch page for Marlow Labs, one product and one page, took two.",
  },
  {
    id: "copy",
    q: "Do you write the copy?",
    a: "You bring the words and I shape them to the layout. If there are none yet, a copywriter I work with joins for the first two weeks.",
  },
  {
    id: "after",
    q: "What happens after launch?",
    a: "You get the Framer project, a short video on editing it and two weeks of fixes. After that, changes are billed by the hour or on a monthly retainer.",
  },
  {
    id: "edit",
    q: "Can my team edit the site?",
    a: "Yes. The posts and case studies live in Framer's CMS, and every page is built from components, so a new section keeps the system.",
  },
];

function StudioQuestionsDemo() {
  const [open, setOpen] = useState("start");
  return (
    <Accordion
      value={open}
      onValueChange={setOpen}
      items={QUESTIONS.map(({ id, q, a }) => ({ id, title: q, content: a }))}
      className="w-full max-w-xl"
    />
  );
}

/* ---------- (b) Site settings: several open ---------- */

const GROUPS: Record<string, string> = {
  domain: "Domain",
  password: "Password protection",
  analytics: "Analytics",
  redirects: "Redirects",
};

const REDIRECTS = [
  ["/fonts", "/typefaces"],
  ["/blog/*", "/journal/*"],
  ["/shop", "shop.grottatype.com"],
];

function SiteSettingsDemo() {
  const [open, setOpen] = useState<string[]>(["domain", "analytics"]);
  const names = Object.keys(GROUPS)
    .filter((key) => open.includes(key))
    .map((key) => GROUPS[key]);

  return (
    <div className="grid w-full max-w-xl gap-4">
      <p className="text-small font-title text-fg">Settings for grottatype.com</p>
      <Accordion
        multiple
        value={open}
        onValueChange={setOpen}
        items={[
          {
            id: "domain",
            title: "Domain",
            content: (
              <div className="grid gap-3">
                <p>grottatype.com points at Framer, and the www address redirects to it.</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Tag status="success">Connected</Tag>
                  <Tag>SSL renews 2 Jan</Tag>
                </div>
              </div>
            ),
          },
          {
            id: "password",
            title: "Password protection",
            content: (
              <div>
                <Switch
                  label="Ask for a password"
                  description="Visitors see a password page until the type specimens launch."
                />
              </div>
            ),
          },
          {
            id: "analytics",
            title: "Analytics",
            content: (
              <div>
                <Switch label="Count visits" description="No cookies, so there is no banner." defaultChecked />
                <Switch label="Share a public dashboard" />
              </div>
            ),
          },
          {
            id: "redirects",
            title: "Redirects",
            content: (
              <ul className="grid gap-2 font-mono text-small">
                {REDIRECTS.map(([from, to]) => (
                  <li key={from} className="flex flex-wrap gap-x-2">
                    <span className="text-fg">{from}</span>
                    <span className="text-fg-subtle">to</span>
                    <span>{to}</span>
                  </li>
                ))}
              </ul>
            ),
          },
        ]}
      />
      <p role="status" className="min-h-5 text-small text-fg-subtle">
        {names.length ? `Open: ${names.join(", ")}` : "All closed"}
      </p>
    </div>
  );
}

/* ---------- (c) Inside a card ---------- */

const CHECKLIST = [
  {
    id: "content",
    title: "Content",
    items: ["Issue 112 written and edited", "Sponsor slot sold to Kassa", "Alt text on every image"],
  },
  {
    id: "design",
    title: "Design",
    items: ["New masthead in Grotta Sans", "Dark mode checked on the archive", "Social card for the launch post"],
  },
  {
    id: "build",
    title: "Build",
    items: ["Archive moved to the CMS", "Redirects from the old /issues pages", "Signup form sends to the newsletter list"],
  },
  {
    id: "launch",
    title: "Launch",
    items: ["Domain switched to sidebarweekly.com", "Launch post scheduled for 8:00", "Old site kept read-only for a month"],
  },
];

function CardDemo() {
  const [open, setOpen] = useState("design");
  return (
    <Card className="w-full max-w-md">
      <CardBody>
        <CardTitle>Sidebar Weekly, launch checklist</CardTitle>
        <CardDescription>Goes live on 4 November.</CardDescription>
        <Accordion
          headingLevel={4}
          value={open}
          onValueChange={setOpen}
          className="mt-6"
          items={CHECKLIST.map(({ id, title, items }) => ({
            id,
            title,
            content: (
              <ul className="grid list-disc gap-2 pl-4 text-small">
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ),
          }))}
        />
      </CardBody>
    </Card>
  );
}

/* ---------- Device's own (plans/024, phase 3): the recorder's questions, a channel's settings, a scene's checklist ---------- */

const RECORDER_QUESTIONS = [
  {
    id: "battery",
    q: "What happens if the battery runs out mid-take?",
    a: "The recorder writes the take to the card every second, so you lose at most the last second. take_04.wav is closed and plays when you power back on.",
  },
  {
    id: "card",
    q: "How long does a card last?",
    a: "A 32 GB card holds about 30 hours of two channels at 48 kHz · 24 bit. The card gauge says what is left at the format you are recording.",
  },
  {
    id: "safety",
    q: "Can I record a safety track?",
    a: "Yes. Turn on Safety and each channel records a second copy 12 dB lower, so a shout that clips the take is clean in its safety.",
  },
  {
    id: "timecode",
    q: "How do I stay in sync with the camera?",
    a: "Jam timecode from the camera at 25 fps, then slate the first take. The library lines every take up by its timecode.",
  },
  {
    id: "rename",
    q: "Can I rename a take after recording?",
    a: "Yes, in the library. The file on the card keeps its name, so the sound report still matches the card.",
  },
];

function RecorderQuestionsDemo() {
  const [open, setOpen] = useState("battery");
  return (
    <Accordion
      value={open}
      onValueChange={setOpen}
      items={RECORDER_QUESTIONS.map(({ id, q, a }) => ({ id, title: q, content: a }))}
      className="w-full max-w-xl"
    />
  );
}

const CHANNEL_GROUPS: Record<string, string> = {
  input: "Input",
  phantom: "Phantom power",
  safety: "Safety track",
  routing: "Routing",
};

const ROUTES = [
  ["Channel 2", "Mix left"],
  ["Channel 2", "Headphones"],
  ["Channel 2", "take_04_ch2.wav"],
];

function ChannelSettingsDemo() {
  const [open, setOpen] = useState<string[]>(["input", "safety"]);
  const names = Object.keys(CHANNEL_GROUPS)
    .filter((key) => open.includes(key))
    .map((key) => CHANNEL_GROUPS[key]);

  return (
    <div className="grid w-full max-w-xl gap-4">
      <p className="text-small font-title text-fg">Settings for channel 2, boom</p>
      <Accordion
        multiple
        value={open}
        onValueChange={setOpen}
        items={[
          {
            id: "input",
            title: "Input",
            content: (
              <div className="grid gap-3">
                <p>A condenser mic on the XLR input, with the gain at +42 dB and a low cut at 80 Hz.</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Tag status="success">Signal</Tag>
                  <Tag>Peak −9 dB</Tag>
                </div>
              </div>
            ),
          },
          {
            id: "phantom",
            title: "Phantom power",
            content: (
              <div>
                <Switch label="48 V phantom power" description="For a condenser mic. Leave it off for a dynamic one." defaultChecked />
              </div>
            ),
          },
          {
            id: "safety",
            title: "Safety track",
            content: (
              <div>
                <Switch label="Record a safety track" description="A second copy 12 dB lower, in case a shout clips." defaultChecked />
                <Switch label="Link to channel 1" />
              </div>
            ),
          },
          {
            id: "routing",
            title: "Routing",
            content: (
              <ul className="grid gap-2 font-mono text-small">
                {ROUTES.map(([from, to]) => (
                  <li key={to} className="flex flex-wrap gap-x-2">
                    <span className="text-fg">{from}</span>
                    <span className="text-fg-subtle">to</span>
                    <span>{to}</span>
                  </li>
                ))}
              </ul>
            ),
          },
        ]}
      />
      <p role="status" className="min-h-5 text-small text-fg-subtle">
        {names.length ? `Open: ${names.join(", ")}` : "All closed"}
      </p>
    </div>
  );
}

const SCENE_CHECKLIST = [
  {
    id: "inputs",
    title: "Inputs",
    items: ["Lavalier on channel 1, gain +30 dB", "Boom on channel 2, 48 V on", "Safety tracks on both channels"],
  },
  {
    id: "card",
    title: "Card",
    items: ["Card A formatted at 48 kHz · 24 bit", "Card B in the second slot as a mirror", "3H 12M left, enough for the day"],
  },
  {
    id: "timecode",
    title: "Timecode",
    items: ["Jammed from camera A at 25 fps", "Slate checked against the LCD", "Drift under one frame at lunch"],
  },
  {
    id: "wrap",
    title: "Wrap",
    items: ["A minute of room tone in the kitchen", "Sound report signed and on the card", "Both cards copied to the library"],
  },
];

function SceneCardDemo() {
  const [open, setOpen] = useState("card");
  return (
    <Card className="w-full max-w-md">
      <CardBody>
        <CardTitle>Scene 12, sound checklist</CardTitle>
        <CardDescription>Rolls on 18 November.</CardDescription>
        <Accordion
          headingLevel={4}
          value={open}
          onValueChange={setOpen}
          className="mt-6"
          items={SCENE_CHECKLIST.map(({ id, title, items }) => ({
            id,
            title,
            content: (
              <ul className="grid list-disc gap-2 pl-4 text-small">
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ),
          }))}
        />
      </CardBody>
    </Card>
  );
}

/* ---------- Flat's own (plans/024, phase 3): a reader's questions, the site's settings ---------- */

const READER_QUESTIONS = [
  {
    id: "when",
    q: "When does the letter go out?",
    a: "Every Friday at 9:00, your time. It holds the week's posts, one picture that did not make it and a few lines about the next series.",
  },
  {
    id: "cost",
    q: "Does it cost anything?",
    a: "No. The letter and every post on the site are free to read. If you want to help, a print from the shop pays for the next series.",
  },
  {
    id: "past",
    q: "Can I read past issues?",
    a: "Yes. Every issue is on the site under Letter, newest first, from issue 1 in January to this week's issue 14.",
  },
  {
    id: "reply",
    q: "Can I write back?",
    a: "Please do. Reply to any issue and it comes to my inbox. I read every one, and some end up in the next letter, with your name only if you say yes.",
  },
  {
    id: "stop",
    q: "How do I stop it?",
    a: "Every letter ends with an unsubscribe link. One press and you are off the list, with no questions and no last email.",
  },
];

function ReaderQuestionsDemo() {
  const [open, setOpen] = useState("when");
  return (
    <Accordion
      value={open}
      onValueChange={setOpen}
      items={READER_QUESTIONS.map(({ id, q, a }) => ({ id, title: q, content: a }))}
      className="w-full max-w-xl"
    />
  );
}

const SITE_GROUPS: Record<string, string> = {
  address: "Address",
  private: "Private posts",
  readers: "Readers",
  links: "Old links",
};

const OLD_LINKS = [
  ["/blog/*", "/posts/*"],
  ["/newsletter", "/letter"],
  ["/photos", "/series"],
];

function YourSiteSettingsDemo() {
  const [open, setOpen] = useState<string[]>(["address", "readers"]);
  const names = Object.keys(SITE_GROUPS)
    .filter((key) => open.includes(key))
    .map((key) => SITE_GROUPS[key]);

  return (
    <div className="grid w-full max-w-xl gap-4">
      <p className="text-small font-title text-fg">Settings for your site</p>
      <Accordion
        multiple
        value={open}
        onValueChange={setOpen}
        items={[
          {
            id: "address",
            title: "Address",
            content: (
              <div className="grid gap-3">
                <p>example.com is yours, and the www address goes to it.</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Tag status="success">Connected</Tag>
                  <Tag>Renews 2 January</Tag>
                </div>
              </div>
            ),
          },
          {
            id: "private",
            title: "Private posts",
            content: (
              <div>
                <Switch label="Ask for a password" description="For drafts you want a friend to read before they go out." />
              </div>
            ),
          },
          {
            id: "readers",
            title: "Readers",
            content: (
              <div>
                <Switch label="Count readers" description="No cookies, so there is no banner." defaultChecked />
                <Switch label="Show the reader count on the site" />
              </div>
            ),
          },
          {
            id: "links",
            title: "Old links",
            content: (
              <ul className="grid gap-2 font-mono text-small">
                {OLD_LINKS.map(([from, to]) => (
                  <li key={from} className="flex flex-wrap gap-x-2">
                    <span className="text-fg">{from}</span>
                    <span className="text-fg-subtle">to</span>
                    <span>{to}</span>
                  </li>
                ))}
              </ul>
            ),
          },
        ]}
      />
      <p role="status" className="min-h-5 text-small text-fg-subtle">
        {names.length ? `Open: ${names.join(", ")}` : "All closed"}
      </p>
    </div>
  );
}

export default function AccordionPage() {
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="Studio questions"
        tier="responsive"
        size="lg"
        align="start"
        code="StudioQuestionsDemo"
        byWorld={{ flat: { demo: <ReaderQuestionsDemo />, title: "Reader questions", code: "ReaderQuestionsDemo" }, device: { demo: <RecorderQuestionsDemo />, title: "Recorder questions", code: "RecorderQuestionsDemo" } }}
        caption="Press a question. Its title takes the weight, its chevron turns to point down, and its answer appears under it, pushing the questions below down. Opening another closes this one. The answer that starts open is simply there: nothing animates on first paint."
      >
        <StudioQuestionsDemo />
      </Stage>

      <Stage
        title="Site settings"
        tier="responsive"
        size="lg"
        align="start"
        code="SiteSettingsDemo"
        byWorld={{ flat: { demo: <YourSiteSettingsDemo />, code: "YourSiteSettingsDemo" }, device: { demo: <ChannelSettingsDemo />, title: "Channel settings", code: "ChannelSettingsDemo" } }}
        caption="With multiple, several sections stay open and the value is a list. The settings inside keep their own behavior, and the line under the accordion says which sections are open."
      >
        <SiteSettingsDemo />
      </Stage>

      <Stage
        title="Inside a card"
        tier="responsive"
        size="lg"
        align="start"
        code="CardDemo"
        byWorld={{ device: { demo: <SceneCardDemo />, code: "SceneCardDemo" } }}
        caption="The accordion brings no card, so the page put one around it. Its titles sit in h4 headings under the card's title, and the hairlines run between them."
      >
        <CardDemo />
      </Stage>
    </Page>
  );
}
