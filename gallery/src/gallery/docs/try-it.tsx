/**
 * Try it: a part on its page's first stage with the knobs for its props beside it (under it on a phone), Preview and
 * Code under the stage, and the JSX for what you set in Code.
 *
 * - The controls are not written by hand. Each prop's type comes from src/generated/docs.json (gen-docs.mjs reads it
 *   from the component's own source), so a new variant shows up here the day it ships:
 *   - a boolean is a Switch;
 *   - a union of string literals is a Segmented control when its labels fit the panel, else a Select. An optional prop
 *     with no default gets a "None" choice first, because leaving it out is a real choice;
 *   - a string, or a ReactNode the page starts with text, is an Input;
 *   - a number is an Input of type number, kept to min and max when the page gives them.
 *   Functions, objects and ReactNodes with no text are left out: they are wired by the page in `props`. So is a text or
 *   a number the page starts with nothing in, which would stand there as an empty box.
 * - A knob is named in plain words ("majorEvery" reads Major every). Code has the prop's own name.
 * - The page names the export (`of`), passes the component itself (`component`), the props it always needs (`props`,
 *   such as the children or a label) and, optionally, which props to offer and in what order (`controls`). A DOM
 *   attribute that docs.json does not list, such as a Button's disabled, is offered with its own type.
 * - Code is what you would write: the props that differ from their defaults, then the children. It copies with the
 *   CodeBlock's button.
 * - Behind Feel, how a press feels (knobs.tsx): Give and Return.
 * - Reset is there once something has changed. It puts every control back to where the page started it, and the press
 *   back to the world's.
 * - The component moves as it would anywhere else; letting go of a knob presses it once.
 */
import { useContext, useId, useMemo, useRef, useState, type ComponentType } from "react";
import { Button } from "@/components/button";
import { ChevronDownIcon } from "@/components/icons";
import { Input } from "@/components/input";
import { Segmented } from "@/components/segmented";
import { Select } from "@/components/select";
import { Switch } from "@/components/switch";
import { allExports, type PropDoc } from "../docs-data";
import { stageGround, WorldContext } from "../kit";
import { CodeBlock } from "./code-block";
import { PressKnobs, useKnobs, type Knobs } from "./knobs";
import { DocsBoundary } from "./page-docs";

/** A control the page asks for by hand: a DOM attribute docs.json does not list, or a number's range. */
export type ControlSpec =
  | string
  | { name: string; type: "boolean" | "text" | "number"; min?: number; max?: number; step?: number }
  | { name: string; options: string[]; optional?: boolean };

export type TryItProps = {
  /** The export to show, as docs.json names it: "Button". */
  of: string;
  /** The component itself. */
  component: ComponentType<any>;
  /** Props it always gets, such as children or a label. A string here makes a ReactNode prop editable as text. */
  props?: Record<string, unknown>;
  /** Props worked out from the others, such as a Gauge's valueText from its value, so the words never drift from the picture. */
  derive?: (values: Record<string, unknown>) => Record<string, unknown>;
  /** Which props to offer, in order. Default: every boolean and string-literal prop, and every prop in `props` with a text or number value. */
  controls?: ControlSpec[];
  /** "button": the page's own first stage leads and Try it, under it, opens the knobs, for a part best seen in several looks at once. false: the first stage leads and the knobs are left to the viewer. For a part whose knobs only change its words, or one that is poorer or squeezed beside them. */
  lead?: boolean | "button";
  /** The part takes a set width on the stage, for one that sizes itself by the room it is given. */
  fill?: boolean;
};

type Control =
  | { kind: "boolean"; name: string }
  | { kind: "choice"; name: string; options: string[]; optional: boolean }
  | { kind: "text"; name: string }
  | { kind: "number"; name: string; min?: number; max?: number; step?: number };

/** Props a reader never sets by trying them out. */
const SKIP = new Set(["className", "id", "name", "ref", "style", "value", "defaultValue", "checked", "defaultChecked"]);
const NONE = "__none__";
const EMPTY: Record<string, unknown> = {};

const bare = (type: string) =>
  type
    .split("|")
    .map((t) => t.trim())
    .filter((t) => t && t !== "undefined" && t !== "null");

const literals = (parts: string[]) => (parts.length > 1 && parts.every((t) => /^"[^"]*"$/.test(t)) ? parts.map((t) => t.slice(1, -1)) : null);

/** The control a prop's printed type allows, or null when it takes something a control cannot make. */
function inferControl(p: PropDoc, start: unknown): Control | null {
  const parts = bare(p.type);
  if (parts.length === 1 && parts[0] === "boolean") return { kind: "boolean", name: p.name };
  const options = literals(parts);
  if (options) return { kind: "choice", name: p.name, options, optional: !p.required && p.default === undefined };
  if (parts.length === 1 && parts[0] === "number") return { kind: "number", name: p.name };
  if (parts.length === 1 && parts[0] === "string") return { kind: "text", name: p.name };
  if (parts.length === 1 && parts[0] === "ReactNode" && typeof start === "string") return { kind: "text", name: p.name };
  return null;
}

/** A default as gen-docs printed it (`"secondary"`, `false`, `16`), as a value. */
function parseDefault(text: string | undefined): unknown {
  if (text === undefined) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function buildControls(props: PropDoc[], start: Record<string, unknown>, asked?: ControlSpec[]): Control[] {
  const byName = new Map(props.map((p) => [p.name, p]));
  if (asked) {
    return asked.flatMap((spec): Control[] => {
      if (typeof spec !== "string") {
        if ("options" in spec) return [{ kind: "choice", name: spec.name, options: spec.options, optional: spec.optional ?? false }];
        if (spec.type === "number") return [{ kind: "number", name: spec.name, min: spec.min, max: spec.max, step: spec.step }];
        return [{ kind: spec.type, name: spec.name }];
      }
      const p = byName.get(spec);
      const c = p && inferControl(p, start[spec]);
      if (!c) throw new Error(`TryIt: "${spec}" has no control. Give it a type: { name: "${spec}", type: "boolean" }.`);
      return [c];
    });
  }
  return props.flatMap((p) => {
    if (SKIP.has(p.name) || p.name.startsWith("on") || p.name.startsWith("aria-")) return [];
    const c = inferControl(p, start[p.name]);
    if (!c) return [];
    /* Free text and numbers only when the page starts them, so a stray string prop does not crowd the panel. */
    if ((c.kind === "text" || c.kind === "number") && !(p.name in start)) return [];
    return [c];
  });
}

const SIZES: Record<string, string> = { sm: "Small", md: "Medium", lg: "Large" };
/** A prop or one of its values as a person says it: "majorEvery" is Major every, "sm" is Small. */
function inPlain(code: string) {
  if (code === "children") return "Text";
  if (SIZES[code]) return SIZES[code];
  const words = code.replace(/^default(?=[A-Z])/, "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/-/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/* ----------------------------------------------------------------- the code */

const attr = (name: string, v: unknown) => {
  if (v === true) return name;
  if (typeof v === "string") return `${name}=${JSON.stringify(v)}`;
  return `${name}={${JSON.stringify(v)}}`;
};

export function toJsx(of: string, values: Record<string, unknown>, defaults: Record<string, unknown>) {
  const { children, ...rest } = values;
  const attrs = Object.entries(rest)
    .filter(([k, v]) => v !== undefined && v !== "" && v !== defaults[k] && !(v === false && defaults[k] === undefined) && typeof v !== "function")
    .map(([k, v]) => attr(k, v));
  const open = attrs.length && `<${of} ${attrs.join(" ")}`.length > 72 ? `<${of}\n  ${attrs.join("\n  ")}\n` : `<${of}${attrs.length ? " " + attrs.join(" ") : ""}`;
  if (typeof children === "string" && children) return `${open}>${children}</${of}>`;
  return `${open}${open.endsWith("\n") ? "" : " "}/>`;
}

/* ----------------------------------------------------------------- one row */

const rowLabel = "text-small text-fg-muted";

export function ControlRow({ control, value, onChange, labels }: { control: Control; value: unknown; onChange: (v: unknown) => void; /** What each option reads as, in the options' order, where the value alone says little. */ labels?: string[] }) {
  const name = inPlain(control.name);
  switch (control.kind) {
    case "boolean":
      return (
        <Switch
          className="w-full"
          label={<span className={rowLabel + " font-normal"}>{name}</span>}
          checked={value === true}
          onCheckedChange={onChange}
        />
      );
    case "choice": {
      const options = [...(control.optional ? [NONE] : []), ...control.options];
      const current = value === undefined ? NONE : String(value);
      const set = (v: string) => onChange(v === NONE ? undefined : v);
      const label = (v: string) => (v === NONE ? "None" : (labels?.[control.options.indexOf(v)] ?? inPlain(v)));
      return (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
          <span aria-hidden="true" className={rowLabel}>
            {name}
          </span>
          {/* A segmented track fits the panel in every world while its labels, four characters of room each, come to 26 or
              less. Past that Depth's wraps, and a Select reads better. */}
          {options.reduce((n, v) => n + label(v).length + 4, 0) <= 26 ? (
            <Segmented className="w-full" label={name} value={current} onValueChange={set} options={options.map((v) => ({ value: v, label: label(v) }))} />
          ) : (
            <Select aria-label={name} value={current} onValueChange={set} options={options.map((v) => ({ value: v, label: label(v) }))} />
          )}
        </div>
      );
    }
    case "text":
      return (
        <label className="grid grid-cols-[minmax(0,1fr)] gap-2">
          <span className={rowLabel}>{name}</span>
          <Input value={typeof value === "string" ? value : ""} onValueChange={onChange} />
        </label>
      );
    case "number":
      return (
        <label className="grid grid-cols-[minmax(0,1fr)] gap-2">
          <span className={rowLabel}>{name}</span>
          <Input
            type="number"
            className="tabular-nums"
            min={control.min}
            max={control.max}
            step={control.step}
            value={typeof value === "number" ? value : ""}
            onChange={(e) => {
              const n = e.target.valueAsNumber;
              if (Number.isNaN(n)) return onChange(undefined);
              onChange(Math.min(control.max ?? Infinity, Math.max(control.min ?? -Infinity, n)));
            }}
          />
        </label>
      );
  }
}

/* ----------------------------------------------------------------- TryIt */

/**
 * What a Try it panel works out from its props and what has been edited: the controls the page asks for, the values
 * (the page's start with the edits on top), the props to draw with, the JSX for them, and whether anything differs
 * from the start. The viewer (viewer.tsx) keeps the edits itself and reads the rest from here, so a page
 * declares its controls once, in its own <TryIt>, and the page and the viewer both use them.
 */
export function useTryItModel({ of, props: start = EMPTY, controls: asked, derive }: TryItProps, edits: Record<string, unknown>) {
  const doc = useMemo(() => {
    const found = allExports().find((e) => e.name === of);
    if (!found) throw new Error(`TryIt: no export named "${of}" in src/generated/docs.json.`);
    return found;
  }, [of]);
  const defaults = useMemo(() => Object.fromEntries(doc.props.map((p) => [p.name, parseDefault(p.default)])), [doc]);
  const controls = useMemo(
    () => buildControls(doc.props, start, asked).filter((c) => (c.kind !== "text" && c.kind !== "number") || (start[c.name] ?? defaults[c.name] ?? "") !== ""),
    [doc, start, asked, defaults],
  );

  /* Every control starts at the page's value, else the prop's default. */
  const initial = useMemo(() => {
    const v: Record<string, unknown> = { ...start };
    for (const c of controls) if (!(c.name in v)) v[c.name] = defaults[c.name];
    return v;
  }, [controls, defaults, start]);
  const values = useMemo(() => ({ ...initial, ...edits }), [initial, edits]);
  const changed = controls.some((c) => values[c.name] !== initial[c.name]);
  const shown = derive ? { ...values, ...derive(values) } : values;
  const code = toJsx(of, shown, defaults);
  return { controls, values, shown, code, changed };
}

/** At most this many knobs stand beside the part, in the page's order. */
const BESIDE = 5;

function Panel(props: TryItProps) {
  const { of, component: Component } = props;
  const [edits, setEdits] = useState<Record<string, unknown>>(EMPTY);
  const { controls, values, shown, code, changed } = useTryItModel(props, edits);
  const [knobs, setKnobs] = useState<Knobs>({});
  const [view, setView] = useState<"preview" | "code">("preview");
  const [feel, setFeel] = useState(false);
  const feelId = useId();
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const world = useContext(WorldContext);
  const press = useKnobs(world ?? "press", of, host, knobs);
  /* Button's sizes are the control heights, so they read in pixels. An Avatar's sm, md and lg are not those heights. */
  const sized = of === "Button" ? controls.find((c) => c.name === "size") : undefined;
  const set = (name: string, v: unknown) => setEdits((old) => ({ ...old, [name]: v }));

  return (
    <>
      <div className="order-3 ms-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-2">
        {/* It stands before the switch, so nothing moves as it comes. It leaves when pressed, so focus goes to the knobs. */}
        {(changed || press.changed) && (
          <Button size="sm" variant="ghost" onClick={() => { setEdits(EMPTY); setKnobs({}); panel.current?.focus({ preventScroll: true }); }}>
            Reset
          </Button>
        )}
        <div data-stage-switch="">
          <Segmented label={`${of} view`} value={view} onValueChange={setView} options={[{ value: "preview", label: "Preview" }, { value: "code", label: "Code" }]} />
        </div>
      </div>
      <div id="try-it" data-demo-box="" data-part={world === "device" ? "plate" : undefined} className={stageGround(world) + " @container relative order-1 grid w-full min-w-0 text-fg"}>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] @[34rem]:grid-cols-[minmax(0,1fr)_17.5rem]">
          <div ref={host} className="grid min-h-64 min-w-0">
            {view === "preview" ? (
              <div ref={stage} role="group" aria-label={`${of}, preview`} data-knob-line={press.line || undefined} style={press.style} className="grid min-w-0 grid-cols-[minmax(0,1fr)] place-items-center p-4 min-[24rem]:p-8 sm:p-12">
                {props.fill ? <div className="w-full max-w-xs"><Component {...shown} /></div> : <Component {...shown} />}
              </div>
            ) : (
              <div role="group" aria-label={`${of}, code`} className="grid min-w-0 content-center gap-4 p-4">
                <CodeBlock code={code} label={`${of} code`} />
                {press.css && <CodeBlock code={press.css} lang="shell" label="Press CSS" />}
              </div>
            )}
          </div>
          {/* Under the part it sits 8px inside the stage, so its corners are the stage's less 8. Beside it, clear of the curve. */}
          <div ref={panel} tabIndex={-1} className="m-2 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 self-center bg-surface-1 p-4 shadow-[0_0_0_1px_color-mix(in_oklab,var(--fg)_8%,transparent)] outline-none @[34rem]:my-6 @[34rem]:ms-0 @[34rem]:me-4 rounded-well in-[[data-material=device]]:rounded-[calc(var(--radius-plate)-8px)]">
            <div className="grid grid-cols-[minmax(0,1fr)] gap-4" role="group" aria-label={`${of} props`}>
              {controls.slice(0, BESIDE).map((c) => (
                <ControlRow key={c.name} control={c} value={values[c.name]} onChange={(v) => set(c.name, v)} labels={c === sized ? press.heights : undefined} />
              ))}
            </div>
            {!press.none && (
              <Button size="sm" variant="ghost" className="justify-self-start" data-feel="" aria-expanded={feel} aria-controls={feelId} onClick={() => setFeel((f) => !f)}>
                Feel <ChevronDownIcon className={"transition-[rotate] duration-(--dur-responsive) ease-responsive " + (feel ? "rotate-180" : "")} />
              </Button>
            )}
            <div id={feelId} hidden={!feel}>
              {feel && <PressKnobs model={press} stage={stage} onChange={(next) => setKnobs((old) => ({ ...old, ...next }))} />}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/** The part and its knobs, or what went wrong with them, on the page: a wrong prop name should not blank the gallery. */
export function TryIt(props: TryItProps) {
  return (
    <DocsBoundary>
      <Panel {...props} />
    </DocsBoundary>
  );
}
