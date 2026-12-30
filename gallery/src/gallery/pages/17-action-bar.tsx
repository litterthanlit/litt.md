import { useRef, useState } from "react";
import { ActionBar } from "@/components/action-bar";
import { Button } from "@/components/button";
import { CheckIcon } from "@/components/icons";
import { toast, Toaster } from "@/components/toast";
import { SERIES } from "@/gallery/plates";
import { Page, Stage, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "action-bar",
  title: "Action bar",
  lede: "What to do with what you selected.",
  order: 6.06,
  group: "Navigation",
  verbs: ["select", "press"],
  summary:
    "A bar at the foot of a list while something in it is selected. It says how many in words, offers a few quiet actions and a way to clear, and goes when nothing is selected. It takes no focus when it appears, and says that it has.",
  tiers: ["responsive"],
};

export const docs: PageDocs = {
  components: ["action-bar"],
  exports: ["ActionBar"],
  usage: `import { useState } from "react";
import { ActionBar } from "@/components/action-bar";
import { Button } from "@/components/button";

const [selected, setSelected] = useState(["open-water", "dusk-tide"]);

// Your list adds ids to \`selected\`. Render the bar always: it shows while something is selected.
<Button onClick={() => setSelected(["open-water", "dusk-tide"])}>Select two pictures</Button>
<ActionBar count={selected.length} noun="pictures" onClear={() => setSelected([])}>
  <Button variant="ghost" onClick={() => console.log("share", selected)}>Share</Button>
  <Button variant="danger" onClick={() => setSelected([])}>Delete</Button>
</ActionBar>`,
  use: [
    "Pictures, rows or cards people select to act on together: share pictures, export invoices, move files.",
    "Actions that only make sense with a selection, so they need not take room the rest of the time.",
  ],
  skip: [
    "Actions on one item. Put them on the item, in a Menu on its row.",
    "A page's own actions, such as New project. Those sit in the page's header.",
    "A message after the action. That is a Toast, with Undo.",
    "More than three actions. Keep the usual ones and put the rest in a Menu.",
  ],
  keyboard: [
    [["Tab"], "Enters the bar once, on the action used last, and leaves it."],
    [["ArrowLeft", "ArrowRight"], "Move between the bar's buttons, wrapping at the ends."],
    [["Home", "End"], "The first or the last button."],
    [["Escape"], "Clears the selection, from the bar or from the list beside it."],
  ],
  a11y: [
    "Appearing moves no focus. A polite status says \"Three pictures selected. Actions below.\", then each new count, then \"Selection cleared.\".",
    "role=\"toolbar\", named for what it acts on (\"Actions for the selected pictures\"), with one Tab stop and the arrow keys inside.",
    "Clear is a ghost icon button named \"Clear selection\". Every target is at least 44px on a touch screen.",
    "After Clear or Escape with focus in the bar, focus goes back to where it came from.",
    "Opened or closed by a key, or under reduced motion, it appears and goes without moving.",
  ],
};

function PicturesDemo() {
  const [pictures, setPictures] = useState(SERIES);
  const [selected, setSelected] = useState<string[]>(["dusk-tide", "red-sun", "stem"]);
  const grid = useRef<HTMLDivElement>(null);
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const remove = () => {
    const gone = pictures.filter((p) => selected.includes(p.id));
    setPictures((all) => all.filter((p) => !gone.includes(p)));
    setSelected([]);
    toast({
      mark: "done",
      message: gone.length === 1 ? "1 picture deleted" : `${gone.length} pictures deleted`,
      action: {
        label: "Undo",
        keys: "⌘Z",
        onClick: () => {
          /* Read from the whole series, so each one returns to its own place. */
          setPictures((all) => SERIES.filter((p) => all.includes(p) || gone.includes(p)));
          setSelected(gone.map((p) => p.id));
        },
      },
    });
    /* The picture the bar was reached from may be gone, so focus moves to one that is left. */
    requestAnimationFrame(() => grid.current?.querySelector("button")?.focus({ preventScroll: true }));
  };
  return (
    <div className="grid w-full max-w-100 gap-4">
      <div ref={grid} role="group" aria-label="Pictures" className="grid grid-cols-3 gap-2">
        {pictures.map((p) => {
          const on = selected.includes(p.id);
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              aria-label={p.name}
              onClick={() => toggle(p.id)}
              className={
                "group/media relative aspect-square cursor-pointer overflow-hidden rounded-well [-webkit-tap-highlight-color:transparent] " +
                "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus"
              }
            >
              <img src={p.src} srcSet={p.srcSet} sizes="132px" alt="" width={p.width} height={p.height} className="size-full object-cover" />
              {on && (
                <>
                  <span aria-hidden="true" className="absolute inset-0 rounded-well border-3 border-fg in-[[data-material=matte]]:border-[var(--cap)]" />
                  <span aria-hidden="true" className="absolute top-2 right-2 grid size-5 place-items-center rounded-pill in-[[data-material=heat]]:rounded-none bg-fg text-canvas in-[[data-material=matte]]:bg-[var(--cap)] [&>svg]:size-3">
                    <CheckIcon />
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
      <ActionBar count={selected.length} noun="pictures" onClear={() => setSelected([])}>
        <Button variant="ghost" onClick={() => toast({ mark: "done", message: selected.length === 1 ? "1 picture shared" : `${selected.length} pictures shared` })}>
          Share
        </Button>
        <Button variant="danger" onClick={remove}>
          Delete
        </Button>
      </ActionBar>
      {pictures.length < SERIES.length && (
        <Button variant="ghost" className="justify-self-center" onClick={() => setPictures(SERIES)}>
          Bring them back
        </Button>
      )}
    </div>
  );
}

export default function ActionBarPage() {
  return (
    <Page meta={meta} docs={docs}>
      <Toaster>
        <Stage
          title="A selection of pictures"
          tier="responsive"
          size="lg"
          code="PicturesDemo"
          caption="Press a picture to select it or let it go. The bar says how many in words and stays at the foot while the list scrolls; under the last row it rests, so it covers nothing. Share and Delete act on all of them; Delete happens at once, and a toast offers Undo. The × or Escape clears."
        >
          <PicturesDemo />
        </Stage>
      </Toaster>
    </Page>
  );
}
