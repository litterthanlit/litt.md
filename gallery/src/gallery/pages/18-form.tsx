import { Fragment, useId, useState } from "react";
import { Button } from "@/components/button";
import { Fieldset, Form, FormActions, FormSection, type FormError } from "@/components/form";
import { TextField } from "@/components/input";
import { Switch } from "@/components/switch";
import { useMaterial } from "@/motion";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "form",
  title: "Forms",
  lede: "Fields that make a page.",
  order: 7.09,
  group: "Layout",
  verbs: ["type"],
  summary:
    "How the fields make a page: one column with one accent, the submit. After a submit, a short list at the top says what to fix and takes focus, or words there say it worked. The list goes once everything on it is fixed, and nothing animates.",
  summaryByWorld: {
    matte: "How the fields make a page. A form with something to save sits on one white sheet, with its buttons in a quiet footer under a hairline: Cancel, then the one ink key. A page with nothing to save stays on the plain ground. After a submit, a short list at the top says what to fix and takes focus, or words there say it worked.",
  },
  tiers: ["instant"],
};

export const docs: PageDocs = {
  components: ["form"],
  exports: ["Form", "FormSection", "Fieldset", "FormActions", "focusFirstInvalid"],
  usage: `import { useState } from "react";
import { Button } from "@/components/button";
import { Form, FormSection, type FormError } from "@/components/form";
import { TextField } from "@/components/input";

function ShippingAddress() {
  const [errors, setErrors] = useState<FormError[]>([]);
  const error = (id: string) => errors.find((e) => e.id === id)?.message;

  return (
    <Form
      aria-label="Shipping address"
      onSubmit={async (data) => {
        const found: FormError[] = [];
        if (!data.get("name")) found.push({ id: "name", message: "Add your full name" });
        if (!data.get("street")) found.push({ id: "street", message: "Add a street" });
        setErrors(found); // the same list the form shows, so each field says its own
        if (found.length) return found;
        await saveAddress(data);
        return "Address saved.";
      }}
    >
      <FormSection title="Shipping address" description="Where the first box goes.">
        <TextField id="name" name="name" label="Full name" error={error("name")} />
        <TextField id="street" name="street" label="Street" error={error("street")} />
      </FormSection>
      <Button type="submit" variant="primary">Save address</Button>
    </Form>
  );
}`,
  use: [
    "Any page of fields with one submit. Return the problems from onSubmit and the form names them at the top, or return the words that say it worked.",
    "A settings page with several groups of fields. Give each group a FormSection: a heading under a hairline, then its fields.",
    "Fields that mean one thing together, such as an address. Put them in a Fieldset so a screen reader reads the legend with each field.",
    "A settings list of switches. Put them in a Fieldset with rows, so there is a hairline between one and the next.",
    "A submit beside a second button. FormActions puts them in a row, submit first, and stacks them on a phone.",
  ],
  skip: [
    "A dialog's fields. Keep the actions bottom right with the primary last. Use Dialog.",
    "One field beside its button, such as an email signup. Use Input next to a Button.",
    "Checkboxes or radios that share one choice. CheckboxGroup and RadioGroup are fieldsets already, with a legend and an error.",
    "A message about one field alone. Show it under that field with the error prop, because a toast leaves and the field stays wrong.",
  ],
  keyboard: [
    [["Tab", "Shift+Tab"], "Moves through the fields and buttons in reading order. After a failed submit, Tab from the list goes to its first link."],
    [["Enter"], "In a single-line field, submits the form. On a link in the list, moves focus to that field."],
  ],
  a11y: [
    "A real form with noValidate, so the browser's own bubbles do not compete. Name it with aria-label or aria-labelledby.",
    "After a submit, focus moves to the list of problems, or to the words that say it worked, which is how it is read out. It is not a live region, so nothing is said again while someone types. It goes once every field on it is fixed.",
    "Each problem is a link to its field. It moves focus by hand and never changes location.hash, and the page scrolls only when the field is near an edge.",
    "Each field still shows its own error with aria-invalid and aria-describedby. Pass it the same words as the link.",
    "While onSubmit's promise is pending the form is aria-busy and a second submit does nothing. Give the submit pending too, so it says so on screen.",
    "Fieldset is a real fieldset with a legend; its description and error are linked with aria-describedby, and disabled disables every control inside it.",
    "Mark the optional fields in their label's words, such as \"Company (optional)\". Do not use an asterisk, and do not disable the submit to say a field is wrong.",
  ],
};

/* ------------------------------------------------------------------ shared by the demos */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Stands in for your request. */
const pause = () => new Promise<void>((done) => window.setTimeout(done, 900));

/* ------------------------------------------------------------------ shipping address */

const ADDRESS = [
  { key: "name", label: "Full name", message: "Add your full name", autoComplete: "name", className: "" },
  { key: "street", label: "Street", message: "Add a street", autoComplete: "address-line1", className: "" },
  { key: "postcode", label: "Postcode", message: "Add a postcode", autoComplete: "postal-code", className: "max-w-40" },
  { key: "city", label: "City", message: "Add a city", autoComplete: "address-level2", className: "" },
  { key: "country", label: "Country", message: "Add a country", autoComplete: "country-name", className: "" },
];

function ShippingDemo() {
  /* Matte's sheet keeps its key in the footer, at its own width. */
  const matte = useMaterial() === "matte";
  const Actions = matte ? FormActions : Fragment;
  const uid = useId();
  const [errors, setErrors] = useState<FormError[]>([]);
  const [saving, setSaving] = useState(false);

  return (
    <Form
      aria-label="Shipping address"
      className="max-w-95"
      onSubmit={async (data) => {
        const found = ADDRESS.filter((f) => !String(data.get(f.key)).trim()).map((f) => ({ id: `${uid}-${f.key}`, message: f.message }));
        setErrors(found);
        if (found.length) return found;
        setSaving(true);
        await pause();
        setSaving(false);
        return "Address saved.";
      }}
    >
      <FormSection title="Shipping address" description="Where the first box goes." headingLevel={3}>
        {ADDRESS.map((f) => (
          <TextField
            key={f.key}
            id={`${uid}-${f.key}`}
            name={f.key}
            label={f.label}
            autoComplete={f.autoComplete}
            className={f.className}
            error={errors.find((e) => e.id === `${uid}-${f.key}`)?.message}
            onValueChange={(value) => value.trim() && setErrors((list) => list.filter((e) => e.id !== `${uid}-${f.key}`))}
          />
        ))}
      </FormSection>
      <Actions>
        <Button type="submit" variant="primary" pending={saving} className={matte ? "" : "w-full"}>
          Save address
        </Button>
      </Actions>
    </Form>
  );
}

/* ------------------------------------------------------------------ studio settings */

function StudioDemo() {
  const uid = useId();
  const [errors, setErrors] = useState<FormError[]>([]);
  const [saving, setSaving] = useState(false);
  const field = (key: "studio" | "billing") => ({
    id: `${uid}-${key}`,
    name: key,
    error: errors.find((e) => e.id === `${uid}-${key}`)?.message,
    /* The error goes the moment the value is right. */
    onValueChange: (value: string) => (key === "studio" ? value.trim() : EMAIL.test(value.trim())) && setErrors((list) => list.filter((e) => e.id !== `${uid}-${key}`)),
  });

  return (
    <Form
      aria-label="Studio settings"
      className="max-w-95"
      onSubmit={async (data) => {
        const found: FormError[] = [];
        if (!String(data.get("studio")).trim()) found.push({ id: `${uid}-studio`, message: "Name the studio" });
        if (!EMAIL.test(String(data.get("billing")).trim())) found.push({ id: `${uid}-billing`, message: "Use a full address, like ines@halo.studio" });
        setErrors(found);
        if (found.length) return found;
        setSaving(true);
        await pause();
        setSaving(false);
        return "Studio saved.";
      }}
    >
      <FormSection title="Studio" description="What clients see on every invoice." headingLevel={3}>
        <TextField {...field("studio")} label="Studio name" autoComplete="organization" defaultValue="Halo Studio" />
        <TextField {...field("billing")} label="Billing email" type="email" inputMode="email" autoComplete="email" defaultValue="ines@halo.studio" />
        <Fieldset legend="Invoice address" description="Printed on every invoice.">
          <TextField label="Street" name="street" autoComplete="address-line1" defaultValue="Bryggen 4" />
          <TextField label="City" name="city" autoComplete="address-level2" defaultValue="Bergen" />
        </Fieldset>
      </FormSection>

      <FormSection title="Notifications" description="What we email you about. Each takes effect when you save." headingLevel={3}>
        <Fieldset legend="Email" rows>
          <Switch name="builds" label="Email me when a build finishes" defaultChecked />
          <Switch name="digest" label="Weekly digest" description="A Monday email with visits and deploys." />
        </Fieldset>
      </FormSection>

      <FormActions>
        <Button type="submit" variant="primary" pending={saving}>
          Save changes
        </Button>
      </FormActions>
    </Form>
  );
}

/* ------------------------------------------------------------------ page */

/* ---------- the overview's tile, in each world's own data ---------- */

/** One section of a settings form: its title, its line and its fields. */
function ProfileTile() {
  return (
    <div className="w-full max-w-md">
      {/* Not "Profile": the wall can sit under the Settings block (Plain's home hero), whose section is named Profile,
          and two landmarks may not share a name. */}
      <FormSection title="Your details" description="Shown to the clients you invite to a project." headingLevel={3}>
        <TextField label="Name" autoComplete="name" defaultValue="Ines Ortega" />
        <TextField label="Email" type="email" inputMode="email" autoComplete="email" defaultValue="ines@halo.studio" />
      </FormSection>
    </div>
  );
}

/** Device: a section of the recorder's library settings. */
function SlateTile() {
  return (
    <div className="w-full max-w-md">
      <FormSection title="Slate" description="Written on every take's slate and on the sound report." headingLevel={3}>
        <TextField label="Recordist" autoComplete="name" defaultValue="Ana Ruiz" />
        <TextField label="Email" type="email" inputMode="email" autoComplete="email" defaultValue="ana@example.com" />
      </FormSection>
    </div>
  );
}

function ReaderTile() {
  return (
    <div className="w-full max-w-md">
      <FormSection title="Your details" description="Used only to send you the letter." headingLevel={3}>
        <TextField label="Name" autoComplete="name" defaultValue="Mara Lindqvist" />
        <TextField label="Email" type="email" inputMode="email" autoComplete="email" defaultValue="mara@example.com" />
      </FormSection>
    </div>
  );
}

export default function FormPage() {
  return (
    <Page meta={meta} docs={docs} tile={<ProfileTile />} tileByWorld={{ device: <SlateTile />, flat: <ReaderTile /> }}>
      <Stage
        title="Shipping address"
        code="ShippingDemo"
        caption="Press Save address with the fields empty: the list at the top says five things to fix and takes focus, and each link goes to its field. Each field says its own error too, and the list goes once all are fixed. Fill them in and save, and the words take the list's place."
      >
        <ShippingDemo />
      </Stage>

      <Stage
        title="Sections, a group and rows"
        align="start"
        code="StudioDemo"
        caption="Each section is a heading under a hairline, in one column at every width. The invoice address is a Fieldset: a grey legend and no frame. The two switches are a Fieldset with rows, parted by one hairline."
      >
        <StudioDemo />
      </Stage>
    </Page>
  );
}
