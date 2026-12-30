import { useId, useState } from "react";
import { FieldErrorWords } from "@/components/input";
import { Button } from "@/components/button";
import { CardPicker, CoverPicker, type GradientCover } from "@/components/card-picker";
import { useMaterial } from "@/motion";
import { AlertIcon, BoxIcon, BuildingIcon, CodeIcon, PinIcon, UserIcon, UsersIcon, ZapIcon } from "@/components/icons";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "card-picker",
  title: "Card picker",
  lede: "One choice shown as cards.",
  order: 3.06,
  group: "Selection",
  verbs: ["select"],
  summary:
    "One choice shown as a column of cards, each with a picture or a price. The chosen card has a 2px ink ring and nothing else.",
  summaryByWorld: { device: "One choice shown as a column of big keys, each with a picture or a price. The chosen one stays down with an ink bar at its foot." },
  tiers: ["instant"],
};

export const docs: PageDocs = {
  components: ["card-picker"],
  exports: ["CardPicker", "CoverPicker"],
  usage: `import { useState } from "react";
import { CardPicker } from "@/components/card-picker";

const [delivery, setDelivery] = useState<string | null>(null);

// An option can also have a picture: an icon, a logo or a small image.
<CardPicker
  legend="Delivery"
  name="delivery"
  value={delivery}
  onValueChange={setDelivery}
  className="max-w-md"
  options={[
    { value: "standard", label: "Standard", description: "Thursday", detail: "Free" },
    { value: "express", label: "Express", description: "Tomorrow by noon", detail: "$12" },
    { value: "pickup", label: "Pick up", description: "Today, at Bay Street", detail: "Free" },
  ]}
/>`,
  use: [
    "One choice from two to six where each answer carries a picture or a price: a delivery, a plan, an onboarding question.",
    "A question in a form. The cards are native radios, so name, required and the form value work as usual.",
    "Choosing the header art for a site, a letter or a profile from a few covers you made: CoverPicker.",
  ],
  skip: [
    "A choice with neither a picture nor a price. It needs no box: use the Segmented control, or a CheckboxGroup for several.",
    "More than six options, or a long list. Use a RadioGroup or a Select.",
    "A product's size or color. Use the Option picker, which writes the choice after its name and says when it is sold out.",
    "Cards that hold links or buttons. A card here is one label around one radio; use Cards beside a RadioGroup.",
  ],
  keyboard: [
    [["Tab"], "Moves focus into the picker, onto the chosen card, or the first card when none is chosen. Press it again to leave."],
    [["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"], "Moves to the previous or next card and chooses it, wrapping at either end. Disabled cards are skipped."],
  ],
  a11y: [
    "A fieldset of native radios named by its legend, or by aria-label when there is none.",
    "A card's radio is named by its title, then described by its line and its detail: Express, Tomorrow by noon, $12.",
    "Pictures are hidden from screen readers, so the title must stand alone.",
    "The chosen card is told by the width of its ring, never by color alone, in forced colors too.",
    "A card is at least 64px tall. A disabled card is greyed and skipped by the arrow keys; its line stays readable, since it says why.",
    "aria-invalid draws every hairline in the danger color and marks the radios. Draw the message yourself and link it with aria-describedby.",
  ],
};

const DELIVERIES = [
  { value: "standard", label: "Standard", description: "Thursday", detail: "Free", picture: <BoxIcon /> },
  { value: "express", label: "Express", description: "Tomorrow by noon", detail: "$12", picture: <ZapIcon /> },
  { value: "pickup", label: "Pick up", description: "Today, at Bay Street", detail: "Free", picture: <PinIcon /> },
];

function DeliveryDemo() {
  return <CardPicker legend="Delivery" name="delivery" defaultValue="standard" options={DELIVERIES} className="w-full max-w-md" />;
}

const PLANS = [
  { value: "free", label: "Free", description: "Your trial has ended.", detail: "$0", disabled: true },
  { value: "pro", label: "Pro", description: "Unlimited projects and previews.", detail: "$12 a month" },
  { value: "team", label: "Team", description: "Roles, an audit log and SSO.", detail: "$40 a month" },
];

function PlanDemo() {
  return <CardPicker legend="Plan" name="plan" defaultValue="pro" options={PLANS} className="w-full max-w-md" />;
}

function OnboardingDemo() {
  const [use, setUse] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [sent, setSent] = useState("");
  const noteId = useId();
  return (
    <form
      noValidate
      className="grid w-full max-w-md gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!use) return setMissing(true);
        setSent(`Sent use=${use}.`);
      }}
    >
      <div className="grid gap-2">
        <CardPicker
          legend="What will you use Halo for?"
          name="use"
          required
          value={use}
          onValueChange={(v) => {
            setUse(v);
            setMissing(false);
          }}
          aria-invalid={missing}
          aria-describedby={missing ? noteId : undefined}
          options={[
            { value: "personal", label: "Personal", description: "Notes and side projects.", picture: <UserIcon /> },
            { value: "team", label: "My team", description: "Shared projects and reviews.", picture: <UsersIcon /> },
            { value: "company", label: "My company", description: "Every team, with SSO.", picture: <BuildingIcon /> },
            { value: "code", label: "Code", description: "Repositories and builds.", picture: <CodeIcon /> },
          ]}
        />
        {missing && (
          <p id={noteId} role="alert" className="flex items-center gap-1.5 text-small text-danger">
            <FieldErrorWords mark={<AlertIcon className="shrink-0" />}>Pick one to continue.</FieldErrorWords>
          </p>
        )}
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit">Continue</Button>
        <p role="status" className="text-small text-fg-subtle">
          {sent}
        </p>
      </div>
    </form>
  );
}

/* ---------- the overview's tile ---------- */

function DeliveryTile() {
  return <CardPicker aria-label="Delivery" defaultValue="standard" options={DELIVERIES.slice(0, 2)} className="w-full max-w-xs" />;
}

/* The Flat studies' three covers. Artwork, not tokens: content a host passes in, as it would images. */
const COVERS: GradientCover[] = [
  { id: "wakatake", name: "Wakatake", line: "Young bamboo, through the leaves", seed: 2, stops: ["#264d35", "#3b6e4e", "#6da47a", "#a9cba3", "#e1ecdc"] }, // matter-allow: artwork, a cover's stops (the Depth studies, Gradient keys)
  { id: "ai", name: "Ai", line: "Indigo, fading to asagi blue", seed: 2, stops: ["#16213d", "#1f2f54", "#3f5f8f", "#7fa6c2", "#c9dde6"] }, // matter-allow: artwork, a cover's stops (the Depth studies, Gradient keys)
  { id: "sakura", name: "Sakura", line: "Cherry blossom, fading to shell white", seed: 2, stops: ["#b06e7c", "#d796a6", "#e9b5c1", "#f5d8de", "#fbf2ee"] }, // matter-allow: artwork, a cover's stops (the Depth studies, Gradient keys)
];


function CoverDemo() {
  const [cover, setCover] = useState("wakatake");
  return <CoverPicker covers={COVERS} value={cover} onValueChange={setCover} />;
}

export default function CardPickerPage() {
  /* CoverPicker is drawn for Depth only. */
  const depth = useMaterial() === "flat";
  return (
    <Page meta={meta} docs={docs} tile={<DeliveryTile />}>
      <Stage
        title="A delivery"
        tier="instant"
        code="DeliveryDemo"
        caption="Each card carries a picture and a price, so each is a box. The chosen one is marked and the others are not (in Device it stays down like a latched key). Every title is the same ink and weight, so nothing reflows when the choice moves."
      >
        <DeliveryDemo />
      </Stage>

      <Stage
        title="A plan"
        tier="instant"
        code="PlanDemo"
        caption="No pictures here: the price is what makes each a card. Free is disabled and skipped by the arrow keys, and its line says why."
      >
        <PlanDemo />
      </Stage>

      <Stage
        title="An onboarding question"
        tier="instant"
        code="OnboardingDemo"
        caption="Nothing is chosen until the person answers, because a question must not answer itself. Continue with nothing chosen turns every hairline to the danger color and says why under the cards."
      >
        <OnboardingDemo />
      </Stage>

      {depth && (
        <Stage
          title="A cover"
          tier="responsive"
          code="CoverDemo"
          caption="Depth only: when the picture is the choice, the cards become swatches under one live cover. Pick a swatch and the new cover runs out along the streaks from that side, while its name rises into place. Move over the picture and it streams under your hand; press it and it rings out from where you pressed."
        >
          <CoverDemo />
        </Stage>
      )}

    </Page>
  );
}
