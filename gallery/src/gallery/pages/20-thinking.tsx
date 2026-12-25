import { useEffect, useState } from "react";
import { Button } from "@/components/button";
import { Thinking } from "@/components/thinking";
import { DeviceProvider, useMotionDial } from "@/motion";
import { Page, Stage, useReplay, type PageDocs, type PageMeta, type PageStudy } from "../kit";

export const meta: PageMeta = {
  id: "thinking",
  title: "Thinking",
  lede: "The agent's reasoning, folded away.",
  order: 11.03,
  group: "Agents",
  verbs: ["watch", "open"],
  summary:
    "The agent's reasoning as one grey line above its answer. It reads \"Thinking\" while the agent works and \"Thought\" when it is done, with no clock and no duration, and it folds itself closed unless you opened it. No shimmer, no pulse, no spinner, no paper.",
  tiers: ["instant"],
  mechanism:
    "No hand moves this; the agent does. While it thinks, the line reads Thinking and the reasoning streams in underneath with no fade per word. When the thought ends the line reads Thought and the body folds closed, unless the reader opened it. A reader's choice always wins. The chevron turns a quarter on the instant tier, and the body appears and leaves at once.",
};

export const docs: PageDocs = {
  components: ["thinking"],
  exports: ["Thinking"],
  usage: `import { Thinking } from "@/components/thinking";

// While the agent thinks. The reasoning streams in as children, and the line reads "Thinking".
<Thinking active={thinking}>
  <p>{reasoning}</p>
</Thinking>

// A thought loaded from history: not active. It reads "Thought" and starts closed.
<Thinking>
  <p>The deploy log stops at the image step.</p>
  <p>One file still imports the old font.</p>
</Thinking>

// Your own control of the open state.
<Thinking active={thinking} open={open} onOpenChange={setOpen}>
  <p>{reasoning}</p>
</Thinking>`,
  use: [
    "An agent reasons before it answers and you want to show it without letting it crowd the answer. The reasoning is there to read, and out of the way once it has been read.",
    "The reasoning streams in. Open while the agent works, it lets the reader watch, and when the answer starts it folds away by itself.",
    "A saved conversation. Leave `active` off and it reads \"Thought\", closed, ready to open.",
    "The reader should always win. A thought they opened stays open, and one they closed stays closed, whatever the agent does next.",
  ],
  skip: [
    "What the agent did, such as reading a file or running a command. Use Tool call.",
    "The steps of a task and where they stand. Use Plan.",
    "How long the agent thought. Agent parts show no clocks, and when something happened belongs to the history.",
    "A thought with no words to show. Leave the line out: the composer's Stop and the message's busy state already say the agent is working.",
    "Folding other content, such as an FAQ or a section of settings. Use a plain details element.",
    "A loading signal for something that is not an agent. Use Skeleton or Loading.",
  ],
  keyboard: [
    [["Tab"], "Moves focus to the line. It is one stop, whether the thought is open or closed."],
    [["Enter", "Space"], "Opens or closes the reasoning."],
  ],
  a11y: [
    "The line is a native button with aria-expanded and aria-controls. The region it controls is always in the page, empty while closed, so the reference never points at nothing. Its name is \"Thinking\" while the agent works and \"Thought\" when it is done.",
    "A polite live region says \"Thinking\" once when the thought starts and \"Thought\" when it ends. It says nothing for a thought loaded from history, and it never reads the reasoning as it streams.",
    "Open or closed is not said by the chevron alone: aria-expanded carries it, and the words say whether the agent is still thinking.",
    "The line is 32px tall, and 44px on a coarse pointer. Hover and a press on a finger brighten the word, and focus-visible draws the 2px ring.",
    "Reduced motion makes the chevron turn at once. The body has no entrance to remove.",
    "What the reasoning says is the caller's. Show what your model gives you to show, and leave the line out when there is nothing to read.",
  ],
};

/* ---------------------------------------------------------------- the studio's thoughts */

const LIVE_REASONING = [
  "The Halo build stops six seconds in, before it compiles a page. The log says it can't resolve @fontsource/inter/400.css, which is a missing package and not a fault in the code.",
  "One file imports it: src/app/layout.tsx. The studio took the package out when it moved the site to Geist, and this line was left behind.",
  "Two fixes would work: put the old package back, or point the layout at Geist. The first brings back a font the site no longer uses. The second is two lines.",
  "I will check that nothing else imports Inter first, so the answer can say this is the only one.",
];

const LIVE_ANSWER =
  "The layout still imports Inter from a package the studio removed. Nothing else does, so point it at Geist and the build should pass.";

const LONG_REASONING = [
  "The Northwind site has two blog collections: Journal, with 64 posts, and Case studies, with 12. The request is to move both into one collection called Stories and keep every URL working.",
  "Moving them is easy. Keeping the URLs is the part that can go wrong. Journal posts live under /journal/ and case studies under /work/, so two collections that become one would break every inbound link unless each old path redirects.",
  "I checked the redirect list. It has 9 rules, all for the old logo pages, and none for the blog. The 76 new rules would take it to 85, past the plan's limit of 80, so that route is out.",
  "There is a cheaper route. Framer lets one collection serve two path prefixes if each item sets its own slug. That keeps the old URLs as they are, and the redirect list stays at 9 rules.",
  "The catch is the sitemap. It would list each post once, under the prefix of its slug, which is correct. The RSS feed is generated per collection, so the Journal feed would start including case studies. That needs a filter.",
  "The case studies have a Client field that the posts do not. Merging means a field that is empty on 64 items. The template hides empty fields, so the layout is safe, but the CMS table gets wider.",
  "Search is the last thing to check. The site search indexes by collection, and the weights are set per collection. After the merge, case studies would rank like posts. That is probably fine, but worth saying.",
  "I will recommend the second route, list the three things it touches (the feed filter, the Client field, the search weights) and offer to make the feed change first, since that one is visible to readers.",
];

const HISTORY = [
  {
    reasoning: [
      "The sharing picture for halo.studio is 2.4 MB. A phone downloads it whole just to show a link in a message.",
      "At 1200 by 630 as a JPEG it would look the same in a preview and weigh about 200 KB.",
    ],
    answer: "The sharing picture is 2.4 MB, so links to halo.studio are slow to show a preview. Save it as a JPEG at 1200 by 630.",
  },
  {
    reasoning: [
      "Searching the site for the old wordmark gives 14 matches: 9 in page content, 3 in the footer component and 2 in the social card templates.",
      "The footer component is shared, so one fix covers all pages that use it. The 9 page matches need a look at each, because 3 of them are quoted in client testimonials and should stay.",
    ],
    answer: "Six Northwind pages still show the old wordmark, plus the footer and two social cards. Three more are client quotes that should stay as they are.",
  },
  {
    reasoning: ["A plain rename. The slug stays as it is, so no link breaks."],
    answer: "Renamed the project to Marlow Labs. The address did not change.",
  },
];

/** Reveals the paragraphs a word at a time, the way a model streams them. Returns what is shown so far and whether it is all out. */
function useStream(paragraphs: string[], step: number) {
  const words = paragraphs.map((p) => p.split(" "));
  const total = words.reduce((n, w) => n + w.length, 0);
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (count >= total) return;
    const id = setTimeout(() => setCount((c) => c + 1), count === 0 ? 8 * step : step);
    return () => clearTimeout(id);
  }, [count, total, step]);
  let left = count;
  const shown = words
    .map((w) => {
      const n = Math.min(left, w.length);
      left -= n;
      return w.slice(0, n).join(" ");
    })
    .filter(Boolean);
  return { shown, done: count >= total };
}

/** A turn that thinks while the reasoning streams in, then stops and lets the answer begin. */
function LiveTurn() {
  const { shown, done } = useStream(LIVE_REASONING, 48);
  const [thinking, setThinking] = useState(true);
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => setThinking(false), 500);
    return () => clearTimeout(id);
  }, [done]);
  return (
    <div className="grid w-full gap-3">
      <Thinking active={thinking}>
        {shown.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </Thinking>
      {!thinking && <p className="text-body text-fg-muted in-[[data-material=flat],[data-material=matte]]:text-fg">{LIVE_ANSWER}</p>}
    </div>
  );
}

/** A turn at rest: the thought is done and left open to read, with its answer under it. */
function SettledTurn({ reasoning, answer }: { reasoning: string[]; answer: string }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="grid w-full content-start gap-3">
      <Thinking open={open} onOpenChange={setOpen}>
        {reasoning.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </Thinking>
      <p className="text-body text-fg-muted in-[[data-material=flat],[data-material=matte]]:text-fg">{answer}</p>
    </div>
  );
}

function LiveDemo({ replayed = false }: { replayed?: boolean }) {
  return (
    <div className="grid min-h-80 w-full max-w-xl content-start">
      {replayed ? <LiveTurn /> : <SettledTurn reasoning={LIVE_REASONING} answer={LIVE_ANSWER} />}
    </div>
  );
}

function HistoryDemo() {
  return (
    <div className="grid w-full max-w-xl gap-8">
      {HISTORY.map((turn) => (
        <div key={turn.answer} className="grid gap-3">
          <Thinking>
            {turn.reasoning.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </Thinking>
          <p className="text-body text-fg-muted in-[[data-material=flat],[data-material=matte]]:text-fg">{turn.answer}</p>
        </div>
      ))}
    </div>
  );
}

function LongDemo() {
  const [open, setOpen] = useState(true);
  return (
    <div className="grid w-full max-w-xl gap-3">
      <Thinking open={open} onOpenChange={setOpen}>
        {LONG_REASONING.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </Thinking>
      <p className="text-body text-fg-muted in-[[data-material=flat],[data-material=matte]]:text-fg">
        Merge them into one Stories collection and keep each item's own slug. The old addresses keep working, and the redirect list stays short.
      </p>
      <div>
        <Button size="sm" variant="secondary" onClick={() => setOpen((o) => !o)}>
          {open ? "Hide reasoning" : "Show reasoning"}
        </Button>
      </div>
    </div>
  );
}

/** The same turn inside a phone: the row is 44px tall and the reasoning wraps to the narrow column. */
function PhoneDemo() {
  return (
    <div className="mx-auto w-full max-w-sm">
      <div role="group" aria-label="Chat, phone" className="rounded-surface bg-canvas p-4 outline-1 -outline-offset-1 outline-line in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:outline-0 in-[[data-material=matte]]:bg-surface-1">
        <DeviceProvider mode="phone">
          <LiveTurn />
        </DeviceProvider>
      </div>
    </div>
  );
}

const STUDY_REASONING = [
  "The deploy failed at the build step, not the upload. The log shows a font package the project no longer has, so nothing reached the host.",
  "The layout still imports it. Pointing that line at Geist and running the build again should clear it.",
];

/* The study's object: a finished thought, open on two lines of its reasoning. */
function StudyThought({ open }: { open: boolean }) {
  const [shown, setShown] = useState(open);
  return (
    <div className="w-full max-w-xl">
      <Thinking open={shown} onOpenChange={setShown}>
        {STUDY_REASONING.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </Thinking>
    </div>
  );
}

/* Replay: thinks for 3s while the reasoning streams in, then finishes and folds. Under reduced motion it mounts finished. */
function ReplayTurn() {
  const { reduced } = useMotionDial();
  const { shown } = useStream(STUDY_REASONING, 40);
  const [thinking, setThinking] = useState(!reduced);
  useEffect(() => {
    if (reduced) return;
    const id = setTimeout(() => setThinking(false), 3000);
    return () => clearTimeout(id);
  }, [reduced]);
  const lines = reduced || !thinking ? STUDY_REASONING : shown;
  return (
    <div className="grid w-full max-w-xl gap-3">
      <Thinking active={thinking}>
        {lines.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </Thinking>
      {!thinking && <p className="text-body text-fg-muted in-[[data-material=flat],[data-material=matte]]:text-fg">Point the layout at Geist and build again.</p>}
    </div>
  );
}

export const study: PageStudy = {
  object: <StudyThought open />,
  parts: [
    { name: "The line", selector: "button[aria-expanded]" },
    { name: "The chevron", selector: "button[aria-expanded] svg" },
    { name: "The word", selector: "button[aria-expanded] > span" },
    { name: "The reasoning", selector: "[id$=-body] > div" },
    { name: "A line of thought", selector: "[id$=-body] p" },
  ],
  states: {
    default: <StudyThought open={false} />,
  },
  replay: {
    label: "Replay",
    caption: "Watch the reasoning stream in under Thinking, then the line read Thought and fold away after 3 seconds.",
    run: () => <ReplayTurn />,
  },
};

/* ---------- Device's own (plans/024, phase 3): Matter thinks about an export, a scene and a hum ---------- */

const EXPORT_REASONING = [
  "The export log stops at the write step. The render finished in 31 seconds and the file was never opened on Card B, which usually means the card is full and the mix is fine.",
  "Card B has 0.4 GB free, and the mix at 48 kHz · 24 bit is 2.1 GB. The card also holds 38 takes from day 3 that were offloaded yesterday.",
  "Two fixes would work: export to the library, or format Card B. Formatting erases takes, and that is your call. The first is safe to suggest.",
  "I will check that the day 3 takes are in the library first, so the answer can say whether Card B is safe to format.",
];

const EXPORT_ANSWER =
  "Card B is full: the mix needs 2.1 GB and 0.4 GB is free. Export to the library now, or format Card B, whose 38 takes are all in the library.";

const SCENE_REASONING = [
  "Scene 12 was slated as two scenes: Scene 12, with 64 takes, and Scene 12A, with 12. The request is to move both into one scene called Scene 12 and keep every take findable in the edit.",
  "Moving them is easy. Keeping the edit linked is the part that can go wrong. The edit finds a take by its scene and number, so two scenes that become one would break every link unless each old name is mapped.",
  "I checked the relink list. It has 9 entries, all for the pickups, and none for Scene 12A. The 76 new entries would take it to 85, past the edit's limit of 80, so that route is out.",
  "There is a cheaper route. One scene can hold takes under two prefixes if each take keeps its own name. The edit keeps finding them as they are, and the relink list stays at 9 entries.",
  "The catch is the sound report. It would list each take once, under its own prefix, which is right. The stems are exported per scene, so Scene 12's stems would start to include 12A. That needs a filter.",
  "The 12A takes have a channel for lav 2 that the others do not. Merging means a channel that is empty on 64 takes. The mixer hides empty channels, so the mix is safe, but the take list gets wider.",
  "The library's search is the last thing to check. It ranks takes by scene, so 12A's takes would rank like Scene 12's. That is probably fine, but worth saying.",
  "I will recommend the second route, list the three things it touches (the stems filter, the lav 2 channel, the search) and offer to set the filter first, since the edit sees that one.",
];

const TAKE_HISTORY = [
  {
    reasoning: [
      "take_04 has a hum at 50 Hz on lav 2 from 01M 02S to the end. It starts when the lighting cart is plugged in.",
      "A notch at 50 Hz and its first two harmonics takes it out without touching the voice, which sits well above 150 Hz.",
    ],
    answer: "take_04 picks up a 50 Hz hum on lav 2 from 01M 02S. A notch at 50, 100 and 150 Hz takes it out and leaves the voice as it is.",
  },
  {
    reasoning: [
      "Searching the library for the old slate, Scene 9, gives 14 takes: 9 on Card A, 3 on Card B and 2 wild lines.",
      "The Card B takes share one slate file, so one fix covers all three. The 9 on Card A need a look each, because 3 of them are pickups and should keep their own slate.",
    ],
    answer: "Six Card A takes still carry the old slate, plus the three on Card B and two wild lines. Three more are pickups that should keep theirs.",
  },
  {
    reasoning: ["A plain rename. The file on the card stays as it is, so the edit does not lose it."],
    answer: "Renamed the take to Scene 12 · take_04. The file on the card did not change.",
  },
];

/** A turn about a stuck export: thinks while the reasoning streams in, then stops and lets the answer begin. */
function ExportTurn() {
  const { shown, done } = useStream(EXPORT_REASONING, 48);
  const [thinking, setThinking] = useState(true);
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => setThinking(false), 500);
    return () => clearTimeout(id);
  }, [done]);
  return (
    <div className="grid w-full gap-3">
      <Thinking active={thinking}>
        {shown.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </Thinking>
      {!thinking && <p className="text-body text-fg-muted in-[[data-material=flat]]:text-fg">{EXPORT_ANSWER}</p>}
    </div>
  );
}

function ExportThoughtDemo({ replayed = false }: { replayed?: boolean }) {
  return (
    <div className="grid min-h-80 w-full max-w-xl content-start">
      {replayed ? <ExportTurn /> : <SettledTurn reasoning={EXPORT_REASONING} answer={EXPORT_ANSWER} />}
    </div>
  );
}

function TakeHistoryDemo() {
  return (
    <div className="grid w-full max-w-xl gap-8">
      {TAKE_HISTORY.map((turn) => (
        <div key={turn.answer} className="grid gap-3">
          <Thinking>
            {turn.reasoning.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </Thinking>
          <p className="text-body text-fg-muted in-[[data-material=flat]]:text-fg">{turn.answer}</p>
        </div>
      ))}
    </div>
  );
}

function SceneThoughtDemo() {
  const [open, setOpen] = useState(true);
  return (
    <div className="grid w-full max-w-xl gap-3">
      <Thinking open={open} onOpenChange={setOpen}>
        {SCENE_REASONING.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </Thinking>
      <p className="text-body text-fg-muted in-[[data-material=flat]]:text-fg">
        Merge them into one Scene 12 and keep each take's own name. The edit keeps finding them, and the relink list stays short.
      </p>
      <div>
        <Button size="sm" variant="secondary" onClick={() => setOpen((o) => !o)}>
          {open ? "Hide reasoning" : "Show reasoning"}
        </Button>
      </div>
    </div>
  );
}

/** The same turn inside a phone: the row is 44px tall and the reasoning wraps to the narrow column. */
function ExportPhoneDemo() {
  return (
    <div className="mx-auto w-full max-w-sm">
      <div role="group" aria-label="Chat, phone" className="rounded-surface bg-canvas p-4 outline-1 -outline-offset-1 outline-line in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:outline-0">
        <DeviceProvider mode="phone">
          <ExportTurn />
        </DeviceProvider>
      </div>
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): why the letter was opened less this week ---------- */

const OPENS_REASONING = [
  "Issue 13 was opened by 64% of readers in its first day. The six before it reached 68% to 71%, so this one is lower, but not by much.",
  "It went out at 9:00 as always. The subject line was the post's title, A red sun in March, and the others named the series in their first words.",
  "Twelve readers opened it on Saturday instead, which brings it to 68% by Sunday. So readers did come; they came later.",
  "I will say that plainly, and suggest naming the series in the subject line again.",
];

const OPENS_ANSWER =
  "Fewer readers opened issue 13 on Friday, but by Sunday it had caught up to 68%, like the others. The subject line did not name the spring series; naming it again should bring the Friday opens back.";

/** A turn about the letter's opens: thinks while the reasoning streams in, then stops and lets the answer begin. */
function OpensTurn() {
  const { shown, done } = useStream(OPENS_REASONING, 48);
  const [thinking, setThinking] = useState(true);
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => setThinking(false), 500);
    return () => clearTimeout(id);
  }, [done]);
  return (
    <div className="grid w-full gap-3">
      <Thinking active={thinking}>
        {shown.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </Thinking>
      {!thinking && <p className="text-body text-fg-muted in-[[data-material=flat]]:text-fg">{OPENS_ANSWER}</p>}
    </div>
  );
}

function OpensThoughtDemo({ replayed = false }: { replayed?: boolean }) {
  return (
    <div className="grid min-h-80 w-full max-w-xl content-start">
      {replayed ? <OpensTurn /> : <SettledTurn reasoning={OPENS_REASONING} answer={OPENS_ANSWER} />}
    </div>
  );
}

export default function ThinkingPage() {
  const [liveKey, replayLive] = useReplay();
  const [phoneKey, replayPhone] = useReplay();
  return (
    <Page meta={meta} docs={docs} study={study}>
      <Stage
        title="A live thought"
        tier="responsive"
        size="lg"
        code="LiveDemo"
        onReplay={replayLive}
        byWorld={{
          flat: {
            demo: (
              <div key={liveKey} className="grid w-full justify-items-center">
                <OpensThoughtDemo replayed={liveKey > 0} />
              </div>
            ),
            code: "OpensThoughtDemo",
            caption:
              "Matter thinks about why fewer readers opened this week's letter. Press Replay to watch it think: the line reads Thinking and nothing else moves: no shimmer, no pulse, no clock. The reasoning streams in with no fade per word. When the thought ends the line reads Thought and the body closes by itself as the answer starts.",
          },
          device: {
            demo: (
              <div key={liveKey} className="grid w-full justify-items-center">
                <ExportThoughtDemo replayed={liveKey > 0} />
              </div>
            ),
            code: "ExportThoughtDemo",
            caption:
              "Matter thinks about an export that keeps failing. Press Replay to watch it think: the line reads Thinking and nothing else moves: no shimmer, no pulse, no clock. The reasoning streams in with no fade per word. When the thought ends the line reads Thought and the body closes by itself as the answer starts.",
          },
        }}
        caption="Matter thinks about a failed deploy. Press Replay to watch it think: the line reads Thinking and nothing else moves: no shimmer, no pulse, no clock. The reasoning streams in with no fade per word. When the thought ends the line reads Thought and the body closes by itself as the answer starts."
      >
        <div key={liveKey} className="grid w-full justify-items-center">
          <LiveDemo replayed={liveKey > 0} />
        </div>
      </Stage>

      <Stage
        title="A finished thought"
        tier="responsive"
        align="start"
        size="lg"
        code="HistoryDemo"
        byWorld={{ device: { demo: <TakeHistoryDemo />, code: "TakeHistoryDemo" } }}
        caption="A conversation loaded from history. Each thought is closed and reads Thought. Click the line, or press Enter or Space, to read it. The chevron turns a quarter on the instant tier and the reasoning appears at once."
      >
        <HistoryDemo />
      </Stage>

      <Stage
        title="A long thought"
        tier="responsive"
        align="start"
        size="lg"
        code="LongDemo"
        byWorld={{ device: { demo: <SceneThoughtDemo />, code: "SceneThoughtDemo" } }}
        caption="A long thought is not boxed or scrolled: it is paragraphs in grey that line up with the word, and the answer sits below. This one is controlled, so a button outside it can open and close it with the same state."
      >
        <LongDemo />
      </Stage>

      <Stage
        title="On a phone"
        tier="responsive"
        align="start"
        size="lg"
        code="PhoneDemo"
        onReplay={replayPhone}
        byWorld={{
          device: {
            demo: (
              <div key={phoneKey} className="w-full">
                <ExportPhoneDemo />
              </div>
            ),
            code: "ExportPhoneDemo",
          },
        }}
        caption="In a phone the line is 44px tall, and a press on it brightens the word. The reasoning wraps to the narrow column and keeps its indent. A screen reader hears Thinking once at the start and Thought at the end."
      >
        <div key={phoneKey} className="w-full">
          <PhoneDemo />
        </div>
      </Stage>
    </Page>
  );
}
