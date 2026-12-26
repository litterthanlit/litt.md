/**
 * Matte's scenes (scene.ts): money on paper. A limit order, the buying power behind it and the activity after it,
 * each a white card on the pale ground, held by a 0.5px ring and no border. The figure is big, at the body's weight (380), rows run
 * full-bleed between hairlines with a quiet icon beside the label, a gain is green and a loss is ink, and the one thing
 * to do is a lit ink key.
 */
import { useState, type ReactNode } from "react";
import { Button } from "@/components/button";
import { ArrowDownIcon, ArrowUpIcon, ClockIcon, FlagIcon, GridIcon, ListIcon, PlusIcon, SortIcon } from "@/components/icons";
import { Progress } from "@/components/progress";
import { Steps } from "@/components/steps";
import { Switch } from "@/components/switch";
import { CaseStudyImagesDemo, DashboardJobsDemo } from "../pages/15-card";
import type { Scene, SystemScenes } from "./scene";

/* The card: white paper on the ground, 22px, with its rows running to the edges. */
const Card = ({ label, children }: { label: string; children: ReactNode }) => (
  <section aria-label={label} className="matter-paper grid w-full max-w-sm min-w-0 grid-cols-[minmax(0,1fr)] rounded-surface text-fg">
    {children}
  </section>
);

/* A status pill: the accent at 18% as the fill, a dot and the word in the accent's text step (R5). */
const Status = ({ children }: { children: string }) => (
  <span className="inline-flex items-center gap-1.5 rounded-control bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] px-2.5 py-1 text-small font-title text-fg">
    <span aria-hidden="true" className="size-1.5 rounded-pill bg-accent" />
    {children}
  </span>
);

/* A key and its value: the label muted on the left with a line icon in the same grey, the value in ink on the right. */
const Row = ({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line px-[min(1.5rem,6vw)] py-4 first:border-t-0">
    <dt className="flex items-center gap-3 text-body text-fg-muted [&>svg]:size-5 [&>svg]:shrink-0">
      {icon}
      {label}
    </dt>
    <dd className="m-0 text-right text-body font-title text-fg tabular-nums">{children}</dd>
  </div>
);

/* ------------------------------------------------------------ a limit order */

function LimitOrder() {
  return (
    <Card label="Limit order">
      <header className="grid gap-5 px-[min(1.5rem,6vw)] pt-6 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-h3 text-fg">Limit order</h3>
          <Status>Open</Status>
        </div>
        <p className="text-figure text-[length:min(var(--text-figure),16vw)] text-fg tabular-nums">
          $350.00<span className="sr-only"> estimated total</span>
        </p>
      </header>
      <dl className="m-0 grid">
        <Row icon={<SortIcon aria-hidden="true" />} label="Order type">Limit buy</Row>
        <Row icon={<GridIcon aria-hidden="true" />} label="Quantity">4 shares</Row>
        <Row icon={<FlagIcon aria-hidden="true" />} label="Limit price">$87.50</Row>
        <Row icon={<ClockIcon aria-hidden="true" />} label="Good for">Until cancelled</Row>
      </dl>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,7.5rem),1fr))] gap-3 border-t border-line px-[min(1.5rem,6vw)] py-6">
        <Button className="w-full" variant="secondary">
          Edit
        </Button>
        <Button className="w-full" variant="primary">
          Cancel order
        </Button>
      </div>
    </Card>
  );
}

/* --------------------------------------------------------------- buying power */

function BuyingPower() {
  const [instant, setInstant] = useState(true);
  return (
    <Card label="Buying power">
      <header className="grid grid-cols-[minmax(0,1fr)] gap-1 px-6 pt-6 pb-5">
        <h3 className="text-small font-normal text-fg-muted">Buying power</h3>
        <p className="text-figure-lg text-[length:min(var(--type-figure-lg-size),14vw)]! text-fg tabular-nums">
          $2,140<span className="text-fg-muted">.18</span>
        </p>
        <p className="text-small text-fg-muted">
          <span className="inline-flex items-center gap-1 font-title text-fg"><ArrowUpIcon size={12} aria-hidden="true" className="shrink-0 text-success-mark" />$600.00</span> this week
        </p>
      </header>
      <div className="grid gap-5 border-t border-line px-6 py-5">
        <Progress label="Cash in use" value={62} />
        <p className="text-small text-fg-subtle">$3,540 of $5,680 is held for open orders.</p>
        <Switch label="Instant deposits" description="Trade the moment money arrives." checked={instant} onCheckedChange={setInstant} />
      </div>
      <div className="grid grid-cols-2 gap-3 border-t border-line p-6">
        <Button className="w-full" variant="primary" icon={<PlusIcon aria-hidden="true" />}>
          Add money
        </Button>
        <Button className="w-full" variant="secondary" icon={<SortIcon aria-hidden="true" />}>
          Transfer
        </Button>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------- activity */

const MOVES: { id: string; what: string; when: string; amount: string; gain: boolean; icon: ReactNode }[] = [
  { id: "deposit", what: "Deposit from Checking", when: "Today, 9:41", amount: "+$600.00", gain: true, icon: <ArrowDownIcon aria-hidden="true" /> },
  { id: "buy", what: "Bought 4 shares", when: "Yesterday", amount: "$350.00", gain: false, icon: <ArrowUpIcon aria-hidden="true" /> },
  { id: "fee", what: "Monthly fee", when: "2 Dec", amount: "$4.00", gain: false, icon: <ListIcon aria-hidden="true" /> },
];

function Activity() {
  return (
    <Card label="Activity">
      <header className="grid gap-5 px-6 pt-6 pb-5">
        <h3 className="text-h3 text-fg">Activity</h3>
        <Steps
          label="Your deposit"
          current={1}
          steps={[
            { id: "sent", label: "Sent" },
            { id: "moving", label: "Moving" },
            { id: "arrived", label: "Arrived" },
          ]}
        />
      </header>
      <ul aria-label="Recent activity" className="m-0 grid list-none p-0">
        {MOVES.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line px-6 py-4">
            <span className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-control bg-surface-3 text-fg-muted [&>svg]:size-5">{m.icon}</span>
              <span className="grid min-w-0 gap-0.5">
                <span className="truncate text-body font-title text-fg">{m.what}</span>
                <span className="text-small text-fg-muted">{m.when}</span>
              </span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-body font-title tabular-nums text-fg">{m.gain && <ArrowUpIcon size={12} aria-hidden="true" className="shrink-0 text-success-mark" />}{m.amount}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

const scenes: Scene[] = [
  { id: "limit-order", title: "A limit order", line: "A large figure over hairline rows: each label has a quiet icon on the left and its value in ink on the right, the status is a word in a pale chip, and the one action is a lit ink key.", Render: LimitOrder },
  { id: "buying-power", title: "Buying power", line: "What is left to spend, in a figure that stays tabular, with a gain in green and the ink for everything else; a range and a switch carry the ink.", Render: BuyingPower },
  { id: "adding-images", title: "Adding images", line: "Each card is one job, so the card is the progress: a soft tint crosses it while the upload runs, and clears when it is in.", Render: CaseStudyImagesDemo },
  { id: "jobs", title: "Jobs today", line: "A dashboard's jobs, each filling its own card. One waits, one failed and keeps its words, and neither has a tint.", Render: DashboardJobsDemo },
  { id: "activity", title: "Activity", line: "A transfer's steps in a row of names, then the money that moved: a gain is green, a loss is only ink.", Render: Activity },
];

export const matte: SystemScenes = { scenes, cover: "limit-order" };
