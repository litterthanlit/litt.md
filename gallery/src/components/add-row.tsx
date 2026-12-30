/**
 * AddRow: the last row of a list, and the only row when the list is empty, for things a name is enough to make:
 * collections, tags, folders, projects (skills/matter-ui/taste/anatomies.md, Add row). When making the thing takes more
 * than a name (inviting, connecting, importing) or a search found nothing, use Empty (states.tsx).
 *
 * - At rest it is a button that looks like a row, with a plus. Pressed, it is a field in the same place at the same
 *   height, so nothing opens over the page and nothing under it moves. The button and the field share one cell, and the
 *   one that is off keeps its room unseen, so the row is as tall as the taller of the two at any text size. The quiet
 *   line under the row keeps the room of its longest sentence for the same reason.
 * - Enter adds and leaves the field open for the next name. Escape closes and hands focus back to the row. Leaving an
 *   empty field closes it; leaving one with words keeps them, so nothing typed is lost to a stray press.
 * - One contract for every world: the corners, the hairline, the press and the focus colour are the world's tokens.
 *   The field's focus is a line along its foot, not a ring, so no world boxes it.
 * - Device: the plus is a small key. Pressed, the field opens and the key stays down with its light until it closes.
 * - No <form> of its own: a list often sits inside one, and forms do not nest. Enter and Add are handled here.
 * - It is an <li>: put it in a <ul>, or in List as its child.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type LiHTMLAttributes } from "react";
import { Button } from "@/components/button";
import { PlusIcon } from "@/components/icons";
import { useMaterial } from "@/motion";

export type AddRowProps = Omit<LiHTMLAttributes<HTMLLIElement>, "children"> & {
  /** What the row makes, such as "New collection". It is the row's words and the field's name. */
  label: string;
  /** The row's words while the list is empty, such as "Make your first collection". */
  first: string;
  /** Whether the list has nothing in it. Then the row says `first`, shows `hint` and draws no hairline above itself. */
  empty?: boolean;
  /** One quiet sentence under the row, shown only while the list is empty. */
  hint?: string;
  /** Called with the trimmed name. Return a sentence that says why the name can't be used, and the field keeps it. */
  onAdd: (name: string) => string | void;
};

const KEYS = "Enter adds it. Escape closes.";

/* Device: the plus stands on a small key. It sinks with the row's press, and while the field is open it stays down with
   its light. In every other world the span draws nothing of its own. */
const PLUS_KEY =
  "contents in-[[data-material=device]]:relative in-[[data-material=device]]:grid in-[[data-material=device]]:size-8 in-[[data-material=device]]:shrink-0 in-[[data-material=device]]:place-items-center " +
  "in-[[data-material=device]]:rounded-[calc(var(--radius-control)-2px)] in-[[data-material=device]]:bg-block in-[[data-material=device]]:forced-colors:border " +
  "in-[[data-material=device]]:transition-[translate] in-[[data-material=device]]:duration-(--dur-instant) in-[[data-material=device]]:ease-matter";
const PLUS_DOWN = " in-[[data-material=device]]:translate-y-(--press-depth) in-[[data-material=device]]:shadow-(--block-press)";
const PLUS_UP = " in-[[data-material=device]]:shadow-(--key-lift) in-[[data-material=device]]:group-active:translate-y-(--press-sink) in-[[data-material=device]]:group-active:shadow-(--block-press)";

/** The last row of a list: press it, type a name and press Enter. */
export function AddRow({ label, first, empty = false, hint, onAdd, className = "", ...rest }: AddRowProps) {
  const material = useMaterial();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [why, setWhy] = useState("");
  // The count keys the announcement, so the same sentence twice in a row is said twice.
  const [said, setSaid] = useState({ n: 0, text: "" });
  const row = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const editor = useRef<HTMLDivElement>(null);
  const toRow = useRef(false);
  const noteId = useId();
  const keysId = useId();

  // A layout effect runs inside the press that opened the row, which is what lets a phone raise its keyboard.
  useLayoutEffect(() => {
    if (open) field.current?.focus();
    else if (toRow.current) row.current?.focus();
    toRow.current = false;
  }, [open]);

  const close = useCallback((back: boolean) => {
    toRow.current = back;
    setOpen(false);
    setName("");
    setWhy("");
  }, []);
  const say = (text: string) => setSaid((s) => ({ n: s.n + 1, text }));

  // A dialog or popover around the list hears Escape on the document before React does, and would close with the field.
  // The window hears it first: an Escape from the open row is the row's alone, and the next one is the overlay's.
  useEffect(() => {
    if (!open) return;
    const onEscape = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || !editor.current?.contains(e.target as Node)) return;
      e.stopPropagation();
      // While a word is composed, Escape belongs to the input method.
      if (e.isComposing || e.keyCode === 229) return;
      e.preventDefault();
      close(true);
    };
    window.addEventListener("keydown", onEscape, true);
    return () => window.removeEventListener("keydown", onEscape, true);
  }, [open, close]);

  const add = () => {
    const next = name.trim();
    if (!next) return;
    field.current?.focus();
    const refused = onAdd(next) || "";
    setWhy(refused);
    say(refused || `${next} added.`);
    if (!refused) setName("");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" && e.keyCode !== 229) return;
    // Never the form's around the list: not while adding, and not while composing (Safari says so only with keyCode 229).
    if (e.key === "Enter") e.preventDefault();
    if (!e.nativeEvent.isComposing && e.keyCode !== 229) add();
  };

  // Every sentence the line can hold sits in one cell, so it is as tall as the longest before and after the row opens.
  const cell = "m-0 text-pretty [grid-area:1/1] ";
  return (
    <li {...rest} data-body={material} data-add-row="" className={"grid min-w-0 list-none " + (empty ? "" : "border-t border-line in-[[data-material=matte]]:border-t-0 ") + className}>
      {/* Both are always here, in one cell: the one that is off is unseen, out of reach and out of the accessibility tree,
          and still holds its room. */}
      <button
        ref={row}
        type="button"
        onClick={() => setOpen(true)}
        className={
          "group matter-target matter-press matter-press-wide relative flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-control px-4 in-[[data-material=plain]]:px-0 py-2 text-left text-body font-title text-fg [grid-area:1/1] " +
          /* The list's own rows: the same tint under a pointer and a held finger. */
          "hover:bg-[color-mix(in_oklab,var(--fg)_4%,transparent)] in-[[data-material=flat],[data-material=matte]]:hover:bg-surface-3 " +
          /* Plain has no fills: the words take a line, as its links do. */
          "in-[[data-material=plain]]:hover:bg-transparent in-[[data-material=plain]]:pointer-coarse:active:bg-transparent in-[[data-material=plain]]:hover:[&>span]:underline in-[[data-material=plain]]:decoration-[color-mix(in_oklab,var(--fg)_30%,var(--canvas))] in-[[data-material=plain]]:decoration-1 in-[[data-material=plain]]:underline-offset-[0.3em] " +
          "pointer-coarse:active:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] [-webkit-tap-highlight-color:transparent] " +
          "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus " +
          (open ? "invisible" : "")
        }
      >
        <span aria-hidden="true" className={PLUS_KEY + PLUS_UP}>
          <PlusIcon className="shrink-0" />
        </span>
        <span className="min-w-0 wrap-anywhere">{empty ? first : label}</span>
      </button>
      <div
        ref={editor}
        // A press on the plus or an edge would take focus from the field, and an empty one would close under the finger.
        onMouseDown={(e) => {
          if (e.target === field.current) return;
          e.preventDefault();
          field.current?.focus();
        }}
        onBlur={(e) => {
          // Focus moving inside the row is not leaving it, and neither is the window losing focus.
          if (e.currentTarget.contains(e.relatedTarget) || document.activeElement === e.target) return;
          if (!name.trim()) close(false);
        }}
        className={
          "matter-rule flex min-h-14 flex-wrap content-center items-center gap-x-3 gap-y-1 px-4 in-[[data-material=plain]]:px-0 py-1 text-fg [grid-area:1/1] " +
          "bg-[linear-gradient(var(--rule),var(--rule))] bg-[length:100%_var(--rule-w)] bg-bottom bg-no-repeat [--rule:var(--focus)] [--rule-w:0px] " +
          "has-[input:focus-visible]:[--rule-w:var(--focus-width)] has-[input[aria-invalid=true]]:[--rule:var(--danger)] has-[input[aria-invalid=true]]:[--rule-w:var(--focus-width)] " +
          /* Forced colors drops the gradient, so the line becomes a real outline round the row. */
          "forced-colors:has-[input:focus-visible]:outline-(length:--focus-width) forced-colors:has-[input:focus-visible]:outline-solid forced-colors:has-[input:focus-visible]:-outline-offset-(--focus-width) " +
          (open ? "" : "invisible")
        }
      >
        {/* The plus and the field wrap as one, and Add goes under them before the field gets too narrow to read. */}
        <span className="flex min-w-[min(9rem,100%)] flex-1 items-center gap-3">
          <span aria-hidden="true" className={PLUS_KEY + PLUS_DOWN}>
            <PlusIcon className="shrink-0" />
            {material === "device" && <span data-part="light" className="absolute bottom-1 left-1/2 h-0.75 w-3.5 -translate-x-1/2 rounded-pill bg-accent shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent),black_40%),0_0_0.45em_var(--accent)] forced-colors:bg-[Highlight]" />}
          </span>
          <input
            ref={field}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setWhy("");
            }}
            onKeyDown={onKeyDown}
            aria-label={label}
            aria-describedby={why ? noteId : keysId}
            aria-invalid={why ? true : undefined}
            placeholder="Name it"
            autoComplete="off"
            enterKeyHint="done"
            size={1}
            // 16px, so a phone does not zoom in on it.
            className="h-11 w-full min-w-0 flex-1 border-0 bg-transparent p-0 text-(length:--control-text-lg) text-fg outline-none placeholder:text-fg-muted"
          />
        </span>
        {/* Add keeps its room while unseen, so the first letter typed moves nothing. */}
        <Button type="button" size="sm" onClick={add} className={"ml-auto " + (name.trim() ? "" : "invisible")}>
          Add
        </Button>
      </div>
      <div className="grid px-4 in-[[data-material=plain]]:px-0 pt-2 pb-1 text-small text-fg-muted">
        {hint && empty && <p className={cell + (open ? "invisible" : "")}>{hint}</p>}
        <p id={keysId} className={cell + (open && !why ? "" : "invisible")}>
          {KEYS}
        </p>
        {why && (
          <p id={noteId} className={cell + "text-danger wrap-anywhere"}>
            {why}
          </p>
        )}
      </div>
      <p role="status" className="sr-only">
        <span key={said.n}>{said.text}</span>
      </p>
    </li>
  );
}
