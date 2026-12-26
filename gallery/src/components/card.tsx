/**
 * Card: a raised surface for one independent object that links somewhere, such as a client site, a
 * build or an invoice. It is a few small parts you compose: Card, CardCover, CardBody, CardTitle,
 * CardDescription and CardLink.
 *
 * - Flat: matte paper with a soft shadow on standalone cards (v1.17; a bleed cover loses its stand-in hairline too); the
 *   inset cover stays concentric. The paper card's rim catches the light that follows the finger (motion/light.tsx),
 *   unless a lit button inside it is nearer.
 * - Surface (components.md, Card): `.matter-raised`. The surface radius, surface-1, an inset hairline and the
 *   top highlight, and no outer shadow (R3). Never glass (R3), never an accent rail.
 * - Padding follows the cover. A plain card pads space-6. With an inset cover the card pads space-1 (4px),
 *   the cover takes the control radius (4 + 4 = 8, so the corners nest) and CardBody pads space-4 above and
 *   at the sides, space-3 below. With a bleed cover the card pads nothing, the cover runs to the edges and
 *   takes the card's surface radius at the top, and CardBody pads space-6. Card tells its parts which one it is.
 * - A linked card holds one real link or button (CardLink), stretched over the whole card by its ::after.
 *   That keeps the semantics right (the title is the accessible name, the card is one tab stop) without
 *   wrapping block content in an <a>. Anything else clickable inside the card sits above it with `relative`.
 * - Hover (instant tier, color only): a linked card's fill moves one step, surface-1 to surface-2, and its
 *   cover steps to surface-3 so it keeps its edge. No lift, no shadow growth, no scale; the box never moves.
 *   An unlinked card has no hover, and in Matte a linked card has none either: a fade on paper reads as switched off.
 *   Touch loses nothing, because hover reveals nothing.
 * - Focus by modality: :focus-visible on the link draws the 2px focus ring around the whole card, at a 2px
 *   offset, and the link's own outline is removed so the two never stack.
 * - Light: `lit` adds `.matter-lit .matter-grain` as the card's own top light. It is optional and static (R2).
 *   The page already has one light source (R2), so use it on one card, not on a set.
 * - Ink (`tone="ink"`, Flat's ink card, v1.17 call 4): at most one per view, the ink as a rounded square holding one
 *   live thing (a Stat, a live run, a timer). Black on a light page, white on a dark one, with no ring and no shadow;
 *   its words are the paper's color and its one color is the first data hue, on its data only, so give what it holds
 *   no tone and no link. It is `.matter-ink` (tokens.css), which does nothing outside Flat: in every other world an ink
 *   card is that world's own card, unchanged.
 * - Work: CardProgress is the line under a card's name that says how its one job is going. In Matte the whole card
 *   fills behind it (worlds/matte/card.tsx); elsewhere the world's Progress bar sits under the words. It is for a card
 *   that is one job. A table row, a dialog, a card with two jobs and anything that is not a card keep a Progress.
 * - Motion: the card itself has only the hover fade. In Matte, CardProgress's tint moves on to each new value and fades
 *   when done (tokens.css), and elsewhere the Progress under the words moves as Progress does. The entrance cascade for a
 *   set of cards belongs to the page (see List and cards).
 */
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type HTMLAttributes, type ReactNode } from "react";
import { byWorld, useMaterial } from "@/motion";
import { Light } from "@/motion/light";
import { Progress } from "@/components/progress";
import { CardProgressDeviceBody } from "@/worlds/device/card";
import { CardProgressMatteBody } from "@/worlds/matte/card";
import { cardPlainLook } from "@/worlds/plain/card";

/** How a cover sits in its card. "none" is a card with no cover. */
type CoverStyle = "none" | "inset" | "bleed";
const CoverContext = createContext<CoverStyle>("none");

/* -------------------------------------------------------------------------- */
/* Card                                                                       */
/* -------------------------------------------------------------------------- */

const cardPadding: Record<CoverStyle, string> = {
  none: "p-6",
  inset: "p-1",
  bleed: "p-0",
};

const card =
  "matter-raised group/card relative flex min-w-0 flex-col rounded-surface " +
  // One list for the card's own hover fade and a one-job card's tint. The last two take no time until the card is one.
  "transition-[background-color,background-size,--card-fill-alpha] duration-[var(--dur-instant),var(--card-fill-size-dur),var(--card-fill-alpha-dur)] ease-[var(--ease-out),var(--card-fill-size-ease),var(--card-fill-alpha-ease)]"; /* matter-allow: matte-principles, the card that fills: its tint moves as a background, which takes no transform, and each property has its own time */

/* What a world may draw its own way: the card's answer to the pointer, the cover's ground and the link's words. */
const look = {
  card: "has-[[data-card-link]]:hover:bg-surface-2",
  cover: "bg-surface-2 transition-[background-color] duration-(--dur-instant) ease-matter group-has-[[data-card-link]]/card:group-hover/card:bg-surface-3",
  link: "",
  /* The card's own light, for `lit`. */
  lit: "matter-lit matter-grain",
};

function useCardLook(): typeof look {
  /* Matte reads .matter-lit as its black key (tokens.css), so a lit card there is paper like any other. */
  /* Press has no light of the card's own: a wash of color behind the words reads as decoration. */
  return byWorld(useMaterial(), { press: { ...look, lit: "" }, flat: look, device: look, rack: look, heat: look, plain: cardPlainLook, /* Matte's paper and picture hold still under the pointer: a fade there reads as switched off. */
    matte: { card: "", cover: "bg-surface-2", link: "", lit: "" } });
}

export type CardProps = HTMLAttributes<HTMLElement> & {
  /** The element. Use li when the card sits in a list or grid of ul, and keep article when it stands alone. */
  as?: "article" | "div" | "li" | "section";
  /** How a CardCover sits: inset pads the card by 4px and gives the cover the control radius, bleed runs it to the card's edges. Leave it out for a card with no cover. */
  cover?: "inset" | "bleed";
  /** Adds the card's own light: a soft accent falloff from the top, with a trace of grain. Keep it to one card per page. Press and Matte draw none. */
  lit?: boolean;
  /** "ink" makes it Flat's ink card: the ink as a rounded square for one live thing, at most one per view, its one color the first data hue on its data. Outside Flat it is the world's own card. Leave it out for paper. */
  tone?: "ink";
  /** The card's parts: a CardCover, then a CardBody with a CardTitle and a CardDescription. */
  children?: ReactNode;
  /** Extra classes for the card, such as a max width. */
  className?: string;
};

/** A raised card. A linked card holds a CardLink; its whole surface is the target and its fill steps on hover. */
export function Card({ as: Tag = "article", cover, lit = false, tone, className = "", children, ...rest }: CardProps) {
  const style: CoverStyle = cover ?? "none";
  const material = useMaterial();
  const own = useCardLook();
  return (
    <CoverContext.Provider value={style}>
      <Tag
        data-depth-part="card"
        data-body={material}
        data-card-surface={tone === "ink" ? "ink" : "paper"}
        className={[card, own.card, cardPadding[style], lit ? own.lit : "", tone === "ink" ? "matter-ink" : "", className].join(" ")}
        {...rest}
      >
        {children}
        {tone !== "ink" && <Light />}
      </Tag>
    </CoverContext.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/* CardCover                                                                  */
/* -------------------------------------------------------------------------- */

type Ratio = "8/5" | "16/9" | "4/3" | "1/1" | "auto";
const ratios: Record<Ratio, string> = {
  "8/5": "aspect-[8/5]",
  "16/9": "aspect-video",
  "4/3": "aspect-[4/3]",
  "1/1": "aspect-square",
  auto: "",
};

const coverShape: Record<CoverStyle, string> = {
  // Padded by 4px, so the surface radius less 4px sits concentric inside the card's: the control radius at every
  // shape but the pill, where the control radius would be rounder than the card.
  none: "rounded-[calc(var(--radius-surface)-4px)]",
  inset: "rounded-[calc(var(--radius-surface)-4px)]",
  // Full-bleed: it takes the card's surface radius at the top. A hairline drawn over it
  // (::before) stands in for the card's own, which the cover would otherwise hide.
  bleed:
    "rounded-t-surface before:pointer-events-none before:absolute before:inset-0 before:z-10 " +
    "before:rounded-t-surface before:shadow-[inset_0_0_0_1px_var(--line)] in-[[data-material=flat],[data-material=matte]]:before:shadow-none",
};

export type CardCoverProps = {
  /** An image with alt text, or decorative art that is aria-hidden. It fills the cover. */
  children?: ReactNode;
  /** The cover's shape: 8/5 (the default), 16/9, 4/3, 1/1, or auto to let the content set the height. */
  ratio?: Ratio;
  /** Adds the cover's own light and grain, as a lit hero would have. The art draws over it, so it shows on an empty or transparent cover. */
  lit?: boolean;
  /** Extra classes for the cover. */
  className?: string;
};

/** The picture at the top of a card. It fills surface-2, and steps to surface-3 when its linked card is hovered. */
export function CardCover({ children, ratio = "8/5", lit = false, className = "" }: CardCoverProps) {
  const style = useContext(CoverContext);
  const own = useCardLook();
  return (
    <div
      data-card-cover=""
      className={[
        "relative shrink-0 overflow-hidden",
        own.cover,
        coverShape[style],
        ratios[ratio],
        lit ? own.lit : "",
        className,
      ].join(" ")}
    >
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* CardBody, CardTitle, CardDescription                                       */
/* -------------------------------------------------------------------------- */

const bodyPadding: Record<CoverStyle, string> = {
  // The card pads space-6 itself.
  none: "",
  // space-4 above and at the sides, space-3 below (components.md).
  inset: "px-4 pt-4 pb-3 in-[[data-material=plain]]:px-0 in-[[data-material=plain]]:pb-0",
  bleed: "p-6 in-[[data-material=plain]]:px-0 in-[[data-material=plain]]:pt-4 in-[[data-material=plain]]:pb-0",
};

export type CardBodyProps = {
  /** The text and anything under it. Put the title and description first; a row of tags can follow with `mt-4`, or `mt-auto` to sit at the bottom of a taller card. */
  children?: ReactNode;
  /** Extra classes for the body. */
  className?: string;
};

/** The padded text area under a cover, or the whole card when it has no cover. It grows to fill a taller card. */
export function CardBody({ children, className = "" }: CardBodyProps) {
  const style = useContext(CoverContext);
  return <div className={["flex flex-1 flex-col gap-1", bodyPadding[style], className].join(" ")}>{children}</div>;
}

export type CardTitleProps = {
  /** The heading level. Pick the one that fits the page's outline; it changes the semantics only, never the size. */
  as?: "h2" | "h3" | "h4";
  /** The title text. Wrap it in a CardLink to make the card a link. */
  children: ReactNode;
  /** Extra classes for the title, such as truncate. */
  className?: string;
};

/** The card's name, in body size and fg. A real heading, so a screen reader can list the cards. */
export function CardTitle({ as: Tag = "h3", children, className = "" }: CardTitleProps) {
  return <Tag className={"text-body font-title text-fg " + className}>{children}</Tag>;
}

export type CardDescriptionProps = {
  /** One or two short lines about the card. */
  children: ReactNode;
  /** Extra classes for the description, such as truncate. */
  className?: string;
};

/** Supporting text in small size and fg-subtle. */
export function CardDescription({ children, className = "" }: CardDescriptionProps) {
  return <p className={"text-small text-fg-subtle " + className}>{children}</p>;
}

/* -------------------------------------------------------------------------- */
/* CardLink                                                                   */
/* -------------------------------------------------------------------------- */

const link =
  "cursor-pointer text-left outline-none focus-visible:outline-none " +
  // The stretched target, and the focus ring on the whole card (not on the link's own text).
  "after:absolute after:inset-0 after:rounded-surface " +
  "focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-focus";

export type CardLinkProps = Omit<ComponentProps<"a">, "ref" | "href"> & {
  /** Where the card goes. Leave it out and CardLink renders a button, so use onClick for the action. */
  href?: string;
};

/**
 * The one link or button that makes a card clickable. Put it around the title text. Its ::after covers the
 * whole card, so the card is the target and the title is the name. It must sit inside a Card.
 */
export function CardLink({ href, className = "", children, ...rest }: CardLinkProps) {
  const own = useCardLook();
  if (href !== undefined) {
    return (
      <a href={href} data-card-link="" className={[link, own.link, className].join(" ")} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <button
      type="button"
      data-card-link=""
      className={[link, own.link, className].join(" ")}
      {...(rest as ComponentProps<"button">)}
    >
      {children}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* CardProgress                                                               */
/* -------------------------------------------------------------------------- */

export type CardProgressProps = {
  /** How far along the work is, from 0 to 100. At 0 it is waiting. */
  value: number;
  /** What the work is on, such as "cover.jpg" or "Weekly report". It is the progress bar's name for a screen reader, is not shown, and leads the words said at the end. */
  label: string;
  /** The words you see, such as "Uploading, 3.2 of 8.4 MB". A screen reader hears the words as they are drawn. An icon can lead them, as a mark. */
  children: ReactNode;
  /** The work has finished, well or badly. The words then say what happened. */
  done?: boolean;
};

/** What a body draws: the words, and the world's way of showing how far. */
export type CardProgressBodyProps = {
  /** How far along, 0 to 1. */
  share: number;
  /** Under way: past nothing and not done. */
  running: boolean;
  /** The words, which are the progress bar for a screen reader. */
  words: ReactNode;
  /** The world's ordinary bar. It keeps its room, unseen, while the work waits and after it is done. */
  bar: ReactNode;
};

/** What a screen reader would read in the words: what is hidden from it, such as a RollingNumber's digits, is left out. */
function spoken(node: Node): string {
  if (node instanceof Element && node.getAttribute("aria-hidden") === "true") return "";
  return node.nodeType === Node.TEXT_NODE ? (node.textContent ?? "") : Array.from(node.childNodes, spoken).join("");
}

/** The world's ordinary bar under the words. */
function CardProgressBarBody({ words, bar }: CardProgressBodyProps) {
  const material = useMaterial();
  return (
    <div data-body={material} className="grid min-w-0 gap-3">
      {words}
      {bar}
    </div>
  );
}

/**
 * The line under a card's name that says how the card's one job is going. Put it in a Card, after the title: in Matte
 * the whole card fills as the value grows, and in every other world a thin bar sits under the words.
 */
export function CardProgress({ value, label, children, done = false }: CardProgressProps) {
  const Body = byWorld(useMaterial(), { press: CardProgressBarBody, device: CardProgressDeviceBody, matte: CardProgressMatteBody });
  const now = Math.max(0, Math.min(100, value));
  const running = !done && now > 0;

  /* The words are read off the page, so a component among them is heard too, even when only it changes. */
  const line = useRef<HTMLParagraphElement>(null);
  const [words, setWords] = useState("");
  useLayoutEffect(() => {
    const el = line.current;
    if (!el) return;
    const read = () => setWords(spoken(el));
    read();
    const watch = new MutationObserver(read);
    watch.observe(el, { childList: true, characterData: true, subtree: true });
    return () => watch.disconnect();
  }, []);

  /* The end is said once, when the words have settled: they are read a moment after `done` turns, so the last words of
     the work are never said first. A card that was already done when it appeared says nothing. */
  const ran = useRef(false);
  const [said, setSaid] = useState("");
  useEffect(() => {
    if (!done) {
      ran.current = true;
      setSaid("");
      return;
    }
    if (!ran.current) return;
    const t = window.setTimeout(() => setSaid(`${label}: ${words}`), 100);
    return () => window.clearTimeout(t);
  }, [done, label, words]);

  return (
    <div data-card-progress="" className="min-w-0">
      <Body
        share={now / 100}
        running={running}
        words={
          /* One sentence, whatever it is made of. Only an icon that leads it is set apart, with the lines hanging beside it. */
          <p
            ref={line}
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(now)}
            aria-valuetext={words}
            className="relative min-w-0 text-small tabular-nums text-fg-muted [&_svg]:inline-block [&>svg:first-child]:absolute [&>svg:first-child]:start-0 [&>svg:first-child]:top-0.5 has-[>svg:first-child]:ps-[22px]"
          >
            {children}
          </p>
        }
        bar={
          /* The bar only repeats the words, so it is hidden from a screen reader and shows no reading of its own. It
             stops short of 100: whether the work has finished is `done`'s to say, not Progress's. */
          <div aria-hidden="true" className={running ? undefined : "invisible"}>
            <Progress label="" value={running ? Math.min(now, 99.9) : 0} format={() => ""} />
          </div>
        }
      />
      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
