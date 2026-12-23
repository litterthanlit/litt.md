/**
 * Give, Return and Size: how a press feels, tried on the Try it stage alone (try-it.tsx). Give and Return set the
 * world's own press tokens around the stage, start from what the world says, and read in its own units. A world with
 * no way back says so. Reduced motion has no press to tune, so there is nothing to show but Size and Plain's line.
 */
import { useEffect, useLayoutEffect, useState, useSyncExternalStore, type CSSProperties, type RefObject } from "react";
import { Segmented } from "@/components/segmented";
import { Slider } from "@/components/slider";
import { materialOf, type Material } from "../look";

type Give = "shrink" | "sink" | "line";
const WORLD: Record<Material, { give?: Give; back?: true; note?: string }> = {
  press: { give: "sink", back: true },
  flat: { give: "shrink", back: true },
  device: { give: "sink", back: true },
  plain: { give: "line", note: "Plain has no way back: the line ends when you let go." },
  rack: { note: "Rack has no way back and nothing gives: a key turns to ink while held." },
  heat: { back: true, note: "Nothing gives in Heat: an amber slab sweeps in, then out." },
  matte: { give: "shrink", back: true, note: "A raised key closes its shadow. Words and quiet keys shrink." },
};
/* A knob that would move nothing is not shown. Measured part by part, by holding each one while its tokens moved: the
   first list has no use for either, and the others name what one world's body leaves alone. */
const STILL_PARTS = "AgentMark Avatar Callout Chart CodeInput Distribution Fader FlingRuler Gauge Media Price Progress SevenSegment SourceList SpotlightCard Stat Steps Tag TextField TimeScrubber VuMeter";
const NO_GIVE: Partial<Record<Material, string>> = { flat: "Confirm Knob", matte: "Button Confirm", plain: "Confirm Slider" };
const NO_RETURN: Partial<Record<Material, string>> = { press: "Confirm RunList Slider", flat: "Confirm Slider", device: "Button Confirm CurveEditor Details Slider SpringEditor", heat: "Confirm RunList Slider Switch", matte: "Confirm Slider" };
const names = (list: string | undefined, part: string) => !!list?.split(" ").includes(part);
const GIVE = {
  shrink: { min: 0, max: 12, step: 1, say: (v: number) => `shrinks ${v}%` },
  sink: { min: 0, max: 6, step: 0.5, say: (v: number) => `sinks ${v}px` },
  line: { min: 1, max: 8, step: 1, say: (v: number) => `underline ${v}px` },
};
const SIZES = ["sm", "md", "lg"] as const;
/* The visitor's own setting, not the motion dial's: Plain reads as still there, and its line is still worth tuning. */
const STILL = "(prefers-reduced-motion: reduce)";
const useStill = () =>
  useSyncExternalStore(
    (l) => {
      const query = matchMedia(STILL);
      query.addEventListener("change", l);
      return () => query.removeEventListener("change", l);
    },
    () => matchMedia(STILL).matches,
  );

type Base = { scale: number; sink: number; depth: number; back: number; heights: string[] };
export type Knobs = { give?: number; back?: number };

/* The numbers someone changed, for Copy prompt (page-docs.tsx), which sits outside the panel. */
let tuned = "";
const listeners = new Set<() => void>();
const publish = (css: string) => {
  tuned = css;
  listeners.forEach((l) => l());
};
export const useTunedCss = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    () => tuned,
  );

/** The knobs for one stage: the world's values read off `host`, the style that tries the edits, and the CSS for them. */
export function useKnobs(material: Material, part: string, host: RefObject<HTMLElement | null>, knobs: Knobs) {
  const reduced = useStill();
  const world = WORLD[material];
  const [base, setBase] = useState<Base>();
  useLayoutEffect(() => {
    const css = getComputedStyle(host.current!);
    const read = (name: string) => parseFloat(css.getPropertyValue(name)) || 0;
    /* A build may write 380ms as .38s. */
    const time = css.getPropertyValue("--dur-back").trim();
    setBase({ scale: read("--press-scale"), sink: read("--press-sink"), depth: read("--press-depth"), back: read("--dur-back") * (/[\d.]s$/.test(time) ? 1000 : 1), heights: SIZES.map((s) => css.getPropertyValue(`--control-${s}`).trim()) });
  }, [host, material, reduced]);

  /* Reduced motion zeroes the tokens, and setting them again here would bring the movement back. */
  const still = names(STILL_PARTS, part);
  const gives = still || names(NO_GIVE[material], part) ? undefined : world.give;
  const returns = !still && !!world.back && !names(NO_RETURN[material], part);
  const give = gives && (!reduced || gives === "line") ? gives : undefined;
  const back = returns && !reduced;
  const start = base && { give: give === "shrink" ? Math.round((1 - base.scale) * 100) : give === "sink" ? base.sink : 3, back: base.back };
  const value = { give: knobs.give ?? start?.give ?? 0, back: knobs.back ?? start?.back ?? 0 };
  const tokens = (g: number | undefined, b: number | undefined): Record<string, string> => ({
    ...(give === "shrink" && g !== undefined ? { "--press-scale": String((100 - g) / 100) } : {}),
    /* What lies flat or stays down keeps its share of the travel. */
    ...(give === "sink" && g !== undefined ? { "--press-sink": `${g}px`, "--press-depth": `${+(g * (base?.sink ? base.depth / base.sink : 1)).toFixed(2)}px` } : {}),
    ...(back && b !== undefined ? { "--dur-back": `${b}ms` } : {}),
  });

  /* For an installed app: the tokens carry the install's prefix there, the selector weighs as much as the heaviest one
     that sets them (Matte doubles its attribute), and nothing moves for someone who asked for stillness. */
  const attribute = materialOf(material).attribute;
  const doubled = attribute ? `[data-material="${attribute}"][data-material="${attribute}"]` : "";
  const on = attribute ? `:root${doubled}, ${doubled}` : ":root";
  const lines = Object.entries(tokens(value.give, value.back)).map(([k, v]) => `    ${k.replace("--", "--matter-")}: ${v};`);
  const css = !base
    ? ""
    : give === "line"
      ? `@layer base {\n  [data-material="plain"] :is(.matter-press, .matter-target):active {\n    text-decoration-thickness: ${value.give}px !important;\n  }\n}`
      : lines.length
        ? `@media (prefers-reduced-motion: no-preference) {\n  ${on} {\n${lines.join("\n")}\n  }\n}`
        : "";
  const changed = knobs.give !== undefined || knobs.back !== undefined;
  useEffect(() => {
    publish(changed ? css : "");
    return () => publish("");
  }, [changed, css]);

  const style = { ...tokens(knobs.give, knobs.back), ...(give === "line" && knobs.give !== undefined ? { "--knob-line": `${knobs.give}px` } : {}) } as CSSProperties;
  /* Matte's slider shows no value of its own, so a knob says it beside its label. */
  return { give, back, value, style, css, changed, reduced, says: material === "matte", none: still || (!gives && !returns && !world.note), note: world.note, heights: base?.heights ?? [], line: give === "line" && knobs.give !== undefined };
}

/* A script cannot make an element :active, so each :active rule gets a twin that an attribute turns on. The twin sits
   right after its rule, in the same layer and at the same weight, so the part answers as it does to a finger. */
/* An :active the class name does not spell (\:active). */
const ACTIVE = /(?<!\\):active/g;
const twinned = new WeakSet<CSSStyleSheet>();
function twinActiveRules() {
  const walk = (owner: CSSStyleSheet | CSSGroupingRule) => {
    for (let i = owner.cssRules.length - 1; i >= 0; i--) {
      const rule = owner.cssRules[i] as CSSStyleRule;
      if (rule.selectorText?.search(ACTIVE) >= 0 && !rule.selectorText.includes(":not(:active")) {
        try {
          owner.insertRule(rule.cssText.replace(ACTIVE, "[data-knob-active]"), i + 1);
        } catch {
          /* One rule the browser will not take back must not cost the rest of the sheet. */
        }
      } else if (rule.cssRules?.length) walk(rule);
    }
  };
  /* Sheets arrive with their pages, so each is done once, whenever it turns up. */
  for (const sheet of document.styleSheets) {
    if (twinned.has(sheet)) continue;
    twinned.add(sheet);
    try {
      walk(sheet);
    } catch {
      /* A sheet from another origin keeps its rules to itself, and none of those are the parts'. */
    }
  }
}

/** Presses the first thing on the stage that takes a press, once, without clicking it. */
function pressOnce(stage: HTMLElement) {
  /* What can be pressed now, best first: a part's own press, then a button, then anything else under a finger. */
  const live = (selector: string) =>
    [...stage.querySelectorAll<HTMLElement>(`:is(${selector}):not(:disabled, [aria-disabled=true])`)].find((el) => el.checkVisibility({ visibilityProperty: true }));
  const target = live(".matter-press") ?? live("button") ?? live(".matter-target, input, [role=slider]");
  if (!target) return;
  twinActiveRules();
  /* A slider's cap is held by script, not by :active, so it gets the mouse's own pointer on the thumb, where it already
     stands. The hand takes focus, which goes back to the knob. A touch screen has no such pointer to lend. */
  if (target.role === "slider" && matchMedia("(pointer: fine)").matches) {
    const box = target.getBoundingClientRect();
    const at = { bubbles: true, pointerId: 1, pointerType: "mouse", button: 0, clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 };
    const knob = document.activeElement as HTMLElement | null;
    target.dispatchEvent(new PointerEvent("pointerdown", at));
    knob?.focus({ preventScroll: true });
    setTimeout(() => target.dispatchEvent(new PointerEvent("pointerup", at)), 160);
  }
  const chain: HTMLElement[] = [];
  for (let el: HTMLElement | null = target; el && el !== stage; el = el.parentElement) chain.push(el);
  chain.forEach((el) => el.setAttribute("data-knob-active", ""));
  setTimeout(() => chain.forEach((el) => el.removeAttribute("data-knob-active")), 160);
}

export function PressKnobs({
  model,
  onChange,
  size,
  onSize,
  stage,
}: {
  model: ReturnType<typeof useKnobs>;
  onChange: (next: Knobs) => void;
  /** The part's size prop as it stands, for a part that has one. */
  size?: string;
  onSize: (size: string) => void;
  stage: RefObject<HTMLElement | null>;
}) {
  const { give, back, value, note, reduced, heights, says, none } = model;
  const knob = (name: "give" | "back", label: string, range: { min: number; max: number; step: number }, format: (v: number) => string) => (
    <div className="relative">
      <Slider label={label} value={value[name]} onValueChange={(v) => onChange({ [name]: v })} range={range} format={format} />
      {says && <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 text-small tabular-nums text-fg">{format(value[name])}</span>}
    </div>
  );
  /* Letting go, of a finger or a key, is when the part answers. A frame later the new numbers are on the stage. */
  const letGo = () => {
    if (!reduced) requestAnimationFrame(() => requestAnimationFrame(() => stage.current && pressOnce(stage.current)));
  };
  if (none && size === undefined) return null;
  return (
    <div role="group" aria-label="The press" className="grid gap-4" onPointerUp={letGo} onKeyUp={(e) => /^(Arrow|Home|End|Page)/.test(e.key) && letGo()}>
      {give && knob("give", "Give", GIVE[give], GIVE[give].say)}
      {back && knob("back", "Return", { min: 0, max: 800, step: 20 }, (v) => `${v} milliseconds`)}
      {size !== undefined && (
        <div className="grid gap-2">
          <span aria-hidden="true" className="text-small text-fg-muted">Size</span>
          <Segmented className="w-full" label="Size" value={size} onValueChange={onSize} options={SIZES.map((s, i) => ({ value: s, label: heights[i] ?? s }))} />
        </div>
      )}
      {(note || reduced) && <p className="text-small text-fg-subtle">{reduced ? "Reduced motion is on, so a press does not move." : note}</p>}
    </div>
  );
}
