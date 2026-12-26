import { useRef, useState } from "react";
import { SplitBill, type Bill, type BillPerson } from "@/blocks/split-bill";
import { AppFrame, Page, Stage, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "split-bill",
  title: "Split the bill",
  lede: "Mark what each person had, then tear off their slips.",
  order: 30.03,
  group: "Blocks",
  worlds: ["matte"],
  verbs: ["press", "select"],
  summary:
    "A receipt with a slip for each person along its foot. Pick a person, then press or run down the lines they had. A line two people had is shared between them, and the slips always add up to the bill. When every line has someone, the slips tear off and go out. If they don't send, the receipt stays whole and says so. It belongs to Matte.",
  tiers: ["instant", "expressive"],
  block: "split-bill",
};

const BILL: Bill = {
  place: "Bistro Lipa",
  lines: [
    { id: "bread", name: "Sourdough and butter", price: 750 },
    { id: "hake", name: "Roast hake", price: 2650 },
    { id: "tortelli", name: "Pumpkin tortelli", price: 2200 },
    { id: "steak", name: "Steak for two", price: 6800 },
    { id: "wine", name: "Bottle of Mavrud", price: 4200 },
    { id: "water", name: "Sparkling water", price: 600 },
    { id: "tart", name: "Fig tart", price: 1150 },
  ],
};
const PEOPLE: BillPerson[] = [
  { id: "mara", name: "Mara Okafor" },
  { id: "theo", name: "Theo Lind" },
  { id: "ines", name: "Ines Prado" },
  { id: "sam", name: "Sam Reyes" },
];
const HAD: Record<string, string[]> = { hake: ["mara"], tortelli: ["ines"], steak: ["theo", "sam"] };

/** Stands in for your request. */
const request = () => new Promise<void>((done) => setTimeout(done, 500));

function BillDemo() {
  const [had, setHad] = useState(HAD);
  return <SplitBill bill={BILL} people={PEOPLE} had={had} onHadChange={setHad} onSend={request} />;
}

function FailedDemo() {
  const [had, setHad] = useState<Record<string, string[]>>({ ...HAD, bread: ["mara", "theo"], wine: ["theo", "ines", "sam"], water: ["mara"], tart: ["ines"] });
  const tries = useRef(0);
  /* The first try fails, as a request does with no signal. */
  const send = async () => {
    await request();
    if (tries.current++ === 0) throw new Error("offline");
  };
  return <SplitBill bill={BILL} people={PEOPLE} had={had} onHadChange={setHad} onSend={send} />;
}

const SEVEN: BillPerson[] = [...PEOPLE, { id: "yuki", name: "Yuki Tanaka" }, { id: "otto", name: "Otto Berg" }, { id: "leila", name: "Leila Haddad" }];
const PARTY: Bill = {
  place: "Kantine Nord",
  currency: "EUR",
  lines: [
    { id: "menu", name: "Set menu for seven", price: 23800 },
    { id: "wine", name: "Two bottles of Riesling", price: 5800 },
    { id: "coffee", name: "Coffee", price: 1050 },
    { id: "tip", name: "Tip", price: 3000 },
  ],
};

function PartyDemo() {
  const [had, setHad] = useState<Record<string, string[]>>({ menu: SEVEN.map((p) => p.id), wine: ["mara", "theo", "yuki"] });
  return <SplitBill bill={PARTY} people={SEVEN} had={had} onHadChange={setHad} onSend={request} />;
}

function PhoneDemo() {
  return (
    <AppFrame label="Split the bill, phone" phone>
      <BillDemo />
    </AppFrame>
  );
}

export default function SplitBillPage() {
  return (
    <Page meta={meta}>
      <Stage
        title="Dinner for four"
        tier="expressive"
        size="lg"
        code="BillDemo"
        caption="Mara's slip is picked, so the lines you press are Mara's. Run the mouse down a few at once. Share the rest splits what nobody has claimed, and then the slips can go."
      >
        <BillDemo />
      </Stage>
      <Stage title="When it doesn't send" tier="expressive" size="lg" code="FailedDemo" caption="Press Tear and send. The first try fails, so the receipt stays whole and a line says it didn't send. The same button tries again, and this time the slips tear.">
        <FailedDemo />
      </Stage>
      <Stage title="A party of seven" tier="expressive" size="lg" code="PartyDemo" caption="More than four people stand in two rows of slips. Three faces and a count stand on a line that most of them had. The tip is a line like any other, and the bill is in euros.">
        <PartyDemo />
      </Stage>
      <Stage title="On a phone" tier="expressive" code="PhoneDemo" caption="The same receipt in one narrow column. A finger taps its lines, so a swipe still scrolls.">
        <PhoneDemo />
      </Stage>
    </Page>
  );
}
