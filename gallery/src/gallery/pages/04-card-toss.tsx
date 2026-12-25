import { useEffect, useRef } from "react";
import { DUSK_TIDE, OPEN_WATER, RED_SUN, SILK, SPRIG } from "../plates";
import { CardToss, type TossCardItem } from "@/components/card-toss";
import { useMotionDial } from "@/motion";
import { Page, Stage, type PageDocs, type PageMeta, type PageStudy } from "../kit";

export const meta: PageMeta = {
  id: "card-toss",
  title: "Card toss",
  lede: "A stack of picture cards you throw off the top.",
  order: 0.513,
  group: "Selection",
  verbs: ["drag"],
  worlds: ["flat"],
  summary:
    "Four or five picture cards in a stack. The top one follows your finger and tilts as it goes; throw it with a flick and the next one rises, or let it go short and it springs back. Undo brings the last card back from where it left, and when the stack is empty Shuffle again deals them all in a new order. It belongs to Flat.",
  tiers: ["responsive"],
  mechanism:
    "The top card is the hand's, one to one, tilting with how far it is from the middle; the cards under it rise as it leaves, from the same value, so a reversal is never out of step. On release the distance and the speed are weighed together: where the card is headed past a third of its width throws it, anything less springs it back, and both springs are seeded with the speed it was let go at. Undo and Shuffle again move the same values back. Arrow keys throw, Escape undoes. Reduced motion keeps the hand one to one and lands every card at once.",
};

export const docs: PageDocs = {
  components: ["card-toss"],
  exports: ["CardToss"],
  usage: `import { CardToss, type TossCardItem } from "@/components/card-toss";

<CardToss
  cards={[
    { id: "dusk", title: "Dusk tide", tone: "amber" },
    { id: "water", title: "Open water", tone: "blue" },
  ]}
  onToss={(card, side) => triage(card.id, side)}
/>`,
  use: [
    "Going through a short set one at a time and moving on, such as sorting a handful of pictures, with the way you throw saying keep or skip.",
    "A phone-first triage under Flat where a flick is quicker than two buttons.",
  ],
  skip: [
    "Another world's page. CardToss is drawn in Flat's paper; it needs data-material=\"flat\" on <html>.",
    "More than a handful of cards. Past five or six, use a list or Carousel.",
    "A choice that cannot be taken back, or one that needs reading before deciding. Use Dialog or Card picker.",
  ],
  keyboard: [
    [["Tab"], "Moves focus to the stack, then Undo."],
    [["Arrow Left"], "Throws the top card to the left."],
    [["Arrow Right", "Enter", "Space"], "Throws the top card to the right. On an empty stack, Enter or Space shuffles."],
    [["Escape", "Backspace"], "Brings the last card back. While dragging, Escape puts the card back instead."],
  ],
  a11y: [
    "The stack is a focusable group named by its label, its count and the title of the card on top; the cards behind it are hidden from assistive tech.",
    "Every toss, undo and shuffle is announced once in a polite status region, in words.",
    "Undo and Shuffle again are real buttons, and the one accent fill is only on Shuffle again.",
    "Under reduced motion the card follows the hand one to one, then lands at once; nothing flies.",
  ],
};

/* The gallery's own pictures: the part ships drawn art, for an install. */
const CARDS: TossCardItem[] = [DUSK_TIDE, OPEN_WATER, SILK, RED_SUN, SPRIG].map(({ id, name, src, srcSet }) => ({ id, title: name, tone: "blue", image: { src, srcSet } }));

function StackDemo() {
  return <CardToss cards={CARDS} label="Picture stack" />;
}

function ReplayToss() {
  const { reduced } = useMotionDial();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    /* The keys do what a flick does: throw right, throw left, then bring one back. */
    const press = (key: string) => box.current?.querySelector("[data-slot=stack]")?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    const at = reduced ? [0, 0, 0] : [300, 900, 1700];
    const ids = [window.setTimeout(() => press("ArrowRight"), at[0]), window.setTimeout(() => press("ArrowLeft"), at[1]), window.setTimeout(() => press("Escape"), at[2])];
    return () => ids.forEach((t) => window.clearTimeout(t));
  }, [reduced]);
  return (
    <div ref={box}>
      <CardToss cards={CARDS} label="Picture stack" />
    </div>
  );
}

export const study: PageStudy = {
  object: <CardToss cards={CARDS} label="Picture stack" />,
  parts: [
    { name: "The top card", selector: "[data-slot=card]" },
    { name: "Its title", selector: "[data-slot=title]" },
    { name: "The stack", selector: "[data-slot=stack]" },
  ],
  states: {
    default: <CardToss cards={CARDS} label="Picture stack" />,
  },
  replay: {
    label: "Replay two throws",
    caption: "Watch the top card go right, the next go left, and the last one come back.",
    run: () => <ReplayToss />,
  },
};

export default function CardTossPage() {
  return (
    <Page meta={meta} docs={docs} study={study} tile={<CardToss cards={CARDS} label="Picture stack" />}>
      <Stage title="Picture stack" tier="responsive" code="StackDemo" caption="Flick the top card off either side. Short of a throw it springs back; Undo brings the last one back and Shuffle again deals them anew.">
        <StackDemo />
      </Stage>
    </Page>
  );
}
