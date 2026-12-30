/**
 * DeviceRack, a Rack part (proposals/rack.md; taste/matter-principles.md, Rack): an Ableton Live audio effect rack with
 * color-coded stacks of tiles you pull up and down, a power key, and instant preset recall.
 *
 * - Each macro is a stack of ten tiles in its color on the plain black panel: a taller stack is a higher value, with the
 *   value and the name in words under it. Give each macro its own hue: one color means one thing (Rack), so five macros
 *   is the most a device colors without repeating one.
 * - Press or drag anywhere on a stack and its top follows the pointer, step with the arrow keys (`role="slider"`), or
 *   double-click to go back to its default. A preset cuts every stack to its stored value on the frame.
 * - Power is a yellow On / Off key that keeps a 44px target for a finger (`matter-target`). A switch that is on is a
 *   state, not an action, so its yellow does not count against the accent budget.
 * - Zero auto-animation on mount.
 */
import { useId, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { ON_SCREEN, Tile, toneAt, type TileHue } from "@/motion/tiles";

export type MacroHue = "amber" | "blue" | "teal" | "violet" | "rose";

export type DeviceMacro = {
  /** Unique macro id. */
  id: string;
  /** Short parameter name, e.g. "Cutoff" or "Feedback". */
  label: string;
  /** Macro color in Rack's five clip hues. */
  hue: MacroHue;
  /** Minimum value. */
  min: number;
  /** Maximum value. */
  max: number;
  /** Step increment for keyboard arrows. */
  step?: number;
  /** Initial/home value (double-click resets here). */
  defaultValue: number;
  /** Unit suffix or formatter, e.g. "%" or "Hz". */
  unit?: string;
};

export type DevicePreset = {
  name: string;
  values: Record<string, number>;
};

export type DeviceRackProps = {
  /** Device title in the rack header, e.g. "Dub echo rack". */
  title?: ReactNode;
  /** Macro dials to render in the device strip. */
  macros?: DeviceMacro[];
  /** Presets selectable from the header strip. */
  presets?: DevicePreset[];
  /** Extra classes on the outer module. */
  className?: string;
};

/* Each macro its own clip color (one color means one thing, Rack's line): five macros, Rack's five hues. */
export const DEFAULT_MACROS: DeviceMacro[] = [
  { id: "cutoff", label: "Cutoff", hue: "amber", min: 80, max: 12000, step: 120, defaultValue: 3400, unit: "Hz" },
  { id: "res", label: "Resonance", hue: "blue", min: 0, max: 100, step: 2, defaultValue: 38, unit: "%" },
  { id: "feedback", label: "Feedback", hue: "teal", min: 0, max: 100, step: 2, defaultValue: 54, unit: "%" },
  { id: "drive", label: "Drive", hue: "rose", min: 0, max: 24, step: 1, defaultValue: 6, unit: "dB" },
  { id: "drywet", label: "Dry/Wet", hue: "violet", min: 0, max: 100, step: 2, defaultValue: 42, unit: "%" },
];

export const DEFAULT_PRESETS: DevicePreset[] = [
  { name: "Dub tape", values: { cutoff: 3400, res: 38, feedback: 54, drive: 6, drywet: 42 } },
  { name: "Warm wash", values: { cutoff: 1800, res: 24, feedback: 76, drive: 4, drywet: 64 } },
  { name: "Acid ping", values: { cutoff: 6200, res: 74, feedback: 62, drive: 14, drywet: 50 } },
  { name: "Init", values: { cutoff: 12000, res: 0, feedback: 0, drive: 0, drywet: 0 } },
];

const MACRO_TILE = { amber: "orange", blue: "blue", teal: "mint", violet: "lilac", rose: "pink" } as const satisfies Record<MacroHue, TileHue>;
const PILE = 10; // the tiles in a full stack

function formatMacro(m: DeviceMacro, v: number): string {
  if (m.unit === "Hz" && v >= 1000) return `${(v / 1000).toFixed(1)} kHz`;
  if (m.unit === "dB") return `+${Math.round(v)} dB`;
  if (m.unit === "%") return `${Math.round(v)}%`;
  return m.unit ? `${Math.round(v)} ${m.unit}` : String(Math.round(v));
}

/** One setting as a stack of tiles you pull up and down. */
function MacroPile({
  macro,
  value,
  disabled,
  onChange,
}: {
  macro: DeviceMacro;
  value: number;
  disabled: boolean;
  onChange: (next: number) => void;
}) {
  const [held, setHeld] = useState(false);
  const ratio = Math.max(0, Math.min(1, (value - macro.min) / Math.max(1, macro.max - macro.min)));
  /* Any value above the least shows at least one tile. */
  const full = ratio > 0 ? Math.max(1, Math.round(ratio * PILE)) : 0;
  const step = macro.step ?? Math.max(1, Math.round((macro.max - macro.min) / 50));

  const clamp = (v: number) => {
    const snapped = Math.round((v - macro.min) / step) * step + macro.min;
    return Math.max(macro.min, Math.min(macro.max, snapped));
  };

  /* The stack follows the finger: its top is where the pointer is. */
  function pull(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    onChange(clamp(macro.min + ((box.bottom - e.clientY) / box.height) * (macro.max - macro.min)));
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (disabled || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus({ preventScroll: true });
    setHeld(true);
    pull(e);
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (held && !disabled) pull(e);
  }

  const letGo = () => setHeld(false);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return;
    if (e.key === "ArrowUp" || e.key === "ArrowRight") onChange(clamp(value + step));
    else if (e.key === "ArrowDown" || e.key === "ArrowLeft") onChange(clamp(value - step));
    else if (e.key === "PageUp") onChange(clamp(value + step * 5));
    else if (e.key === "PageDown") onChange(clamp(value - step * 5));
    else if (e.key === "Home") onChange(macro.min);
    else if (e.key === "End") onChange(macro.max);
    else return;
    e.preventDefault();
  }

  const shown = formatMacro(macro, value);

  return (
    <div className={"grid min-w-0 content-start gap-2 text-center " + (disabled ? "opacity-50" : "")}>
      <div
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={macro.label}
        aria-orientation="vertical"
        aria-disabled={disabled || undefined}
        aria-valuemin={macro.min}
        aria-valuemax={macro.max}
        aria-valuenow={value}
        aria-valuetext={shown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onLostPointerCapture={letGo}
        onDoubleClick={() => !disabled && onChange(macro.defaultValue)}
        onKeyDown={onKeyDown}
        className={
          "flex touch-none flex-col-reverse gap-0.5 select-none focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
          (disabled ? "cursor-not-allowed" : "cursor-ns-resize")
        }
      >
        {Array.from({ length: PILE }, (_, k) => (
          <span key={k} className={"block h-4 bg-[var(--tile-off)] forced-colors:border " + (held && k === full - 1 ? "relative z-1 scale-x-110 scale-y-150" : "")}>
            {k < full && <Tile hue={MACRO_TILE[macro.hue]} tone={toneAt(k * 3 + macro.label.length)} className="size-full forced-colors:bg-[Highlight]!" />}
          </span>
        ))}
      </div>
      <span className="min-w-0">
        <span className="block text-small font-title tabular-nums text-fg [overflow-wrap:anywhere]">{shown}</span>
        <span className="block truncate text-small text-fg-muted">{macro.label}</span>
      </span>
    </div>
  );
}

/** Rack's Ableton-style audio effect rack with rotary macro dials, bypass toggle, and instant preset recall. */
export function DeviceRack({
  title = "Dub echo rack",
  macros = DEFAULT_MACROS,
  presets = DEFAULT_PRESETS,
  className = "",
}: DeviceRackProps) {
  const headingId = useId();
  const [enabled, setEnabled] = useState(true);
  const [presetIdx, setPresetIdx] = useState(0);
  const [values, setValues] = useState<Record<string, number>>(() =>
    Object.fromEntries(macros.map((m) => [m.id, presets[0]?.values[m.id] ?? m.defaultValue])),
  );
  const [live, setLive] = useState("");

  function updateMacro(id: string, next: number) {
    setValues((cur) => ({ ...cur, [id]: next }));
  }

  function applyPreset(idx: number) {
    const p = presets[idx];
    if (!p) return;
    setPresetIdx(idx);
    setValues(Object.fromEntries(macros.map((m) => [m.id, p.values[m.id] ?? m.defaultValue])));
    setLive(`Loaded preset ${p.name}.`);
  }

  return (
    <div
      data-body="rack"
      className={"grid w-full min-w-0 overflow-hidden rounded-surface bg-surface-1 forced-colors:border " + className}
    >
      {/* Device title bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label={typeof title === "string" ? title : "Device"}
            onClick={() => {
              const next = !enabled;
              setEnabled(next);
              setLive(next ? "Device active." : "Device bypassed.");
            }}
            className={
              "matter-target matter-press relative h-6 w-12 shrink-0 cursor-pointer rounded-control text-caption leading-none font-title shadow-(--block-lift) select-none forced-colors:border " +
              "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
              (enabled
                ? "bg-accent text-accent-fg hover:bg-accent-hover forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none]"
                : "bg-block text-fg-muted hover:bg-(--block-hover)")
            }
          >
            <span aria-hidden="true">{enabled ? "On" : "Off"}</span>
          </button>
          <span id={headingId} className="text-small font-title text-fg">
            {title}
          </span>
        </div>

        {/* Preset strip */}
        {presets.length > 0 && (
          <div role="group" aria-label="Presets" className="flex flex-wrap items-center gap-1">
            {presets.map((p, i) => {
              const active = i === presetIdx;
              return (
                <button
                  key={p.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => applyPreset(i)}
                  className={
                    "h-control-sm cursor-pointer rounded-control px-2.5 text-small font-title matter-press pointer-coarse:h-control-md " +
                    "focus-visible:outline-(length:--focus-width) forced-colors:border " +
                    (active
                      ? "bg-fg text-canvas focus-visible:-outline-offset-[calc(var(--focus-width)+2px)] focus-visible:outline-current forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none] forced-colors:**:text-[HighlightText]"
                      : "bg-block text-fg-muted focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus hover:bg-(--block-hover) hover:text-fg")
                  }
                >
                  {p.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Macro dials grid */}
      <div
        role="group"
        aria-labelledby={headingId}
        style={{ ...ON_SCREEN, gridTemplateColumns: `repeat(${macros.length}, minmax(0, 1fr))` }}
        className="grid gap-x-2 bg-[var(--tile-screen)] px-3 pt-5 pb-3 text-fg sm:gap-x-4 sm:px-5"
      >
        {macros.map((m) => (
          <MacroPile
            key={m.id}
            macro={m}
            value={values[m.id] ?? m.defaultValue}
            disabled={!enabled}
            onChange={(next) => updateMacro(m.id, next)}
          />
        ))}
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
