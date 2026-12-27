import { useState } from "react";
import { WeightBoard, type BoardCard, type BoardColumn, type BoardOrder } from "@/blocks/weight-board";
import { AppFrame, Page, Stage, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "weight-board",
  title: "Board with weight",
  lede: "A card is as tall as its work, and what doesn't fit doesn't go in.",
  order: 30.01,
  group: "Blocks",
  worlds: ["press"],
  verbs: ["drag", "press"],
  summary:
    "A task board where a card is as tall as the work in it and a column's tray is as deep as the work it may hold, so the space left is the time left. A card that does not fit does not go in, and the words over the column say why. Drag a card, hold it with a finger, or lift it with Space and move it with the arrows. It takes your cards, columns and order. It belongs to Press.",
  tiers: ["instant", "responsive"],
  block: "weight-board",
};

const CARDS: BoardCard[] = [
  { id: "checkout", title: "Rebuild the ticket checkout", who: "Ines Prado", days: 4 },
  { id: "refunds", title: "Refund emails", who: "Theo Lind", days: 1 },
  { id: "seats", title: "Seat map on phones", who: "Mara Okafor", days: 3 },
  { id: "gifts", title: "Gift cards", who: "Theo Lind", days: 3 },
  { id: "badge", title: "Fix the sold out badge", who: "Ines Prado", days: 1 },
  { id: "waiting", title: "Waiting list for full shows", who: "Mara Okafor", days: 2 },
  { id: "scanner", title: "Door scanner app", who: "Sam Reyes", days: 5 },
  { id: "artist", title: "Artist page", who: "Sam Reyes", days: 2 },
  { id: "pay", title: "Apple Pay", who: "Ines Prado", days: 2 },
  { id: "photos", title: "Venue photos", who: "Theo Lind", days: 1 },
];

const COLUMNS: BoardColumn[] = [
  { id: "next", name: "Next" },
  { id: "doing", name: "Doing", holds: 10 },
  { id: "checking", name: "Checking", holds: 5 },
  { id: "done", name: "Done", done: true },
];

const ORDER: BoardOrder = {
  next: ["scanner", "gifts", "badge"],
  doing: ["checkout", "seats", "refunds"],
  checking: ["waiting"],
  done: ["pay", "artist", "photos"],
};

function BoardDemo() {
  const [order, setOrder] = useState(ORDER);
  return <WeightBoard label="Ticket shop" cards={CARDS} columns={COLUMNS} order={order} onOrderChange={setOrder} />;
}

const FIRST_CARDS: BoardCard[] = [
  { id: "long", title: "Write to everyone who holds a ticket for a show that has moved to another night", who: "Mara Okafor", days: 2 },
  { id: "short", title: "Answer the venue about the new door times", days: 1 },
];
const FIRST_COLUMNS: BoardColumn[] = [
  { id: "next", name: "Next" },
  { id: "doing", name: "Doing", holds: 4 },
  { id: "done", name: "Done", done: true },
];

function FirstDayDemo() {
  const [order, setOrder] = useState<BoardOrder>({ next: ["long", "short"] });
  return <WeightBoard label="First day" cards={FIRST_CARDS} columns={FIRST_COLUMNS} order={order} onOrderChange={setOrder} />;
}

function PhoneDemo() {
  return (
    <AppFrame label="Board with weight, phone" phone>
      <BoardDemo />
    </AppFrame>
  );
}

export default function WeightBoardPage() {
  return (
    <Page meta={meta}>
      <Stage
        title="A week's work"
        tier="responsive"
        size="lg"
        code="BoardDemo"
        caption="Drag Gift cards to Doing. It is three days of work and there is room for two, so the tray's edge turns to ink and the words over it say why. Move Refund emails out first and it goes in. From the keyboard, Space lifts a card, the arrows move it, Space puts it down and Escape puts it back."
      >
        <BoardDemo />
      </Stage>
      <Stage
        title="On the first day"
        tier="responsive"
        size="lg"
        code="FirstDayDemo"
        caption="Nothing is under way yet, so the trays stand empty at their full depth. A long title takes two lines on a card with the height for it and is cut on a one-day card, with the whole title in its tooltip and for a screen reader."
      >
        <FirstDayDemo />
      </Stage>
      <Stage title="On a phone" tier="responsive" code="PhoneDemo" caption="Each column takes three quarters of the screen and the next one shows beside it. Swipe between them, or hold a card for a moment to lift it and carry it to the side.">
        <PhoneDemo />
      </Stage>
    </Page>
  );
}
