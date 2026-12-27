/**
 * ContextMeter: how full the context window is, and what filled it (skills/matter-ui/taste/anatomies.md, Context meter).
 * The loud thing is the percent.
 *
 * - Matte, worlds/matte/context-meter.tsx: a white card with the percent, one low bar in up to four steps of blue and each
 *   part's name with its share. Point at a part and the figure becomes its share.
 * - Depth: the percent is the one figure ("62% of context"), with the parts in grey words
 *   under it, in the order you pass them ("Files 38% · Conversation 16% · Tools 8%"). No bar and no edge line: either would
 *   say the figure a second time. The percent changes in place. The other worlds keep a bar of their own.
 * - Past 90% the words beside the percent become an amber triangle and "Nearly full", in ink (Matte says it at the card's
 *   end, with "Sum it up" under the parts).
 * - Props: `sources`, `limit`, `onCompact`.
 * - Compact appears on demand: pass `onCompact` and a ghost Compact shows on hover or focus (always on touch). The caller
 *   owns the sources, so Compact only says it was pressed.
 * - Press, here: the percent over a slot cut into the ground (--slot, --slot-shade) with the sources as steps of one fill
 *   (--slot-fill), each a lighter step than the one before. Device, worlds/device/context-meter.tsx: a bar of 24
 *   segments with the sources as a listbox that lights each one's share, and one Compact key.
 * - Rack, worlds/rack/context-meter.tsx: the sources are the Breakdown's coloured clips, each named beside its square.
 * - One contract, five bodies (proposals/worlds.md, Bodies). This file is the contract: the props and the sums. It resolves
 *   them once into ContextMeterBodyProps and renders the body the material picks (byWorld). Heat and Plain draw
 *   Press's in their own tokens.
 * - Semantics: a group named "Context"; the percent and its words are text and the parts are a list. Where a world draws a
 *   bar (Press, Device, Rack) it is a meter with the share used and the full sentence as its value text and its steps aria-hidden.
 */
import { byWorld, useMaterial } from "@/motion";
import { CONTEXT_STEP_HEAT } from "@/worlds/heat/context-meter";
import { WarningIcon } from "@/components/icons";
import { Button } from "@/components/button";
import { ContextMeterDeviceBody } from "@/worlds/device/context-meter";
import { ContextMeterFlatBody } from "@/worlds/flat/context-meter";
import { ContextMeterMatteBody } from "@/worlds/matte/context-meter";
import { ContextMeterRackBody } from "@/worlds/rack/context-meter";

export type ContextSource = {
  /** What it is: "Files", "Conversation", "Tools". */
  name: string;
  /** Tokens it takes. */
  tokens: number;
};

export type ContextMeterProps = {
  /** The sources in the window, largest first reads best. */
  sources: ContextSource[];
  /** The window's size in tokens: 1000000. */
  limit: number;
  /** Called by Compact, and past 90% in Matte by "Sum it up". Leave it out and there is neither. */
  onCompact?: () => void;
  /** Extra classes on the meter. */
  className?: string;
};

/** What a body gets from the contract: the sources and the sums. A body adds its look and its data-body. */
export type ContextMeterBodyProps = {
  title: string;
  sources: ContextSource[];
  limit: number;
  /** Tokens used, the sum of the sources. */
  used: number;
  /** Tokens left in the window. */
  free: number;
  /** The share used, 0 to 100. */
  share: number;
  /** Past 90%. */
  nearly: boolean;
  onCompact: (() => void) | undefined;
  className: string;
};

/** A context window: the share used as the one figure, its parts beneath (Press, Device, Rack and Matte draw them as a bar). */
export function ContextMeter({ sources, limit, onCompact, className = "" }: ContextMeterProps) {
  const Body = byWorld(useMaterial(), { press: ContextMeterPressBody, flat: ContextMeterFlatBody, device: ContextMeterDeviceBody, rack: ContextMeterRackBody, matte: ContextMeterMatteBody });
  const used = sources.reduce((a, s) => a + s.tokens, 0);
  const share = Math.min(100, Math.round((used / Math.max(1, limit)) * 100));
  return (
    <Body
      title="Context"
      sources={sources}
      limit={limit}
      used={used}
      free={Math.max(0, limit - used)}
      share={share}
      nearly={share >= 90}
      onCompact={onCompact}
      className={className}
    />
  );
}

const k = (n: number) => (n >= 1e6 ? `${Number((n / 1e6).toFixed(2))}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n)));

/** Each source a step lighter than the last, all one fill. */
const STEP = [
  "bg-[color-mix(in_oklab,var(--fg)_62%,var(--slot))]",
  "bg-[color-mix(in_oklab,var(--fg)_40%,var(--slot))]",
  "bg-[color-mix(in_oklab,var(--fg)_26%,var(--slot))]",
  "bg-[color-mix(in_oklab,var(--fg)_15%,var(--slot))]",
];

/* Press, the instrument: the percent stands on the ground over a slot cut into it, the sources steps of one fill. */
function ContextMeterPressBody({ title, sources, limit, used, free, share, nearly, onCompact, className }: ContextMeterBodyProps) {
  const material = useMaterial();
  const body = byWorld(material, { press: "press", heat: "heat" });
  const steps = byWorld(material, { press: STEP, heat: CONTEXT_STEP_HEAT });
  return (
    <div role="group" aria-label={title} data-body={body} className={"group grid w-full max-w-md min-w-0 gap-3 text-fg " + className}>
      <div className="flex min-w-0 items-center justify-between gap-3">
        <span aria-hidden="true" className="flex min-w-0 items-baseline gap-2">
          <span className="text-figure-lg tabular-nums">{share}%</span>
          {nearly ? (
            <span className="inline-flex items-center gap-1.5 text-small text-fg">
              <WarningIcon size={14} aria-hidden="true" className="shrink-0 text-warning-mark forced-colors:text-[CanvasText]" />
              Nearly full
            </span>
          ) : (
            <span className="text-small whitespace-nowrap text-fg-muted">of context</span>
          )}
        </span>
        {onCompact && (
          <Button size="sm" variant="ghost" type="button" onClick={onCompact} className="[@media(hover:hover)_and_(pointer:fine)]:not-group-hover:not-group-focus-within:opacity-0">
            Compact
          </Button>
        )}
      </div>

      <div
        role="meter"
        data-part="slot"
        aria-label={`${title} used`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={share}
        aria-valuetext={`${share}% used, ${k(used)} of ${k(limit)} tokens`}
        className="flex h-2.5 gap-px overflow-hidden rounded-control bg-slot shadow-(--slot-shade) forced-colors:border"
      >
        {sources.map((s, i) => (
          <span key={s.name} aria-hidden="true" data-part="fill" style={{ flexGrow: s.tokens }} className={"min-w-px forced-colors:bg-[CanvasText] " + steps[Math.min(i, steps.length - 1)]} />
        ))}
        <span aria-hidden="true" style={{ flexGrow: free }} />
      </div>

      <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-small text-fg-muted">
        {sources.map((s) => (
          <li key={s.name} className="tabular-nums whitespace-nowrap">
            {s.name} {Math.round((s.tokens / Math.max(1, limit)) * 100)}%
          </li>
        ))}
      </ul>
    </div>
  );
}
