import { useState } from "react";
import { AddRow } from "@/components/add-row";
import { List } from "@/components/list";
import { Page, Stage, useReplay, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "add-row",
  title: "Add row",
  lede: "The last row of a list. Press it, type a name, press Enter.",
  order: 0.02,
  group: "Inputs",
  verbs: ["press", "type"],
  summary:
    "An empty list that starts with its own first row. The row becomes a field in the same place, so nothing opens over the page and nothing under it moves. Enter adds the name and keeps the field open for the next one. Use it where a name is enough, and Empty where it is not.",
  tiers: ["instant"],
};

export const docs: PageDocs = {
  components: ["add-row", "list"],
  exports: ["AddRow"],
  usage: `import { AddRow } from "@/components/add-row";
import { List } from "@/components/list";

const [collections, setCollections] = useState<string[]>([]);

// The row is the list's child, so it is the last row, and the only one while the list is empty.
<List label="Collections" items={collections.map((name) => ({ id: name, title: name }))}>
  <AddRow
    label="New collection"
    first="Make your first collection"
    empty={collections.length === 0}
    hint="A collection keeps projects together."
    onAdd={(name) => {
      if (collections.includes(name)) return \`There is already a collection called \${name}.\`;
      setCollections([...collections, name]);
    }}
  />
</List>

// In a list of your own, put it in the <ul>: it is an <li>.`,
  use: [
    "Making something that a name is enough for: a collection, a tag, a folder, a project.",
    "Making several in a row. The field stays open, so each one is a name and Enter.",
  ],
  skip: [
    "Inviting people, connecting an account or importing files. They need a sentence and a button, so use Empty.",
    "A cart, an activity log or a search that found nothing. A name adds nothing to them, so use Empty.",
    "Something that needs two or more answers before it can exist. Use a Form, in the page or in a Dialog.",
  ],
  keyboard: [
    [["Tab"], "Moves to the row, and in the field to Add once there are words."],
    [["Enter"], "On the row, opens the field. In the field, adds the name and keeps the field open. A name still being composed is left alone."],
    [["Space"], "On the row, opens the field."],
    [["Escape"], "Closes the field, drops what was typed and puts focus back on the row. In a dialog or popover, the next Escape closes that."],
  ],
  a11y: [
    "The row is a button, and then a field named by the same words. Focus moves into the field when it opens and back to the row on Escape.",
    "Each new name is announced once, politely.",
    "A name that is refused stays in the field, which is marked invalid. The reason is written under it, tied to it and announced.",
    "Leaving an empty field closes it. Leaving one with words keeps them. The Add button shows once there are words, so touch has a way in without a key.",
    "The row is an <li>, so it is counted with the list it closes. It is 56px tall and the field's text is 16px, so a phone does not zoom in.",
    "It draws no form of its own, so it can sit inside yours: Enter and Add never submit it.",
    "Nothing moves, so there is nothing to reduce under reduced motion.",
  ],
};

/* A list adds its own rows here; a real app saves them. */
function useNames(initial: string[], noun: string) {
  const [names, setNames] = useState(initial);
  const add = (name: string) => {
    if (names.some((n) => n.toLowerCase() === name.toLowerCase())) return `There is already a ${noun} called ${name}.`;
    setNames([...names, name]);
  };
  return [names, add] as const;
}

function FirstRowDemo() {
  const [names, add] = useNames([], "collection");
  const [opened, setOpened] = useState("");
  return (
    <div className="grid w-full max-w-md">
      <List label="Collections" items={names.map((n) => ({ id: n, title: n, value: "Nothing in it yet" }))} onOpen={(item) => setOpened(`Opened ${item.title}`)}>
        <AddRow label="New collection" first="Make your first collection" empty={names.length === 0} hint="A collection keeps projects together." onAdd={add} />
      </List>
      <p role="status" className="px-4 text-small text-fg-muted not-empty:pt-2">{opened}</p>
    </div>
  );
}

function FilledDemo() {
  const [names, add] = useNames(["Receipts", "Brand", "Travel"], "folder");
  const [opened, setOpened] = useState("");
  return (
    <div className="grid w-full max-w-md">
      <List label="Folders" items={names.map((n) => ({ id: n, title: n }))} onOpen={(item) => setOpened(`Opened ${item.title}`)}>
        <AddRow label="New folder" first="Make your first folder" empty={names.length === 0} onAdd={add} />
      </List>
      <p role="status" className="px-4 text-small text-fg-muted not-empty:pt-2">{opened}</p>
    </div>
  );
}

export default function AddRowPage() {
  const [firstKey, resetFirst] = useReplay();
  const [filledKey, resetFilled] = useReplay();
  return (
    <Page meta={meta} docs={docs} tile={<div className="grid w-full max-w-xs"><FilledDemo /></div>}>
      <Stage
        title="An empty list"
        tier="instant"
        align="start"
        code="FirstRowDemo"
        onReplay={resetFirst}
        replayLabel="Reset"
        caption="The list is its own first row. Press it, type a name and press Enter, then type the next one. Escape closes the field. Where a name is not enough, such as inviting someone or importing a file, use Empty."
      >
        <FirstRowDemo key={firstKey} />
      </Stage>
      <Stage
        title="At the foot of a list"
        tier="instant"
        align="start"
        code="FilledDemo"
        onReplay={resetFilled}
        replayLabel="Reset"
        caption="The same row stays at the foot once there are things in it. Type a name the list already has and it says why, with your words still in the field."
      >
        <FilledDemo key={filledKey} />
      </Stage>
    </Page>
  );
}
