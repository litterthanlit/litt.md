import { useMaterial } from "@/motion";
import { useEffect, useState } from "react";
import { Button } from "@/components/button";
import { Card, CardBody, CardCover, CardDescription, CardLink, CardProgress, CardTitle } from "@/components/card";
import { ArrowUpRightIcon, WarningIcon } from "@/components/icons";
import { Sparkline } from "@/components/sparkline";
import { Stat } from "@/components/stat";
import { Tag } from "@/components/tag";
import { toast, Toaster } from "@/components/toast";
import { BLUE_HOUR_PAGE, DUSK_TIDE, GRAPHITE, OPEN_WATER, RED_SUN, SERIES, SILK, SPRIG, type Plate } from "@/gallery/plates";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "card",
  title: "Card",
  lede: "One thing that links, on a surface of its own.",
  ledeByWorld: {
    flat: "A sheet of paper on the grey for one thing that links.",
  },
  order: 7.01, group: "Layout",
  verbs: ["press"],
  summary:
    "A surface for one independent object that links somewhere. A linked card is one real link stretched over the card; hover moves its fill one step, and nothing lifts, grows or scales.",
  summaryByWorld: {
    flat: "A sheet of paper on the grey ground for one independent object that links somewhere, held off the page by one soft lift; a nested card drops the lift for a hairline, and the rim nearest your pointer catches the light. A linked card is one real link stretched over the card; hover moves its fill one step, and nothing lifts, grows or scales.",
    matte: "A sheet of paper on the pale ground for one independent object that links somewhere, edged by a hairline ring and a short soft shadow. A linked card is one real link stretched over the card; its paper and picture hold still under the pointer.",
  },
  tiers: ["instant"],
};

export const docs: PageDocs = {
  components: ["card"],
  exports: ["Card", "CardCover", "CardBody", "CardTitle", "CardDescription", "CardLink", "CardProgress"],
  usage: `import { Card, CardBody, CardCover, CardDescription, CardLink, CardProgress, CardTitle } from "@/components/card";

// A linked card with a cover inset by 4px. The link wraps the title and stretches over the whole card.
<Card cover="inset">
  <CardCover>
    <img src="/halden.png" alt="The Halden wordmark on a grid" className="size-full object-cover" />
  </CardCover>
  <CardBody>
    <CardTitle>
      <CardLink href="/work/halden-gallery">Halden Gallery</CardLink>
    </CardTitle>
    <CardDescription>Wordmark, grid and color for the new wing.</CardDescription>
  </CardBody>
</Card>

// No cover: the card pads 24px itself. Leave out CardLink and the card is not a link, and has no hover.
<Card>
  <CardBody>
    <CardTitle>Next invoice</CardTitle>
    <CardDescription>Sends on 1 Nov.</CardDescription>
  </CardBody>
</Card>

// Anything else you can press inside a linked card needs relative, or the link covers it.
<a href="https://halden.example" className="relative">Visit site</a>

// A card that is one job. CardProgress says how far it has got, under the name.
<Card>
  <CardBody>
    <CardTitle>Weekly report</CardTitle>
    <CardProgress value={sent} label="Weekly report" done={sent === 100}>
      {sent === 100 ? "Four cost more than last month" : \`Reading eleven invoices, \${sent}%\`}
    </CardProgress>
  </CardBody>
</Card>`,
  use: [
    "The items are independent objects that each open somewhere: client sites, builds, invoices, products. A card says \"this is one thing\".",
    "Each one has a picture, a name and a line or two of context. Use a cover for the picture.",
    "You want a grid people scan and open. Put the cards in a ul and give each one as=\"li\".",
    "A summary with its own action, such as a plan with a Manage button. Leave out CardLink and the card is just a surface.",
    "A card that is one job, such as an image uploading or a report being made. Put a CardProgress under its name, and the card says how far it has got.",
  ],
  skip: [
    "The items are rows of the same few fields that people compare or sort. Use Table, because a card hides the columns.",
    "A feature list, or three equal cards with an icon and two lines. Use text with hairline dividers, because cards are not the default layout.",
    "A panel over the content, such as a menu or a popover. Use those; a card sits in the page.",
    "A long list of projects with a status and a date. Use List and cards, which has the rows.",
    "You want a card to lift or grow on hover. It will not: a card only changes its fill.",
    "Work in a table row, in a dialog, in a card with two jobs, or outside a card. Keep a Progress bar there, as CardProgress speaks for the whole card.",
  ],
  keyboard: [
    [["Tab"], "Moves to the card's link. A card is one tab stop, however big it is. Other controls inside the card come after it."],
    [["Enter"], "Follows the link, or presses the button when the card has no href."],
    [["Space"], "Presses the button when the card has no href. A link ignores Space, like any link."],
  ],
  a11y: [
    "A linked card holds one real <a>, or a <button> when you give no href, inside a heading. The title is the accessible name, the card is one tab stop, and screen readers can list the cards by heading.",
    "The link is stretched over the card by its ::after, so the whole card is the target. No block content sits inside an <a>.",
    "Keyboard focus draws the world's focus ring around the whole card, not around the title text. Mouse and touch show no ring.",
    "Hover moves the fill and the cover by one step and reveals nothing, so touch loses nothing. Text still passes 4.5:1 on surface-2.",
    "Give any second control inside a linked card `relative`. Without it the stretched link sits on top and the control cannot be pressed.",
    "The stretched link covers the card, so text inside it cannot be selected by dragging. Keep text people copy, such as an invoice number, in a control with `relative`, or outside the card.",
    "A cover image needs alt text that says what it shows. Art that only decorates, such as a drawn cover, is aria-hidden.",
    "CardTitle renders an h3 by default. Pass as=\"h2\" or \"h4\" to match the page's outline; the size does not change.",
    "Under reduced motion the fill still changes, with no fade, because the duration token is zero.",
    "CardProgress's words are the progress bar: role=\"progressbar\", named by label, with aria-valuenow and the same words as aria-valuetext. The end is said once in a polite status.",
    "The words carry the number, so what is drawn with them is never the only sign. Under reduced motion it steps from value to value.",
    "When a job fails, set done and say so in the words, with a warning mark. The card keeps what it says.",
  ],
};

/** A status as a Tag: the word in the status color. Color never carries the status alone. */
function Status({ tone, children }: { tone: "success" | "warning" | "neutral"; children: string }) {
  /* In Matte yellow means something needs you: a review and a sent invoice are under way, so blue. */
  const matte = useMaterial() === "matte";
  return <Tag status={matte && (children === "In review" || children === "Sent") ? "info" : tone}>{children}</Tag>;
}

type Site = {
  id: string;
  name: string;
  note: string;
  cover: Plate;
  status: string;
  tone: "success" | "warning" | "neutral";
  url: string;
};

const SITES: Site[] = [
  {
    id: "halden",
    name: "Halden Gallery",
    note: "Wordmark, grid and color for the new wing.",
    cover: SPRIG,
    status: "In review",
    tone: "warning",
    url: "https://halden.example",
  },
  {
    id: "marlow",
    name: "Marlow Labs",
    note: "A launch page for a dev tool, built in Framer.",
    cover: DUSK_TIDE,
    status: "Live",
    tone: "success",
    url: "https://marlow.example",
  },
  {
    id: "kassa",
    name: "Kassa",
    note: "Cash, invoices and runway on one screen.",
    cover: OPEN_WATER,
    status: "Draft",
    tone: "neutral",
    url: "https://kassa.example",
  },
];

/** A plate as a card's cover. */
function PlateCover({ plate }: { plate: Plate }) {
  return <img src={plate.src} srcSet={plate.srcSet} sizes="20rem" alt={plate.alt} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />;
}

/* ---------- (a) Linked cards ---------- */

function SiteCard({ site }: { site: Site }) {
  return (
    <Card as="li" cover="inset">
      <CardCover>
        <PlateCover plate={site.cover} />
      </CardCover>
      <CardBody>
        <CardTitle>
          <CardLink href="#card">{site.name}</CardLink>
        </CardTitle>
        <CardDescription>{site.note}</CardDescription>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 pt-4">
          <Status tone={site.tone}>{site.status}</Status>
          {/* A second control inside a linked card sits above the stretched link with relative. */}
          <a
            href={site.url}
            className="relative inline-flex h-control-sm items-center gap-1 text-caption text-fg-subtle transition-colors duration-(--dur-instant) ease-matter hover:text-fg pointer-coarse:h-control-md"
          >
            Visit site
            <ArrowUpRightIcon />
          </a>
        </div>
      </CardBody>
    </Card>
  );
}

function ClientCardsDemo() {
  return (
    <div className="@container w-full">
      <ul className="grid w-full grid-cols-1 gap-4 @min-[36rem]:grid-cols-3">
        {SITES.map((site) => (
          <SiteCard key={site.id} site={site} />
        ))}
      </ul>
    </div>
  );
}

/* One card on its own: the lead. */
function OneCardDemo() {
  return (
    <ul className="grid w-full max-w-xs">
      <SiteCard site={SITES[0]!} />
    </ul>
  );
}

/* ---------- (b) Cover styles ---------- */

function CoverStylesDemo() {
  return (
    <div className="@container w-full">
      <ul className="grid w-full grid-cols-1 gap-4 @min-[36rem]:grid-cols-3">
        <Card as="li" cover="inset">
          <CardCover>
            <PlateCover plate={SILK} />
          </CardCover>
          <CardBody>
            <CardTitle>
              <CardLink href="#card">Inset cover</CardLink>
            </CardTitle>
            <CardDescription>Padded by 4px. The cover takes the control radius, so the corners nest.</CardDescription>
          </CardBody>
        </Card>

        <Card as="li" cover="bleed">
          <CardCover>
            <PlateCover plate={GRAPHITE} />
          </CardCover>
          <CardBody>
            <CardTitle>
              <CardLink href="#card">Full-bleed cover</CardLink>
            </CardTitle>
            <CardDescription>Runs to the edges and takes the card's own radius at the top.</CardDescription>
          </CardBody>
        </Card>

        <Card as="li">
          <CardBody>
            <CardTitle>
              <CardLink href="#card">INV-0412</CardLink>
            </CardTitle>
            <CardDescription>Halden Gallery, due 24 Oct</CardDescription>
            <p className="mt-6 text-h4 font-normal tabular-nums text-fg">€4,800.00</p>
            <div className="mt-auto pt-4">
              <Status tone="warning">Sent</Status>
            </div>
          </CardBody>
        </Card>
      </ul>
    </div>
  );
}

/* ---------- (c) Light, and a card that is not a link ---------- */

function InvoiceCard() {
  return (
    <Card as="li" lit>
      <CardBody>
        <CardTitle>Next invoice</CardTitle>
        <CardDescription>Marlow Labs, sends on 1 Nov.</CardDescription>
        <p className="mt-6 text-h4 font-normal tabular-nums text-fg">€1,200.00</p>
        {/* No CardLink, so this card is a surface: it has no hover, and the button inside is its own target. */}
        <div className="pt-6">
          <Button size="sm" onClick={() => toast({ mark: "working", message: "Opening the invoice" })}>Edit invoice</Button>
        </div>
      </CardBody>
    </Card>
  );
}

function LightDemo() {
  return (
    <ul className="grid w-full max-w-xl grid-cols-[repeat(auto-fit,minmax(min(15rem,100%),1fr))] gap-4">
      <InvoiceCard />

      <Card as="li" cover="inset">
        <CardCover lit />
        <CardBody>
          <CardTitle>
            <CardLink href="#card">Motion study: light</CardLink>
          </CardTitle>
          <CardDescription>The cover carries the light. It falls from the top and never moves.</CardDescription>
        </CardBody>
      </Card>
    </ul>
  );
}

/** Matte's cards carry no light, so the card beside the plain one has a picture. */
function NoLinkDemo() {
  return (
    <ul className="grid w-full max-w-xl grid-cols-[repeat(auto-fit,minmax(min(15rem,100%),1fr))] gap-4">
      <InvoiceCard />

      <Card as="li" cover="inset">
        <CardCover>
          <PlateCover plate={BLUE_HOUR_PAGE} />
        </CardCover>
        <CardBody>
          <CardTitle>
            <CardLink href="#card">Festival site</CardLink>
          </CardTitle>
          <CardDescription>Nadir Films, three nights on one page.</CardDescription>
        </CardBody>
      </Card>
    </ul>
  );
}

/* ---------- A card that is one job ---------- */

/** Pretend jobs, each at its own pace and a little unevenly, as real ones go. Nothing runs until start is called. */
function useJobs(pace: number[]) {
  const [sent, setSent] = useState(() => pace.map(() => 0));
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSent((now) => now.map((v, i) => Math.min(100, v + Math.max(1, Math.round(pace[i]! * (0.6 + Math.random() * 0.8))))));
    }, 260);
    return () => window.clearInterval(timer);
  }, [running]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (sent.every((v) => v === 100)) setRunning(false);
  }, [sent]);
  const start = () => {
    setSent(pace.map(() => 0));
    setRunning(true);
  };
  return { sent, started: running || sent.some((v) => v > 0), start };
}

const IMAGES = [
  { name: "cover-wide.jpg", size: 8.4, plate: OPEN_WATER },
  { name: "press-sheet.jpg", size: 5.1, plate: RED_SUN },
  { name: "type-detail.jpg", size: 3.2, plate: GRAPHITE },
];

/** Images being added to a case study: one card each, and each card is its own progress. */
export function CaseStudyImagesDemo() {
  const { sent, started, start } = useJobs([4, 6, 8]);
  return (
    <div className="@container grid w-full gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-small text-fg-muted">Northwind rebrand, three images to add</p>
        <Button size="sm" onClick={start}>
          {started ? "Start over" : "Add images"}
        </Button>
      </div>
      <ul className="grid w-full grid-cols-1 gap-3 @min-[26rem]:grid-cols-3">
        {IMAGES.map((image, i) => {
          const at = sent[i]!;
          return (
            <Card key={image.name} as="li" cover="inset">
              <CardCover>
                <img src={image.plate.src} srcSet={image.plate.srcSet} sizes="16rem" alt={image.plate.alt} className="absolute inset-0 size-full object-cover" />
              </CardCover>
              <CardBody className="@max-[34rem]:@min-[26rem]:min-h-28 @min-[26rem]:@max-[34rem]:px-3">
                <CardTitle className="truncate">{image.name}</CardTitle>
                <CardProgress value={at} label={image.name} done={at === 100}>
                  {at === 100 ? `Uploaded, ${image.size} MB` : at === 0 ? "Waiting" : `${((image.size * at) / 100).toFixed(1)} of ${image.size} MB`}
                </CardProgress>
              </CardBody>
            </Card>
          );
        })}
      </ul>
    </div>
  );
}

const JOBS = [
  { name: "Weekly report", doing: "Reading eleven invoices", said: "Four cost more than last month" },
  { name: "Lumen docs", doing: "Building the preview", said: "Preview is ready" },
];

/** Jobs on a dashboard: two that run, one that was sent and one that failed. */
export function DashboardJobsDemo() {
  const { sent, started, start } = useJobs([4, 6]);
  return (
    <div className="@container grid w-full gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-small text-fg-muted">Today</p>
        <Button size="sm" onClick={start}>
          {started ? "Start over" : "Run both"}
        </Button>
      </div>
      <ul className="grid w-full grid-cols-1 gap-4 @min-[36rem]:grid-cols-2">
        {JOBS.map((job, i) => {
          const at = sent[i]!;
          return (
            <Card key={job.name} as="li">
              <CardBody>
                <CardTitle>{job.name}</CardTitle>
                <CardProgress value={at} label={job.name} done={at === 100}>
                  {at === 100 ? job.said : at === 0 ? "Waiting" : `${job.doing}, ${at}%`}
                </CardProgress>
              </CardBody>
            </Card>
          );
        })}
        <Card as="li">
          <CardBody>
            <CardTitle>Kassa pitch deck</CardTitle>
            <CardDescription>Sent on Tuesday</CardDescription>
          </CardBody>
        </Card>
        <Card as="li">
          <CardBody>
            <CardTitle>Halden export</CardTitle>
            <CardProgress value={40} label="Halden export" done>
              <WarningIcon aria-hidden="true" className="text-fg" />
              Stopped at 40%. The server did not answer.
            </CardProgress>
          </CardBody>
        </Card>
      </ul>
    </div>
  );
}


/* Flat's voice (plans/024, phase 3): the posts of a small site, each with its picture. */
const POSTS: { id: string; name: string; note: string; status: string; tone: Site["tone"]; url: string }[] = [
  { id: "open-water", name: "Open water", note: "The first of the spring series. 4 min read.", status: "Published", tone: "success", url: "https://example.com/open-water" },
  { id: "dusk-tide", name: "Dusk tide", note: "Twenty minutes after sunset, from the pier. 3 min read.", status: "Goes out Friday", tone: "warning", url: "https://example.com/dusk-tide" },
  { id: "silk", name: "Notes on a slow brush", note: "How the water turns to silk. 6 min read.", status: "Draft", tone: "neutral", url: "https://example.com/silk" },
];

function PostCard({ post, plate }: { post: (typeof POSTS)[number]; plate: Plate }) {
  return (
    <Card as="li" cover="inset">
      <CardCover>
        <PlateCover plate={plate} />
      </CardCover>
      <CardBody>
        <CardTitle>
          <CardLink href="#card">{post.name}</CardLink>
        </CardTitle>
        <CardDescription>{post.note}</CardDescription>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 pt-4">
          <Status tone={post.tone}>{post.status}</Status>
          <a
            href={post.url}
            className="relative inline-flex h-control-sm items-center gap-1 text-caption text-fg-subtle transition-colors duration-(--dur-instant) ease-matter hover:text-fg pointer-coarse:h-control-md"
          >
            View post
            <ArrowUpRightIcon />
          </a>
        </div>
      </CardBody>
    </Card>
  );
}

function FlatClientCardsDemo() {
  return (
    <div className="@container w-full">
      <ul className="grid w-full grid-cols-1 gap-4 @min-[36rem]:grid-cols-3">
        {POSTS.map((post, i) => (
          <PostCard key={post.id} post={post} plate={SERIES[i % SERIES.length]!} />
        ))}
      </ul>
    </div>
  );
}

function FlatOneCardDemo() {
  return (
    <ul className="grid w-full max-w-xs">
      <PostCard post={POSTS[0]!} plate={SERIES[0]!} />
    </ul>
  );
}

function FlatCoverStylesDemo() {
  return (
    <div className="@container w-full">
      <ul className="grid w-full grid-cols-1 gap-4 @min-[36rem]:grid-cols-3">
        <Card as="li" cover="inset">
          <CardCover>
            <PlateCover plate={SILK} />
          </CardCover>
          <CardBody>
            <CardTitle>
              <CardLink href="#card">Inset cover</CardLink>
            </CardTitle>
            <CardDescription>Padded by 4px. The cover takes the control radius, so the corners nest.</CardDescription>
          </CardBody>
        </Card>

        <Card as="li" cover="bleed">
          <CardCover>
            <PlateCover plate={GRAPHITE} />
          </CardCover>
          <CardBody>
            <CardTitle>
              <CardLink href="#card">Full-bleed cover</CardLink>
            </CardTitle>
            <CardDescription>Runs to the edges and takes the card's own radius at the top.</CardDescription>
          </CardBody>
        </Card>

        <Card as="li">
          <CardBody>
            <CardTitle>
              <CardLink href="#card">Issue 13</CardLink>
            </CardTitle>
            <CardDescription>The letter of 7 November</CardDescription>
            <p className="mt-6 text-h4 font-normal tabular-nums text-fg">68% opened</p>
            <div className="mt-auto pt-4">
              <Status tone="success">Sent</Status>
            </div>
          </CardBody>
        </Card>
      </ul>
    </div>
  );
}

/** Readers a day for 14 days; the last seven add up to the 1,204 on the card. */
const READERS = [142, 160, 151, 170, 158, 149, 166, 171, 158, 180, 166, 175, 190, 164];

/** Flat's ink card (call 4): one per view, the ink as a rounded square holding one live thing, its one color the first
    data hue on its line. Beside it a card with no link, paper on the ground. */
function FlatInkDemo() {
  return (
    <ul className="grid w-full max-w-xl grid-cols-[repeat(auto-fit,minmax(min(15rem,100%),1fr))] gap-4">
      <Card as="li" tone="ink">
        <Stat
          label="Readers this week"
          value="1,204"
          change="Up 86 on last week"
          trend={<Sparkline label="Readers a day, last 14 days" values={READERS} hue="blue" />}
        />
      </Card>

      <Card as="li">
        <CardBody>
          <CardTitle>Next issue</CardTitle>
          <CardDescription>Issue 14 goes out Friday at 9:00.</CardDescription>
          <p className="mt-6 text-h4 font-normal tabular-nums text-fg">412 subscribers</p>
          {/* No CardLink, so this card is a surface: it has no hover, and the button inside is its own target. */}
          <div className="pt-6">
            <Button size="sm" onClick={() => toast({ mark: "working", message: "Opening the letter" })}>Edit the letter</Button>
          </div>
        </CardBody>
      </Card>
    </ul>
  );
}



/* ---------- Device's own (plans/024, phase 3): takes and mixes in the library, with their waveforms ---------- */

/** A take's waveform as its cover, in the ink: the same bars for the same seed, so a screenshot never changes. */
function Waveform({ seed }: { seed: number }) {
  const bars = Array.from({ length: 48 }, (_, i) => {
    const h = 12 + 70 * Math.abs(Math.sin((i + 1) * seed) * Math.cos(i / (3 + seed)));
    return { x: 16 + i * 6, h };
  });
  return (
    <svg viewBox="0 0 320 200" className="absolute inset-0 size-full" aria-hidden="true" focusable="false">
      <line x1="16" y1="100" x2="304" y2="100" className="stroke-line" vectorEffect="non-scaling-stroke" />
      {bars.map((b) => (
        <rect key={b.x} x={b.x} y={100 - b.h} width="3" height={b.h * 2} className="fill-fg-subtle" />
      ))}
    </svg>
  );
}

type Take = { id: string; name: string; note: string; seed: number; status: string; tone: "success" | "warning" | "neutral" };

const TAKES: Take[] = [
  { id: "mix", name: "Mix · take_04", note: "Scene 12, bounced at −14 LUFS with 4 stems.", seed: 1.7, status: "In review", tone: "warning" },
  { id: "dawn", name: "Dawn chorus", note: "Field, 12M 40S at 96 kHz · 24 bit.", seed: 3.1, status: "Kept", tone: "success" },
  { id: "room", name: "Room tone, kitchen", note: "A minute of the room at the scene's levels.", seed: 0.9, status: "Not mixed", tone: "neutral" },
];

function TakeCard({ take }: { take: Take }) {
  return (
    <Card as="li" cover="inset">
      <CardCover>
        <Waveform seed={take.seed} />
      </CardCover>
      <CardBody>
        <CardTitle>
          <CardLink href="#card">{take.name}</CardLink>
        </CardTitle>
        <CardDescription>{take.note}</CardDescription>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 pt-4">
          <Status tone={take.tone}>{take.status}</Status>
          <a
            href="#card"
            className="relative inline-flex h-control-sm items-center gap-1 text-caption text-fg-subtle transition-colors duration-(--dur-instant) ease-matter hover:text-fg pointer-coarse:h-control-md"
          >
            Open in library
            <ArrowUpRightIcon />
          </a>
        </div>
      </CardBody>
    </Card>
  );
}

function TakeCardsDemo() {
  return (
    <div className="@container w-full">
      <ul className="grid w-full grid-cols-1 gap-4 @min-[36rem]:grid-cols-3">
        {TAKES.map((take) => (
          <TakeCard key={take.id} take={take} />
        ))}
      </ul>
    </div>
  );
}

function TakeOneCardDemo() {
  return (
    <ul className="grid w-full max-w-xs">
      <TakeCard take={TAKES[0]!} />
    </ul>
  );
}

function TakeCoverStylesDemo() {
  return (
    <div className="@container w-full">
      <ul className="grid w-full grid-cols-1 gap-4 @min-[36rem]:grid-cols-3">
        <Card as="li" cover="inset">
          <CardCover>
            <Waveform seed={1.7} />
          </CardCover>
          <CardBody>
            <CardTitle>
              <CardLink href="#card">Inset cover</CardLink>
            </CardTitle>
            <CardDescription>Padded by 4px. The cover takes the control radius, so the corners nest.</CardDescription>
          </CardBody>
        </Card>

        <Card as="li" cover="bleed">
          <CardCover>
            <Waveform seed={2.3} />
          </CardCover>
          <CardBody>
            <CardTitle>
              <CardLink href="#card">Full-bleed cover</CardLink>
            </CardTitle>
            <CardDescription>Runs to the edges and takes the card's own radius at the top.</CardDescription>
          </CardBody>
        </Card>

        <Card as="li">
          <CardBody>
            <CardTitle>
              <CardLink href="#card">Card A</CardLink>
            </CardTitle>
            <CardDescription>128 GB, recording at 48 kHz · 24 bit</CardDescription>
            <p className="mt-6 text-h4 font-normal tabular-nums text-fg">3H 12M left</p>
            <div className="mt-auto pt-4">
              <Status tone="warning">Not backed up</Status>
            </div>
          </CardBody>
        </Card>
      </ul>
    </div>
  );
}

function TakeLightDemo() {
  return (
    <ul className="grid w-full max-w-xl grid-cols-[repeat(auto-fit,minmax(min(15rem,100%),1fr))] gap-4">
      <Card as="li" lit>
        <CardBody>
          <CardTitle>Next backup</CardTitle>
          <CardDescription>Card A, at wrap.</CardDescription>
          <p className="mt-6 text-h4 font-normal tabular-nums text-fg">42 GB</p>
          <div className="pt-6">
            <Button size="sm" onClick={() => toast({ mark: "working", message: "Backup started" })}>Back up now</Button>
          </div>
        </CardBody>
      </Card>

      <Card as="li" cover="inset">
        <CardCover lit />
        <CardBody>
          <CardTitle>
            <CardLink href="#card">Scene 12, lit</CardLink>
          </CardTitle>
          <CardDescription>The cover carries the light. It falls from the top and never moves.</CardDescription>
        </CardBody>
      </Card>
    </ul>
  );
}


export default function CardPage() {
  const press = useMaterial() === "press";
  return (
    <Toaster>
      <Page meta={meta} docs={docs} tile={<OneCardDemo />} tileByWorld={{ device: <TakeOneCardDemo />, flat: <FlatOneCardDemo /> }}>
        <Stage
          title="A linked card"
          tier="instant"
          code="OneCardDemo"
          byWorld={{
            flat: {
              demo: <FlatOneCardDemo />,
              title: "A post on the site",
              code: "FlatOneCardDemo",
              caption:
                "A post, with its picture as the cover: white paper on the grey ground, with one soft lift. Hover it and its fill moves one step, a color fade on the instant tier, and its rim catches the light nearest the pointer. Nothing lifts, grows or scales. Press Tab: the card is one stop, and the focus ring wraps the whole card. View post is a second control, so it sits above the stretched link.",
            },
            device: {
              demo: <TakeOneCardDemo />,
              title: "A take in the library",
              code: "TakeOneCardDemo",
              caption:
                "A take, with its waveform as the cover. Hover it and its fill moves one step, to surface-2, with the cover stepping to surface-3 so it keeps its edge. Both are colour fades on the instant tier. Nothing lifts, grows or scales. Press Tab: the card is one stop, and the focus ring wraps the whole card. Open in library is a second control, so it sits above the stretched link.",
            },
            matte: {
              demo: <OneCardDemo />,
              code: "OneCardDemo",
              caption:
                "A sheet of paper with its picture as the cover. The whole card is the link, and it holds still under the pointer. Press Tab: the card is one stop, and the focus ring wraps the whole card. Visit site is a second control, so it sits above the stretched link.",
            },
            plain: {
              demo: <OneCardDemo />,
              code: "OneCardDemo",
              caption:
                "A cover with its words under it, on the page itself, with no box and no fill. The title is an underlined link, and its line thickens under the pointer. Press Tab: the card is one stop, and the focus ring wraps the whole card. Visit site is a second control, so it sits above the stretched link.",
            },
          }}
          caption="Hover the card and its fill moves one step, to surface-2, with the cover stepping to surface-3 so it keeps its edge. Both are color fades on the instant tier. Nothing lifts, grows or scales. Press Tab: the card is one stop, and the focus ring wraps the whole card. Visit site is a second control, so it sits above the stretched link."
        >
          <OneCardDemo />
        </Stage>

        <Stage
          title="In a grid"
          tier="instant"
          size="lg"
          code="ClientCardsDemo"
          byWorld={{
            flat: { demo: <FlatClientCardsDemo />, title: "Posts on the site", code: "FlatClientCardsDemo" },
            device: { demo: <TakeCardsDemo />, title: "Takes in the library", code: "TakeCardsDemo" },
          }}
          caption="Cards in a list, three across where the box is wide enough and one under another where it is not. Each card is one tab stop."
        >
          <ClientCardsDemo />
        </Stage>

        <Stage
          title="Cover styles"
          tier="instant"
          size="lg"
          code="CoverStylesDemo"
          byWorld={{ flat: { demo: <FlatCoverStylesDemo />, code: "FlatCoverStylesDemo" }, device: { demo: <TakeCoverStylesDemo />, code: "TakeCoverStylesDemo" } }}
          caption="A plain card pads 24px. An inset cover pads the card by 4px and gives the cover the control radius, then the text pads 16px above and at the sides and 12px below. A full-bleed cover takes the card's radius at the top and the text pads 24px. Same hover on all three."
        >
          <CoverStylesDemo />
        </Stage>

        {/* Press draws no card light, so it has no example of one. */}
        {!press && (
          <Stage
            title="Light, and no link"
            tier="instant"
            size="lg"
            code="LightDemo"
            byWorld={{
              device: { demo: <TakeLightDemo />, code: "TakeLightDemo" },
              matte: {
                demo: <NoLinkDemo />,
                title: "No link",
                code: "NoLinkDemo",
                caption: "A card with no CardLink is just a surface: no hover, and the button inside is the only target. Matte's cards carry no light of their own.",
              },
              flat: {
                demo: <FlatInkDemo />,
                title: "The ink card, and no link",
                code: "FlatInkDemo",
                caption:
                  "One card per view can be the ink card: Card with tone=\"ink\", black on a light page and white on a dark one, with no ring and no shadow. It holds one live thing, here this week's readers, with the figure standing up, and its one color is the first data hue, on the line only. Its words are the page's paper, and its quiet words keep 4.5:1. Beside it, a card with no CardLink is just paper on the ground: no hover, and the button inside is the only target.",
              },
            }}
            caption="A card can carry its own light and grain from the top, on the card or on its cover. It is static, and this gallery's page already has one light, so it is the exception, not the rule. A card with no CardLink is just a surface: no hover, and the button inside is the only target."
          >
            <LightDemo />
          </Stage>
        )}

        <Stage
          title="Images being added"
          tier="instant"
          size="lg"
          code="CaseStudyImagesDemo"
          byWorld={{
            matte: {
              demo: <CaseStudyImagesDemo />,
              code: "CaseStudyImagesDemo",
              caption:
                "Each card is one job, so the card is the progress: a soft tint crosses it from the start edge and clears when the upload is in. Ink and grey stay above 4.5:1 on it, by day and at night. In forced colors the tint is not drawn and a bar shows under the words.",
            },
          }}
          caption="Each card is one job, so the card says how far it has got, under its name. The bar goes when the upload is in."
        >
          <CaseStudyImagesDemo />
        </Stage>

        <Stage
          title="Jobs on a dashboard"
          tier="instant"
          size="lg"
          code="DashboardJobsDemo"
          byWorld={{
            matte: {
              demo: <DashboardJobsDemo />,
              code: "DashboardJobsDemo",
              caption: "A card that waits has no tint. A card that finishes clears it and says what happened. A card that fails keeps its words and its mark, with no tint.",
            },
          }}
          caption="A card that waits only says so. A card that finishes says what happened. A card that fails keeps its words and its mark."
        >
          <DashboardJobsDemo />
        </Stage>
      </Page>
    </Toaster>
  );
}
