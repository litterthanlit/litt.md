import type { ReactNode } from "react";
import { NextLogo, NpmLogo, VercelLogo } from "@/components/brand-logos";
import { CodeBlock } from "@/components/code-block";
import { FileIcon } from "@/components/icons";
import { Message, MessageActions, MessageText } from "@/components/message";
import { Citation, SourceList, Sources, citationId, unlinkCitations, type Source, type SourceListProps } from "@/components/sources";
import { ToolCall } from "@/components/tool-call";
import { DeviceProvider } from "@/motion";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "sources",
  title: "Sources",
  lede: "Where an answer came from, in the text and under it.",
  order: 11.06,
  group: "Agents",
  verbs: ["hover", "open"],
  summary:
    "Where an answer came from: a small grey number in the running text that opens its source and previews it in a hover card, and the same sources as rows under the answer or inside the search call that found them. No paper, no count and no times. Rest on a citation and its row lights, and so does every other citation of that source; rest on a row and its citations light. Color only, nothing moves.",
  fun: "Rest on a row under the answer: its citations in the text pop in reading order.",
  tiers: ["instant", "responsive"],
};

export const docs: PageDocs = {
  components: ["sources", "brand-logos"],
  exports: ["Sources", "Citation", "SourceList", "citationId", "unlinkCitations"],
  usage: `import { Message, MessageActions, MessageText } from "@/components/message";
import { NpmLogo } from "@/components/brand-logos";
import { Citation, SourceList, Sources, citationId, unlinkCitations, type Source } from "@/components/sources";
import { ToolCall } from "@/components/tool-call";

// One shape for the card, the list and a search's results. A source's number is its place in this list.
const sources: Source[] = [
  { id: "fonts", title: "Font Optimization", url: "https://nextjs.org/docs/app/getting-started/fonts", passage: "The next/font module automatically optimizes your fonts and removes external network requests." },
  { id: "geist", title: "geist", url: "https://www.npmjs.com/package/geist", site: "npm", icon: <NpmLogo /> }, // icon is optional: with one, the list's rows go to one line
];

// The model writes "claim [2](#cite-geist)". Where your markdown renderer meets a link, citationId reads the id.
const components = {
  a: ({ href, children, ...rest }) => {
    const id = citationId(href);
    return id ? <Citation source={id} /> : <a href={href} {...rest}>{children}</a>;
  },
};

// Wrap the turn's parts in Sources. Copy gets the text with the links taken out, the numbers kept.
<Message>
  <Sources sources={sources}>
    <ToolCall action="Searched" target='"geist next/font"' result="four sources">
      <Sources sources={found}><SourceList label="Search results" /></Sources>
    </ToolCall>
    <MessageText>
      <Markdown components={components}>{answer}</Markdown>
    </MessageText>
    <SourceList />
  </Sources>
  <MessageActions copyText={unlinkCitations(answer)} />
</Message>`,
  use: [
    "An agent answered from the web or from files, and the person should see where each claim came from without leaving the text. A small number after the claim and a row under the answer are the convention readers know.",
    "A search call found pages the answer then cited. Put a Sources with the search's results as the call's children, with a SourceList in it: the rows the answer cites wear their numbers and light its citations, the rest have no number and say Not cited.",
    "You render markdown. The model writes a #cite-<id> link, which survives every sanitizer; citationId reads it and unlinkCitations cleans the text for Copy, so the scheme lives in one file.",
  ],
  skip: [
    "The link leads somewhere in your own app, such as a project page. Use a plain link in MessageText, with a Hover card if it needs a preview.",
    "The reference is a footnote the reader should jump to on the page. A citation opens its source; the light and the shared number pair it with its row.",
    "You want the sources as a table with columns to sort. Use Table.",
    "The call's result is a log or a diff. Use Log view or Code block as the Tool call's children.",
  ],
  keyboard: [
    [["Tab"], "Moves through the citations in the text, then the rows of the list. Each is a link."],
    [["Enter"], "Opens the source in a new tab, from a citation or a row."],
    [["Escape"], "Closes the card a focused citation opened."],
  ],
  a11y: [
    "A citation is a link named \"Source 2: <title>\" and described by its site and \"opens in a new tab\". Keyboard focus opens its card at once and lights its row; the card is a preview, so nothing lives only in it.",
    "The list is an ordered list named by its label. A row reads its number, title, site and \"Opens in a new tab\"; an uncited search result says \"Not cited\".",
    "The light is color only, on the instant tier, and the pairing never depends on it: the number in the text is the number in the list, readable with color and motion hidden. On a touch screen the card never opens.",
    "A citation's hit area is 44px tall and 24px wide on a coarse pointer, because two citations sit 4px apart in a line of text; rows are 44px tall.",
    "Only http and https urls become links. A source with another url shows its title as text and its citation as plain text, so a model cannot put a script link in the page.",
    "A citation whose id is not in the Sources draws nothing and warns once in development, so a citation that streams in before its source leaves no hole and no error.",
    "You still need to wrap the turn in Sources, keep the order of sources stable while the answer streams, and pass unlinkCitations(text) to Copy.",
  ],
};

/* ---------------------------------------------------------------- data

   Matter is fixing the Halo build: src/app/layout.tsx still imports a Fontsource package the studio removed, and the fix
   is to load Geist through next/font instead. The sources are what Matter read on the way. */

const LAYOUT_FILE: Source = {
  id: "layout",
  title: "src/app/layout.tsx",
  url: "https://example.com/halo-site/src/app/layout.tsx",
  site: "halo-site",
  passage: 'import "@fontsource/inter/400.css";\nimport "./globals.css";',
};
const NEXT_FONTS: Source = {
  id: "fonts",
  title: "Font Optimization",
  url: "https://nextjs.org/docs/app/getting-started/fonts",
  passage: "The next/font module automatically optimizes your fonts and removes external network requests for improved privacy and performance.",
};
const GEIST_NPM: Source = {
  id: "geist",
  title: "geist on npm",
  url: "https://www.npmjs.com/package/geist",
  site: "npmjs.com",
  passage: "GeistSans is exported from geist/font/sans and GeistMono from geist/font/mono.",
};
const GEIST_PAGE: Source = {
  id: "vercel",
  title: "Geist Font",
  url: "https://vercel.com/font",
  passage: "Best for Next.js projects.",
};
const FONTSOURCE: Source = {
  id: "fontsource",
  title: "@fontsource/geist-sans on npm",
  url: "https://www.npmjs.com/package/@fontsource/geist-sans",
  site: "npmjs.com",
  passage: "Self-host the Geist Sans font in a neatly bundled NPM package.",
};
const TYPOGRAPHY: Source = {
  id: "typography",
  title: "Typography",
  url: "https://vercel.com/geist/typography",
  passage: "Rules of typesetting throughout the system.",
};

/** The turn's sources, numbered in this order. */
const SOURCES: Source[] = [LAYOUT_FILE, NEXT_FONTS, GEIST_NPM, GEIST_PAGE];
/** What the search call found. The answer cites two of them. */
const FOUND: Source[] = [NEXT_FONTS, GEIST_NPM, TYPOGRAPHY, FONTSOURCE];
const CITED: Source[] = [NEXT_FONTS, GEIST_NPM];

/** The answer as the model wrote it: a #cite-<id> link after each claim, and one ordinary link. */
const MARKDOWN = `The Halo build fails on \`@fontsource/inter\`, which \`src/app/layout.tsx\` imports and \`package.json\` does not list [1](#cite-layout). The site does not need it: Next.js loads fonts through \`next/font\`, which self-hosts the files and removes the layout shift [2](#cite-fonts).

The \`geist\` package ships both faces as \`next/font\` modules [3](#cite-geist), so one import in \`src/app/layout.tsx\` replaces the \`@fontsource\` line [3](#cite-geist). Vercel recommends that package for Next.js projects [4](#cite-vercel), and the [font docs](https://nextjs.org/docs/app/api-reference/components/font) list the rest of the options.`;

/* ---------------------------------------------------------------- a tiny renderer

   Enough markdown for an answer: paragraphs, code spans and links. A real app brings its own renderer and gives it the
   same `a` rule: citationId reads the href, and a Citation stands in for the link. */

const INLINE = /`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    const [, code, label, href] = m;
    if (code !== undefined) out.push(<code key={at}>{code}</code>);
    else {
      const id = citationId(href);
      out.push(
        id ? (
          <Citation key={at} source={id} />
        ) : (
          <a key={at} href={href} target="_blank" rel="noreferrer">
            {label}
          </a>
        ),
      );
    }
    last = at + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** The paragraphs of an answer, as a markdown renderer would hand them to MessageText. */
function Markdown({ children }: { children: string }) {
  return (
    <MessageText>
      {children.split(/\n{2,}/).map((p, i) => (
        <p key={i}>{inline(p.trim())}</p>
      ))}
    </MessageText>
  );
}

/* ---------------------------------------------------------------- demos */

/** Each source with its site's mark, or a page for a file. */
const withIcons = (sources: Source[]): Source[] =>
  sources.map((s) => ({
    ...s,
    icon: s.url.includes("nextjs.org") ? <NextLogo size={18} /> : s.url.includes("npmjs.com") ? <NpmLogo size={18} /> : s.url.includes("vercel.com") ? <VercelLogo size={16} /> : <FileIcon size={18} />,
  }));
const MARKED = withIcons(SOURCES);
const MARKED_FOUND = withIcons(FOUND);
const MARKED_CITED = withIcons(CITED);

function CitedDemo({ sources = SOURCES }: { sources?: Source[] }) {
  return (
    <div className="grid w-full min-w-0 max-w-xl gap-3">
      <Sources sources={sources}>
        <MessageText>
          <p>
            The Halo build fails on <code>@fontsource/inter</code>, which <code>src/app/layout.tsx</code> imports and <code>package.json</code> does
            not list
            <Citation source="layout" />. The site does not need it: Next.js loads fonts through <code>next/font</code>, which self-hosts the
            files and removes the layout shift
            <Citation source="fonts" />.
          </p>
          <p>
            The <code>geist</code> package ships both faces as <code>next/font</code> modules
            <Citation source="geist" />, so one import in <code>src/app/layout.tsx</code> replaces the <code>@fontsource</code> line
            <Citation source="geist" />. Vercel recommends that
            package for Next.js projects
            <Citation source="vercel" />.
          </p>
        </MessageText>
        <SourceList />
      </Sources>
    </div>
  );
}

function SearchDemo({ sources = CITED, found = FOUND }: { sources?: Source[]; found?: Source[] }) {
  return (
    <div className="grid w-full min-w-0 max-w-xl gap-3">
      <p className="text-small text-fg-subtle">Matter is fixing the failing Halo build</p>
      <Sources sources={sources}>
        <ToolCall action="Searched" target={'"geist next/font"'} result="four sources">
          <Sources sources={found}><SourceList label="Search results" /></Sources>
        </ToolCall>
        <MessageText>
          <p>
            Next.js loads fonts through <code>next/font</code>, which self-hosts the files and removes the layout shift
            <Citation source="fonts" />. The <code>geist</code> package ships Geist Sans and Geist Mono as <code>next/font</code> modules
            <Citation source="geist" />, so the Fontsource import can go.
          </p>
        </MessageText>
        <SourceList />
      </Sources>
    </div>
  );
}

function MarkdownDemo({ sources = SOURCES }: { sources?: Source[] }) {
  return (
    <div className="grid w-full min-w-0 max-w-xl gap-6">
      <Message>
        <Sources sources={sources}>
          <Markdown>{MARKDOWN}</Markdown>
          <SourceList />
        </Sources>
        <MessageActions copyText={unlinkCitations(MARKDOWN)} />
      </Message>
      <CodeBlock lang="text" filename="answer.md" code={MARKDOWN} />
    </div>
  );
}

/** The same turn forced to the phone path, so a desktop can preview it. A real phone needs no wrapper. */
function PhoneDemo({ sources = CITED, found = FOUND }: { sources?: Source[]; found?: Source[] }) {
  return (
    <DeviceProvider mode="phone">
      <div className="w-full min-w-0 max-w-[22.375rem]">
        <div role="region" aria-label="Matter on a phone" className="grid gap-3 rounded-surface bg-canvas p-4 outline-1 -outline-offset-1 outline-line in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:outline-0 in-[[data-material=matte]]:bg-surface-1">
          <Sources sources={sources}>
            <ToolCall action="Searched" target={'"geist next/font"'} result="four sources">
              <Sources sources={found}><SourceList label="Search results" /></Sources>
            </ToolCall>
            <MessageText>
              <p>
                Next.js loads fonts through <code>next/font</code>, which self-hosts the files and removes the layout shift
                <Citation source="fonts" />. The <code>geist</code> package ships both faces as <code>next/font</code> modules
                <Citation source="geist" />, so the Fontsource import can go.
              </p>
            </MessageText>
            <SourceList />
          </Sources>
        </div>
      </div>
    </DeviceProvider>
  );
}

/** The list with a short cited answer above it, so Try it has citations to light. */
function TrySourceList(props: SourceListProps) {
  return (
    <div className="grid w-full max-w-xl gap-3">
      <Sources sources={CITED}>
        <MessageText>
          <p>
            Next.js loads fonts through <code>next/font</code>
            <Citation source="fonts" />, and the <code>geist</code> package ships both faces as <code>next/font</code> modules
            <Citation source="geist" />.
          </p>
        </MessageText>
        <SourceList {...props} />
      </Sources>
    </div>
  );
}

/* ---------- the overview's tile ---------- */

function SourcesTile({ sources = CITED }: { sources?: Source[] }) {
  return (
    <div className="grid w-full max-w-md gap-3">
      <Sources sources={sources}>
        <MessageText>
          <p>
            Next.js loads fonts through <code>next/font</code>
            <Citation source="fonts" />, and <code>geist</code> ships both faces as <code>next/font</code> modules
            <Citation source="geist" />.
          </p>
        </MessageText>
        <SourceList />
      </Sources>
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): Matter answers why take_04 clips, from the take, the manual and the report ---------- */

const TAKE_04: Source = {
  id: "take-04",
  title: "Card A / take_04.wav",
  url: "https://library.example.com/card-a/take_04.wav",
  site: "Library",
  passage: "Peak +0.0 dBFS at 00M 41S 12F · 32-bit float · limiter off on channels 2 and 3",
};
const LIMITER: Source = {
  id: "limiter",
  title: "The input limiter",
  url: "https://docs.example.com/recorder/limiter",
  passage: "The limiter holds each channel under its threshold, −1 dBFS unless you set another. A channel with the limiter off records what reaches the converter, peaks and all.",
};
const FLOAT: Source = {
  id: "float",
  title: "Recording in 32-bit float",
  url: "https://docs.example.com/recorder/32-bit-float",
  site: "docs.example.com",
  passage: "A 32-bit float take keeps every peak above 0 dBFS, so a peak that clips on the meter can be brought down in post without distortion.",
};
const REPORT: Source = {
  id: "report",
  title: "Sound report, day 4",
  url: "https://library.example.com/reports/day-4",
  passage: "Lav 1 and lav 2: limiter off for the wide, to keep the breaths. Back on after Scene 12.",
};
const GAIN: Source = {
  id: "gain",
  title: "Setting input gain",
  url: "https://docs.example.com/recorder/gain",
  site: "docs.example.com",
  passage: "Set the gain so speech peaks near −12 dBFS, which leaves room for a shout.",
};
const LAV: Source = {
  id: "lav",
  title: "Placing a lav",
  url: "https://docs.example.com/recorder/lav",
  passage: "Keep the capsule a hand's width below the chin, clear of the collar.",
};

/** Take_04's sources, numbered in this order. */
const TAKE_SOURCES: Source[] = [TAKE_04, LIMITER, FLOAT, REPORT];
/** What the search found. The answer cites two of them. */
const TAKE_FOUND: Source[] = [LIMITER, FLOAT, GAIN, LAV];
const TAKE_CITED: Source[] = [LIMITER, FLOAT];

/** The answer as the model wrote it: a #cite-<id> link after each claim, and one ordinary link. */
const TAKE_MARKDOWN = `take_04 clips at 00M 41S because the limiter was off on both lavs [1](#cite-take-04). With it on, the recorder holds each channel under −1 dBFS [2](#cite-limiter).

The take was recorded in 32-bit float [3](#cite-float), so the peak can be brought down in post with nothing lost [3](#cite-float). The sound report says the limiter was switched off for the wide and not put back [4](#cite-report), and the [recorder's manual](https://docs.example.com/recorder) has the rest of the input settings.`;

function TakeCitedDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-xl gap-3">
      <Sources sources={TAKE_SOURCES}>
        <MessageText>
          <p>
            <code>take_04.wav</code> clips at 00M 41S because the limiter was off on both lavs
            <Citation source="take-04" />. With it on, the recorder holds each channel under −1 dBFS
            <Citation source="limiter" />.
          </p>
          <p>
            The take was recorded in 32-bit float
            <Citation source="float" />, so the peak can be brought down in post with nothing lost
            <Citation source="float" />. The sound report says the
            limiter was switched off for the wide and not put back
            <Citation source="report" />.
          </p>
        </MessageText>
        <SourceList />
      </Sources>
    </div>
  );
}

function TakeSearchDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-xl gap-3">
      <Sources sources={TAKE_CITED}>
        <ToolCall action="Searched" target={'"limiter off clipping"'} result="four sources">
          <Sources sources={TAKE_FOUND}><SourceList label="Search results" /></Sources>
        </ToolCall>
        <MessageText>
          <p>
            With the limiter on, the recorder holds each channel under −1 dBFS
            <Citation source="limiter" />. The take is 32-bit float, so the peak keeps its shape above 0 dBFS
            <Citation source="float" /> and can come down in post.
          </p>
        </MessageText>
        <SourceList />
      </Sources>
    </div>
  );
}

function TakeMarkdownDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-xl gap-6">
      <Message>
        <Sources sources={TAKE_SOURCES}>
          <Markdown>{TAKE_MARKDOWN}</Markdown>
          <SourceList />
        </Sources>
        <MessageActions copyText={unlinkCitations(TAKE_MARKDOWN)} />
      </Message>
      <CodeBlock lang="text" filename="answer.md" code={TAKE_MARKDOWN} />
    </div>
  );
}

/** The same turn forced to the phone path, so a desktop can preview it. A real phone needs no wrapper. */
function TakePhoneDemo() {
  return (
    <DeviceProvider mode="phone">
      <div className="w-full min-w-0 max-w-[22.375rem]">
        <div role="region" aria-label="Matter on a phone" className="grid gap-3 rounded-surface bg-canvas p-4 outline-1 -outline-offset-1 outline-line in-[[data-material=device]]:bg-transparent in-[[data-material=device]]:outline-0">
          <Sources sources={TAKE_CITED}>
            <ToolCall action="Searched" target={'"limiter off clipping"'} result="four sources">
              <Sources sources={TAKE_FOUND}><SourceList label="Search results" /></Sources>
            </ToolCall>
            <MessageText>
              <p>
                With the limiter on, the recorder holds each channel under −1 dBFS
                <Citation source="limiter" />. The take is 32-bit float, so the peak keeps its shape above 0 dBFS
                <Citation source="float" /> and can come down in post.
              </p>
            </MessageText>
            <SourceList />
          </Sources>
        </div>
      </div>
    </DeviceProvider>
  );
}

function TakeSourcesTile() {
  return (
    <div className="grid w-full max-w-md gap-3">
      <Sources sources={TAKE_CITED}>
        <MessageText>
          <p>
            The limiter holds each channel under −1 dBFS
            <Citation source="limiter" />, and a 32-bit float take keeps the peak above 0 dBFS
            <Citation source="float" />.
          </p>
        </MessageText>
        <SourceList />
      </Sources>
    </div>
  );
}

/* ---------- Flat's own (plans/024, phase 3): why the pictures in the letter look soft ---------- */

const ISSUE_13: Source = {
  id: "issue-13",
  title: "letter/issue-13.md",
  url: "https://example.com/letter/13",
  site: "example.com",
  passage: "![A red sun sinking behind a band of pink](/pictures/red-sun.jpg)\n![The same sun, ten minutes later](/pictures/red-sun-2.jpg)",
};

const LETTER_PICTURES: Source = {
  id: "letter-pictures",
  title: "Pictures in the letter",
  url: "https://example.com/help/letter-pictures",
  site: "example.com",
  passage: "Pictures in the letter are made 1200 px wide, so the letter opens fast on a phone. The site keeps every picture at its full size.",
};

const FULL_SIZE: Source = {
  id: "full-size",
  title: "Letter settings: picture size",
  url: "https://example.com/settings/letter",
  site: "example.com",
  passage: "Picture size in the letter: Smaller (1200 px), Large (2000 px). Large letters take longer to open.",
};

const LETTER_SOURCES: Source[] = [ISSUE_13, LETTER_PICTURES, FULL_SIZE];

function LetterCitedDemo() {
  return (
    <div className="grid w-full min-w-0 max-w-xl gap-3">
      <Sources sources={LETTER_SOURCES}>
        <MessageText>
          <p>
            Issue 13 holds two pictures of the red sun, and both are full-size files on the site
            <Citation source="issue-13" />. The letter makes every picture 1200 px wide so it opens fast on a phone, and the site keeps the full
            size
            <Citation source="letter-pictures" />.
          </p>
          <p>
            On a large screen 1200 px looks soft. The letter's settings can send pictures at 2000 px instead
            <Citation source="full-size" />, and the letter takes a little longer to open
            <Citation source="full-size" />.
          </p>
        </MessageText>
        <SourceList />
      </Sources>
    </div>
  );
}

function LetterSourcesTile() {
  return (
    <div className="grid w-full max-w-md gap-3">
      <Sources sources={[LETTER_PICTURES, FULL_SIZE]}>
        <MessageText>
          <p>
            The letter makes every picture 1200 px wide
            <Citation source="letter-pictures" />, and its settings can send them at 2000 px
            <Citation source="full-size" />.
          </p>
        </MessageText>
        <SourceList />
      </Sources>
    </div>
  );
}

export default function SourcesPage() {
  return (
    <Page meta={meta} docs={docs} tile={<SourcesTile />} tileByWorld={{ device: <TakeSourcesTile />, flat: <LetterSourcesTile />, matte: <SourcesTile sources={MARKED_CITED} /> }}>
      <Stage
        title="An answer and its sources"
        tier="instant"
        size="lg"
        code="CitedDemo"
        byWorld={{
          matte: {
            demo: <CitedDemo sources={MARKED} />,
            caption:
              "Each claim ends in a small grey number, and the same numbers lead the rows under the answer, then each site's mark, the title and the address. Rest on a number: its row lights, and so does the other number that cites the same page. Where the list is narrow the address goes under the title. The number is a link to the source, and so is the row.",
          },
          flat: {
            demo: <LetterCitedDemo />,
            title: "Why the pictures look soft",
            code: "LetterCitedDemo",
            caption:
              "Each claim ends in a small grey number, and the same numbers lead the rows under the answer. Rest on a number: its row lights, and so does the other number that cites the same page. Run the pointer down the list and the numbers in the text light in turn. The light is color only, on the instant tier, and nothing moves. Rest half a second and the card shows the site, the title and the passage. The number is a link to the source, and so is the row.",
          },
          device: {
            demo: <TakeCitedDemo />,
            code: "TakeCitedDemo",
            caption:
              "Each claim ends in a small grey number, and the same numbers lead the rows under the answer. Rest on a number: its row lights, and so does the other number that cites the same page. Run the pointer down the list and the numbers in the text light in turn. The light is a tone only, on the instant tier, and nothing moves. Rest half a second and the card shows the site, the title and the passage. The number is a link to the source, and so is the row.",
          },
        }}
        caption="Each claim ends in a small grey number, and the same numbers lead the rows under the answer. Rest on a number: its row lights, and so does the other number that cites the same page. Run the pointer down the list and the numbers in the text light in turn. The light is color only, on the instant tier, and nothing moves. Rest half a second and the card shows the site, the title and the passage. The number is a link to the source, as citations are everywhere, and so is the row."
      >
        <CitedDemo />
      </Stage>

      <Stage
        title="What a search found"
        tier="instant"
        size="lg"
        align="start"
        code="SearchDemo"
        byWorld={{ device: { demo: <TakeSearchDemo />, code: "TakeSearchDemo" }, matte: { demo: <SearchDemo sources={MARKED_CITED} found={MARKED_FOUND} /> } }}
        caption="The search call says how many sources it found, and opens on demand to them as a list, with no paper around it. The answer cites two of the four, so those two rows wear their numbers, and the others have none and say Not cited for a screen reader. The call's Sources sits inside the turn's, so the numbers agree everywhere. Rest on a result and the number it feeds lights in the text below."
      >
        <SearchDemo />
      </Stage>

      <Stage
        title="From the model's markdown"
        tier="instant"
        size="lg"
        align="start"
        code="MarkdownDemo"
        byWorld={{ device: { demo: <TakeMarkdownDemo />, code: "TakeMarkdownDemo" }, matte: { demo: <MarkdownDemo sources={MARKED} /> } }}
        caption="The model writes a fragment link after each claim, and the page's small renderer turns every link whose id citationId reads into a Citation. An ordinary link stays a link. Copy puts the text on the clipboard with the citation links taken out and the numbers kept, through unlinkCitations, so no fragment leaves the page."
      >
        <MarkdownDemo />
      </Stage>

      <Stage
        title="On a phone"
        tier="instant"
        align="start"
        code="PhoneDemo"
        byWorld={{ device: { demo: <TakePhoneDemo />, code: "TakePhoneDemo" }, matte: { demo: <PhoneDemo sources={MARKED_CITED} found={MARKED_FOUND} /> } }}
        caption="A finger never hovers, so the card never opens and the light never shows. The number pairs the citation with its row instead, and both are links to the source. A citation's hit area grows to 44px tall and 24px wide, the width two citations 4px apart allow, and the rows are 44px. A pressed row takes its hover fill at once."
      >
        <PhoneDemo />
      </Stage>

      <TryIt lead={false} of="SourceList" component={TrySourceList} props={{ label: "Sources" }} controls={["label"]} />
    </Page>
  );
}
