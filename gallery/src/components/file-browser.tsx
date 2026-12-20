/**
 * FileBrowser: a hardware-grade file browser with Quick Look preview, after litterthanlit/components.
 *
 * - Screen & hairlines: path breadcrumb along the top, file list with a gliding cobalt screen-blue selection bar
 *   (`bg-select text-select-ink`), and a footer of tactile 2px-skirt micro-keycaps (`↑`, `↓`, `space`) beside a
 *   quiet tabular readout and signal lamp. Nothing floats as a sheet: path, list, preview pane, and footer are
 *   regions of one crisp screen parted only by 1px hairlines.
 * - Dual-layer highlight bar: the selection overlay renders a second copy of the rows in white on screen-blue,
 *   clipped to the selected row via `clip-path`, so text flips crisp white cleanly as the bar glides.
 * - Quick Look split pane: Space or ArrowRight slides open the preview pane on the right (below on narrow phones
 *   for 320px reflow), pulling the list rows and highlight bar cleanly in so names never run under the preview.
 * - Sound & R4: silent and still at rest. Every arrow press, pointer pick, and keycap press plays Device's tactile
 *   Web Audio voices (`notch` / `key-down`) only in response to a real hand.
 */
import {
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { useMotionDial } from "@/motion";
import { useSound } from "@/motion/sound";

export type FileItem = {
  /** Unique id across the list. */
  id: string;
  /** File name shown in the row. */
  name: string;
  /** Small 16px glyph rendered before the name. */
  icon?: ReactNode;
  /** Quiet right-aligned detail (duration, diff stats, date). Fades cleanly when Quick Look opens on desktop. */
  meta?: string;
  /** Optional playback length in seconds (for audio takes, shown beside the red lamp in the footer). */
  lengthSec?: number;
};

/** Status override shown in the footer readout (e.g. `{ text: "Approved", detail: "button.tsx" }`). */
export type FileStatus = { text: string; detail?: string };

export type FileBrowserProps<T extends FileItem> = {
  /** Ordered list of files in the current folder. */
  items: T[];
  /** Selected file id. */
  value: string | null;
  /** Called when the selection changes via keyboard, pointer, or footer keys. */
  onChange: (id: string) => void;
  /** Whether the Quick Look preview pane is open. */
  previewing: boolean;
  /** Called when Space, ArrowRight/ArrowLeft, Escape, or the space keycap toggles Quick Look. */
  onPreviewChange: (open: boolean) => void;
  /** Renders the Quick Look preview for the selected file. */
  renderPreview: (item: T) => ReactNode;
  /** Called on Enter or double-click on a file row. */
  onOpen?: (item: T) => void;
  /** Folder breadcrumb segments, outermost first (e.g. `["Library", "Session 12"]`). */
  path?: string[];
  /** Optional status override for the footer readout. */
  status?: FileStatus | null;
  /** Accessible name for the file listbox. */
  label?: string;
  /** Singular noun used for the count readout ("take" -> "6 takes"). */
  noun?: string;
  /** Sit on the screen's glass in its window (`true`): a hairline on Screen, the black bezel on Silver. `false` sits frameless on a host's own screen. */
  bezel?: boolean;
  className?: string;
};

const ROW_PX = 40;

/** Deterministic seeded value in [0, 1) so waveforms stay stable across renders. */
function hashSeed(n: number, salt: number) {
  let x = Math.imul(n ^ Math.imul(salt, 0x9e3779b1), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

/** Format seconds as `m:ss`. */
function formatClock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Compact 5-bar waveform icon for audio takes, seeded from a numeric key. */
export function WaveformGlyph({ seed }: { seed: number }) {
  const d = [2.5, 5.25, 8, 10.75, 13.5]
    .map((x, i) => {
      const half = 1.2 + hashSeed(seed, i + 3) * 4.4;
      return `M${x} ${(8 - half).toFixed(1)}V${(8 + half).toFixed(1)}`;
    })
    .join("");
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-4 shrink-0 fill-none stroke-current [stroke-linecap:round] [stroke-width:1.5]"
    >
      <path d={d} />
    </svg>
  );
}

/** Monochrome waveform Quick Look preview with a thin signal-red playhead, matching Device's recorder study. */
export function WaveformPreview({
  seed,
  name,
  spec,
  playhead = 0.14,
}: {
  seed: number;
  name: string;
  spec: string;
  /** Playhead position along the waveform (0 to 1). */
  playhead?: number;
}) {
  const bars = 42;
  const clamped = Math.min(0.98, Math.max(0.02, playhead));
  return (
    <div className="grid min-w-0 content-center gap-3 p-5">
      <div className="relative h-14 w-full min-w-0">
        <svg aria-hidden="true" viewBox={`0 0 ${bars * 4} 56`} preserveAspectRatio="none" className="h-full w-full">
          {Array.from({ length: bars }, (_, i) => {
            const norm = i / (bars - 1);
            const env = Math.sin(norm * Math.PI) * 0.72 + 0.28;
            const amp = (3 + hashSeed(seed, i + 17) * 20) * env;
            const past = norm <= clamped;
            return (
              <line
                key={i}
                x1={i * 4 + 2}
                x2={i * 4 + 2}
                y1={28 - amp}
                y2={28 + amp}
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                className={past ? "text-fg" : "text-fg-subtle opacity-45"}
              />
            );
          })}
        </svg>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-px -translate-x-1/2 bg-signal"
          style={{ left: `${clamped * 100}%` }}
        />
      </div>
      <div className="grid min-w-0 gap-1">
        <span className="truncate text-small font-title text-fg">{name}</span>
        <span className="truncate text-caption tabular-nums text-fg-subtle">{spec}</span>
      </div>
    </div>
  );
}

function FolderGlyph() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-3.5 shrink-0 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.5]"
    >
      <path d="M2 4.5v8.25h12V6H8L6.5 4H2.5" />
    </svg>
  );
}

function FileRowContent({
  item,
  bar = false,
  hideMeta = false,
}: {
  item: FileItem;
  bar?: boolean;
  hideMeta?: boolean;
}) {
  return (
    <>
      {item.icon !== undefined && (
        <span className={"grid size-4 shrink-0 place-items-center " + (bar ? "text-select-ink" : "text-fg-subtle")}>
          {item.icon}
        </span>
      )}
      <span className={"min-w-0 flex-1 truncate text-small " + (bar ? "font-title text-select-ink" : "text-fg")}>
        {item.name}
      </span>
      {item.meta && !hideMeta && (
        <span className={"shrink-0 text-caption tabular-nums " + (bar ? "text-select-ink/80" : "text-fg-subtle")}>
          {item.meta}
        </span>
      )}
    </>
  );
}

const CAP_GLYPHS: Record<"up" | "down", ReactNode> = {
  up: <path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7" />,
  down: <path d="M8 3.5v9M4.5 9 8 12.5 11.5 9" />,
};

function MicroKey({
  cap,
  pressed,
  label,
  onPress,
}: {
  cap: "up" | "down" | "space";
  pressed: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={label}
      data-part="key"
      data-pressed={pressed ? "" : undefined}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onPress}
      className={
        "matter-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key bg-block text-caption font-title text-fg shadow-(--key-lift) select-none " +
        "transition-[transform,box-shadow] duration-(--dur-instant) ease-matter " +
        "active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
        "data-[pressed]:shadow-(--block-press) data-[pressed]:[transform:translateY(var(--press-depth))] " +
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border " +
        (cap === "space" ? "min-w-12 px-2.5" : "w-7 px-0")
      }
    >
      {cap === "space" ? (
        <span data-part="lettering" className="text-caption leading-none">
          space
        </span>
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="size-3.5 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.6]"
        >
          {CAP_GLYPHS[cap]}
        </svg>
      )}
    </button>
  );
}

/** File browser with gliding cobalt screen-blue selection bar, Quick Look split pane, and tactile micro-keycap footer. */
export function FileBrowser<T extends FileItem>({
  items,
  value,
  onChange,
  previewing,
  onPreviewChange,
  renderPreview,
  onOpen,
  path = [],
  status,
  label = "Files",
  noun = "file",
  bezel = true,
  className = "",
}: FileBrowserProps<T>) {
  const uid = useId();
  const listId = `${uid}-list`;
  const { reduced } = useMotionDial();
  const { play } = useSound();
  const listRef = useRef<HTMLDivElement>(null);
  const [heldCap, setHeldCap] = useState<"up" | "down" | "space" | null>(null);

  const total = items.length;
  const found = items.findIndex((it) => it.id === value);
  const current = total > 0 ? Math.max(0, found) : -1;
  const selected = current >= 0 ? items[current]! : null;
  const optionId = (it: T) => `${uid}-opt-${it.id}`;

  function flashCap(cap: "up" | "down" | "space") {
    setHeldCap(cap);
    window.setTimeout(() => setHeldCap((prev) => (prev === cap ? null : prev)), 130);
  }

  function stepTo(nextIdx: number, via: "key" | "pointer" = "key") {
    if (total === 0) return;
    const clamped = Math.min(total - 1, Math.max(0, nextIdx));
    if (clamped === current) return;
    onChange(items[clamped]!.id);
    if (via === "key") {
      play("notch", { pitch: 0.94 + (clamped / Math.max(1, total - 1)) * 0.14 });
    } else {
      play("notch", { gain: 0.65 });
    }
  }

  function togglePreview(next: boolean) {
    if (next === previewing) return;
    play("key-down");
    onPreviewChange(next);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      flashCap("down");
      stepTo(current + 1, "key");
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      flashCap("up");
      stepTo(current - 1, "key");
    } else if (e.key === "Home") {
      e.preventDefault();
      stepTo(0, "key");
    } else if (e.key === "End") {
      e.preventDefault();
      stepTo(total - 1, "key");
    } else if (e.key === " ") {
      e.preventDefault();
      if (!e.repeat) {
        flashCap("space");
        togglePreview(!previewing);
      }
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      flashCap("space");
      togglePreview(true);
    } else if (e.key === "ArrowLeft" || (e.key === "Escape" && previewing)) {
      e.preventDefault();
      flashCap("space");
      togglePreview(false);
    } else if (e.key === "Enter" && selected) {
      e.preventDefault();
      play("key-down");
      onOpen?.(selected);
    }
  }

  function handlePointerSelect(e: PointerEvent<HTMLDivElement>, idx: number) {
    if (e.button !== 0) return;
    stepTo(idx, "pointer");
    listRef.current?.focus({ preventScroll: true });
  }

  const listHeight = Math.max(1, total) * ROW_PX;
  const barStyle: CSSProperties = {
    height: ROW_PX - 4,
    transform: `translateY(${Math.max(0, current) * ROW_PX + 2}px)`,
  };

  const countText = `${total} ${total === 1 ? noun : `${noun}s`}`;
  const isPlayingTake = previewing && !!selected?.lengthSec;

  const screenContent = (
    <div
      data-part="screen"
      className="relative grid grid-cols-1 min-w-0 bg-transparent text-fg"
    >
      {/* Breadcrumb path bar */}
      {path.length > 0 && (
        <nav aria-label="Path" className="flex h-10 min-w-0 items-center gap-2 border-b border-line px-2 text-caption text-fg-subtle">
          <FolderGlyph />
          <ol className="flex min-w-0 items-center gap-1.5 overflow-hidden">
            {path.map((seg, i) => (
              <li key={`${seg}-${i}`} className="flex min-w-0 items-center gap-1.5">
                {i > 0 && (
                  <span aria-hidden="true" className="text-fg-disabled">
                    /
                  </span>
                )}
                <span
                  aria-current={i === path.length - 1 ? "location" : undefined}
                  className={"truncate " + (i === path.length - 1 ? "font-title text-fg" : "text-fg-subtle")}
                >
                  {seg}
                </span>
              </li>
            ))}
          </ol>
        </nav>
      )}

      {/* Split body: file list + Quick Look preview parted by a single 1px hairline */}
      <div
        className={
          "grid min-w-0 " +
          (previewing ? "grid-cols-1 sm:grid-cols-[minmax(0,46%)_minmax(0,54%)]" : "grid-cols-1")
        }
      >
        <div
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={label}
          aria-activedescendant={selected ? optionId(selected) : undefined}
          tabIndex={0}
          onKeyDown={handleKeyDown}
          className="relative min-w-0 overflow-y-auto py-1.5 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
        >
          {total > 0 ? (
            <div className="relative min-w-0" style={{ height: listHeight }}>
              {/* Travelling cobalt screen-blue selection bar (GPU transform only) */}
              {current >= 0 && (
                <div
                  aria-hidden="true"
                  className={
                    "pointer-events-none absolute inset-x-1 top-0 rounded-surface in-[[data-material=device]]:rounded-key bg-select shadow-[inset_0_1px_0_rgb(255_255_255/0.18)] forced-colors:bg-[Highlight] " +
                    (reduced ? "" : "transition-[transform] duration-(--dur-responsive) ease-responsive")
                  }
                  style={barStyle}
                />
              )}

              {/* File rows */}
              {items.map((item, i) => {
                const isSel = i === current;
                return (
                  <div
                    key={item.id}
                    id={optionId(item)}
                    role="option"
                    aria-selected={isSel}
                    onPointerDown={(e) => handlePointerSelect(e, i)}
                    onDoubleClick={() => {
                      play("key-down");
                      onOpen?.(item);
                    }}
                    className={
                      "absolute inset-x-0 flex cursor-pointer items-center gap-2.5 px-3 select-none transition-colors duration-(--dur-instant) ease-matter " +
                      (isSel ? "text-select-ink forced-colors:text-[HighlightText]" : "hover:bg-fg/[0.035]")
                    }
                    style={{ top: i * ROW_PX, height: ROW_PX }}
                  >
                    <FileRowContent item={item} bar={isSel} hideMeta={previewing} />
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="grid h-44 place-items-center px-4 text-center text-small text-fg-subtle">
              This folder is empty
            </p>
          )}
        </div>

        {/* Quick Look split preview pane: no extra fill, parted by a single 1px hairline */}
        {previewing && selected && (
          <div
            data-part="face"
            className="grid grid-cols-1 min-w-0 border-t border-line bg-transparent sm:border-t-0 sm:border-l"
          >
            {renderPreview(selected)}
          </div>
        )}
      </div>

      {/* Footer: transparent ground with a single 1px hairline, sculpted micro-keycaps & quiet tabular readout */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line px-1 pt-2.5 pb-1">
        <div className="flex items-center gap-1.5">
          <MicroKey
            cap="up"
            label="Previous file"
            pressed={heldCap === "up"}
            onPress={() => {
              flashCap("up");
              stepTo(current - 1, "key");
            }}
          />
          <MicroKey
            cap="down"
            label="Next file"
            pressed={heldCap === "down"}
            onPress={() => {
              flashCap("down");
              stepTo(current + 1, "key");
            }}
          />
          <MicroKey
            cap="space"
            label={previewing ? "Space, close Quick Look preview" : "Space, open Quick Look preview"}
            pressed={heldCap === "space"}
            onPress={() => {
              flashCap("space");
              togglePreview(!previewing);
            }}
          />
        </div>

        <p aria-live="polite" className="flex min-w-0 items-center gap-2 text-caption tabular-nums text-fg-subtle">
          <span
            aria-hidden="true"
            data-part="light"
            className={
              "inline-block size-2 shrink-0 rounded-pill forced-colors:border " +
              (isPlayingTake || previewing ? "bg-signal shadow-[0_0_6px_var(--signal)]" : "bg-lamp-off shadow-(--lamp-recess)")
            }
          />
          {status ? (
            <span className="truncate">
              <span className="font-title text-fg">{status.text}</span>
              {status.detail && <span className="text-fg-subtle"> {status.detail}</span>}
            </span>
          ) : isPlayingTake ? (
            <span className="whitespace-nowrap">
              <span className="font-title text-fg">0:00</span>
              <span className="text-fg-subtle"> / {formatClock(selected!.lengthSec!)}</span>
            </span>
          ) : (
            <span className="truncate">{previewing ? `Preview · ${selected?.name ?? ""}` : countText}</span>
          )}
        </p>
      </div>
    </div>
  );

  return (
    <div
      className={
        "w-full min-w-0 " +
        (bezel ? "overflow-hidden rounded-surface in-[[data-material=device]]:rounded-well [background:var(--slab-glass)] shadow-[var(--window-rim),inset_0_0_0_1px_var(--line)] forced-colors:border " : "") +
        className
      }
    >
      {screenContent}
    </div>
  );
}
