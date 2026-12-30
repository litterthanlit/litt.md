/**
 * Accordion: sections that open in place, such as questions and answers, groups of settings or a long spec
 * (taste/anatomies.md, Accordion). Built on Radix Accordion for the roles, the keyboard and the open state;
 * everything visual is ours.
 *
 * - Loud: the open section's title, in ink at the title weight. Every other title is ink at the body weight.
 * - Look: titles split by 1px --line hairlines, one above the first and one below each section, and no cards, fills
 *   or accent. Each title is a full-width button at least 44px tall with a grey chevron (--fg-subtle) at its end that
 *   points down once the section is open and turns ink on hover. The content sits under its title in --fg-muted at the
 *   reading measure (--measure).
 * - Behavior: one section open at a time, and pressing the open one closes it, unless `multiple`. Each title sits in a
 *   heading, h3 unless headingLevel says otherwise, and carries aria-expanded and aria-controls (Radix).
 * - Device: each chevron stands on a small key that stays down while its section is open.
 * - Motion: opening pushes what is below it; no height and no row is animated. Content a press opened fades in on the
 *   responsive tier, and the chevron turns on the same tier. A key (Enter, Space) opens and turns at once, as nothing a
 *   keyboard does animates (lastInput, @/motion). Nothing animates on first paint: a section that starts open is simply
 *   there. Closing takes the content away at once. Reduced motion zeroes both.
 * - Touch: there is no hover, so on a coarse pointer a pressed title fills at fg 6% (instant tier, color only).
 * - Focus by modality: :focus-visible only, the 2px ring at a 2px offset around the title.
 * - One body for every world: the world gives it its ink, hairline and type through the tokens.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { motion } from "motion/react";
import { ChevronRightIcon } from "@/components/icons";
import { lastInput, useMaterial, useTransition } from "@/motion";

/** One section of the accordion. */
export type AccordionItem = {
  /** Unique in this accordion. It is what `value` and `onValueChange` speak in. */
  id: string;
  /** The section's name: the title you press, and the button's accessible name, so keep it short and plain. */
  title: string;
  /** What the section holds: text, a list, a few settings. Paragraphs space themselves, so give them a gap or margin. */
  content: ReactNode;
  /** Greys the title out and keeps it from opening. Tab and the arrow keys skip it. */
  disabled?: boolean;
};

/** What the open state holds: one id with one section open at a time ("" when all are closed), a list with `multiple`. */
export type AccordionValue<M extends boolean> = M extends true ? string[] : string;

export type AccordionProps<M extends boolean = false> = {
  /** The sections, in order, each `{ id, title, content }`. */
  items: AccordionItem[];
  /** The open section's id, or a list of them with `multiple`, when you hold it. Pair it with onValueChange. Without it every section starts closed. */
  value?: AccordionValue<M>;
  /** Called with the new open value each time a section opens or closes: an id ("" when all are closed), or a list with `multiple`. */
  onValueChange?: (value: AccordionValue<M>) => void;
  /** Lets several sections stay open at once. Then `value` is a list. */
  multiple?: M;
  /** The heading level each title sits in. Pick the one that fits the page's outline; the size never changes. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Extra classes for the root, such as a width or a margin. */
  className?: string;
};

const toList = (v: string | string[] | undefined): string[] => (Array.isArray(v) ? v : v ? [v] : []);

const trigger =
  "group/trigger flex min-h-control-md w-full cursor-pointer items-center gap-4 rounded-control py-3 text-left text-body text-fg font-normal " +
  "data-[state=open]:font-title " +
  "[-webkit-tap-highlight-color:transparent] matter-press " +
  "enabled:pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

/* Device: the chevron stands on a small key. It goes down under the hand and stays down while its section is open. */
const DEVICE_KEY =
  "grid size-8 shrink-0 place-items-center rounded-[calc(var(--radius-control)-4px)] bg-block shadow-(--key-lift) forced-colors:border " +
  "transition-[translate,background-color] duration-(--dur-instant) ease-matter " +
  "group-enabled/trigger:group-active/trigger:translate-y-(--press-sink) group-enabled/trigger:group-active/trigger:shadow-(--block-press) " +
  "group-data-[state=open]/trigger:translate-y-(--press-depth) group-data-[state=open]/trigger:bg-[color-mix(in_oklab,var(--block),var(--tray)_55%)] group-data-[state=open]/trigger:shadow-(--block-press) " +
  "group-disabled/trigger:bg-surface-2 group-disabled/trigger:shadow-[inset_0_0_0_1px_var(--line)]";

/** Sections that open in place: titles in ink split by hairlines, the open one at weight, its content under it. */
export function Accordion<M extends boolean = false>({
  items,
  value: valueProp,
  onValueChange,
  multiple,
  headingLevel = 3,
  className = "",
}: AccordionProps<M>) {
  const [inner, setInner] = useState<string[]>([]);
  /* The hand behind the last open or close: a key's change is drawn at once, a press's moves. */
  const [hand, setHand] = useState<"keyboard" | "pointer">("pointer");
  const open = valueProp === undefined ? inner : toList(valueProp);
  const Heading = `h${headingLevel}` as const;
  const device = useMaterial() === "device";

  const turn = "group-data-[state=open]/trigger:rotate-90 " + (hand === "keyboard" ? "" : "transition-[rotate] duration-(--dur-responsive) ease-responsive");
  const chevron = <ChevronRightIcon className="text-fg-subtle transition-colors duration-(--dur-instant) ease-matter group-hover/trigger:text-fg group-disabled/trigger:text-fg-disabled" />;

  const change = (next: string[]) => {
    setHand(lastInput());
    setInner(next);
    onValueChange?.((multiple ? next : (next[0] ?? "")) as AccordionValue<M>);
  };

  const sections = items.map((item) => (
    <AccordionPrimitive.Item key={item.id} value={item.id} disabled={item.disabled} className="border-b border-line">
      <AccordionPrimitive.Header asChild>
        <Heading className="flex">
          <AccordionPrimitive.Trigger className={trigger}>
            <span className="min-w-0 flex-1">{item.title}</span>
            {/* Two layers: the turn is responsive, the color instant, and one element cannot pair two tiers. */}
            {device ? (
              <span aria-hidden="true" data-part="key" className={DEVICE_KEY}>
                <span className={"grid " + turn}>{chevron}</span>
              </span>
            ) : (
              <span aria-hidden="true" className={"grid shrink-0 " + turn}>
                {chevron}
              </span>
            )}
          </AccordionPrimitive.Trigger>
        </Heading>
      </AccordionPrimitive.Header>
      <Content instant={hand === "keyboard"}>{item.content}</Content>
    </AccordionPrimitive.Item>
  ));

  return multiple ? (
    <AccordionPrimitive.Root type="multiple" value={open} onValueChange={change} className={"border-t border-line " + className}>
      {sections}
    </AccordionPrimitive.Root>
  ) : (
    <AccordionPrimitive.Root
      type="single"
      collapsible
      value={open[0] ?? ""}
      onValueChange={(v) => change(v ? [v] : [])}
      className={"border-t border-line " + className}
    >
      {sections}
    </AccordionPrimitive.Root>
  );
}

/** A section's content: a region named by its title, mounted only while open. It fades in when a press opened it. */
function Content({ instant, children }: { instant: boolean; children: ReactNode }) {
  const enter = useTransition("responsive");
  /* Content that is open on first paint is simply there; only a section opened after it fades in. */
  const painted = useRef(false);
  useEffect(() => {
    painted.current = true;
  }, []);

  return (
    <AccordionPrimitive.Content asChild>
      <motion.div
        initial={painted.current && !instant ? { opacity: 0 } : false}
        animate={{ opacity: 1, transition: enter }}
        className="max-w-(--measure) pb-5 text-body text-fg-muted"
      >
        {children}
      </motion.div>
    </AccordionPrimitive.Content>
  );
}
