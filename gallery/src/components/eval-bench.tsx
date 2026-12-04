/**
 * EvalBench: a frameless Device agent evaluation and regression test bench.
 *
 * - Filterable header strip: title and inline tabs (`All`, `Failed`, `Passed`) parted by 1px hairlines.
 * - Recessed smoked-LCD pass-rate bar: sits inside a 4px-inset aluminium well (`rounded-surface bg-tray p-1` around
 *   `rounded-control bg-field`), rendering one glass block per spec — failed in signal red (`bg-signal`), selected in
 *   Device cobalt (`bg-select`), passed in monochrome LCD ink (`bg-field-ink/75`) — beside the pass ratio readout.
 * - Keyboard spec list (`gap-0`, zero dead space): step across evaluation specs wearing cobalt selection, inspect the
 *   selected spec's Geist Mono failure trace or receipt, and trigger `Re-run failed` or `Reset` hardware keys with Web
 *   Audio detents (`notch` / `key-down`). Silent and still at rest.
 */
import { useId, useState, type KeyboardEvent } from "react";
import { useSound } from "@/motion/sound";

export type EvalStatus = "passed" | "failed";

export type EvalCase = {
  /** Stable identifier. */
  id: string;
  /** Evaluation spec title in All Geist. */
  name: string;
  /** Suite or category tag in Geist Mono. */
  suite: string;
  /** Pass/fail result. */
  status: EvalStatus;
  /** Score string in tabular figures (e.g. "100%", "64%"). */
  score: string;
  /** Latency string in tabular figures (e.g. "0.4s"). */
  latency: string;
  /** Short Geist Mono trace or assertion receipt. */
  trace: string;
};

export type EvalBenchProps = {
  /** Instrument title in All Geist. Defaults to "Eval bench". */
  title?: string;
  /** Initial list of evaluation cases. */
  cases?: EvalCase[];
  /** Whether to show the inline Geist Mono assertion trace. Defaults to true. */
  showTrace?: boolean;
  /** Called whenever cases are re-run or reset. */
  onCasesChange?: (cases: EvalCase[]) => void;
  /** Extra classes on the outer container. */
  className?: string;
};

export const DEFAULT_EVAL_CASES: EvalCase[] = [
  { id: "e1", name: "Contrast parity", suite: "a11y/contrast", status: "passed", score: "100%", latency: "0.4s", trace: "PASS 42/42 pairs cleared 4.5:1 AA on light and dark." },
  { id: "e2", name: "Concentric corners", suite: "layout/radii", status: "passed", score: "100%", latency: "0.3s", trace: "PASS inner radius matches outer minus inset across 6 wells." },
  { id: "e3", name: "320px reflow", suite: "layout/mobile", status: "failed", score: "64%", latency: "1.2s", trace: "FAIL overflowX=14px on footer key wrap at 320px viewport." },
  { id: "e4", name: "Keyboard trap", suite: "a11y/focus", status: "passed", score: "100%", latency: "0.5s", trace: "PASS single Tab stop listbox with arrow wrap verified." },
  { id: "e5", name: "Reduced motion", suite: "motion/r4", status: "passed", score: "100%", latency: "0.2s", trace: "PASS zero ambient animation at rest; instant settle." },
];

type EvalFilter = "all" | EvalStatus;

const FILTERS: { id: EvalFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "failed", label: "Failed" },
  { id: "passed", label: "Passed" },
];

const MICRO_KEY =
  "litt-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control in-[[data-material=device]]:rounded-key " +
  "bg-block px-2.5 text-caption font-title text-fg shadow-(--key-lift) select-none pointer-coarse:h-11 " +
  "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-litt " +
  "hover:bg-(--block-hover) active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-none " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border";

/** Frameless Device agent eval and regression bench with a smoked-LCD pass bar, filter tabs, monospace trace, and Re-run failed key. */
export function EvalBench({
  title = "Eval bench",
  cases: initialCases = DEFAULT_EVAL_CASES,
  showTrace = true,
  onCasesChange,
  className = "",
}: EvalBenchProps) {
  const uid = useId();
  const { play } = useSound();

  const [items, setItems] = useState<EvalCase[]>(initialCases);
  const [filter, setFilter] = useState<EvalFilter>("all");
  const [selectedId, setSelectedId] = useState(
    initialCases.find((c) => c.status === "failed")?.id ?? initialCases[0]?.id ?? "",
  );
  const [live, setLive] = useState("");

  const visible = filter === "all" ? items : items.filter((c) => c.status === filter);
  const selectedIdx = Math.max(0, visible.findIndex((c) => c.id === selectedId));
  const selected = visible[selectedIdx] ?? visible[0];

  const passCount = items.filter((c) => c.status === "passed").length;
  const failCount = items.length - passCount;
  const passPct = items.length > 0 ? Math.round((passCount / items.length) * 100) : 100;

  function commit(next: EvalCase[]) {
    setItems(next);
    onCasesChange?.(next);
  }

  function changeFilter(nextFilter: EvalFilter) {
    setFilter(nextFilter);
    play("switch");
    const nextVisible = nextFilter === "all" ? items : items.filter((c) => c.status === nextFilter);
    if (nextVisible[0] && !nextVisible.some((c) => c.id === selectedId)) {
      setSelectedId(nextVisible[0].id);
    }
    setLive(`Filtered to ${nextFilter} cases (${nextVisible.length}).`);
  }

  function selectIdx(idx: number) {
    if (visible.length === 0) return;
    const clamped = Math.min(visible.length - 1, Math.max(0, idx));
    const item = visible[clamped]!;
    setSelectedId(item.id);
    play("notch");
    setLive(`${item.name}, ${item.status === "passed" ? "Passed" : "Failed"}, ${item.score} in ${item.latency}.`);
  }

  function rerunFailed() {
    if (failCount === 0) return;
    play("key-down");
    const next = items.map((c) =>
      c.status === "failed"
        ? {
            ...c,
            status: "passed" as EvalStatus,
            score: "100%",
            latency: "0.4s",
            trace: `PASS ${c.suite} verified clean on re-run (0px overflow).`,
          }
        : c,
    );
    commit(next);
    if (filter === "failed") setFilter("all");
    setLive(`Re-ran ${failCount} failed eval${failCount === 1 ? "" : "s"}. All ${next.length} passing.`);
  }

  function resetSuite() {
    play("key-down");
    commit(initialCases);
    setFilter("all");
    setSelectedId(initialCases.find((c) => c.status === "failed")?.id ?? initialCases[0]?.id ?? "");
    setLive("Reset eval bench to initial run.");
  }

  function onListKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (visible.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      selectIdx((selectedIdx + 1) % visible.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      selectIdx((selectedIdx - 1 + visible.length) % visible.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectIdx(0);
    } else if (e.key === "End") {
      e.preventDefault();
      selectIdx(visible.length - 1);
    }
  }

  return (
    <div data-body="device" className={"grid w-full max-w-md min-w-0 gap-3 text-fg " + className}>
      {/* Header hairline strip with filter tabs */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
        <span id={`${uid}-title`} className="truncate text-small font-title text-fg">
          {title}
        </span>

        <div role="tablist" aria-label="Filter eval cases" className="flex items-center gap-1">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => changeFilter(f.id)}
                className={
                  "litt-target relative inline-flex h-7 cursor-pointer items-center justify-center rounded-control px-2 text-caption font-title select-none pointer-coarse:h-11 pointer-coarse:min-w-11 " +
                  "transition-colors duration-(--dur-instant) ease-litt " +
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                  (active
                    ? "bg-fg text-canvas forced-colors:border-2"
                    : "text-fg-subtle hover:bg-surface-2 hover:text-fg forced-colors:border")
                }
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Concentric recessed smoked-LCD pass-rate bar */}
      <div data-part="well" className="rounded-surface bg-tray p-1 shadow-(--tray-shade)">
        <div
          data-part="lcd"
          role="meter"
          aria-label="Evaluation pass rate"
          aria-valuemin={0}
          aria-valuemax={items.length}
          aria-valuenow={passCount}
          aria-valuetext={`${passCount} of ${items.length} evals passed (${passPct}%)`}
          className="grid gap-2 rounded-control bg-field px-3 py-2.5 text-field-ink shadow-(--lcd-edge) forced-colors:border"
          style={{ backgroundImage: "var(--lcd)" }}
        >
          <div className="flex gap-1" aria-hidden="true">
            {items.map((c) => {
              const isSel = selected?.id === c.id;
              const tone = c.status === "failed"
                ? "bg-signal"
                : isSel
                  ? "bg-select"
                  : "bg-field-ink/75";
              return <span key={c.id} className={"h-2.5 flex-1 rounded-none " + tone} />;
            })}
          </div>

          <div className="flex min-w-0 items-center justify-between gap-2 text-caption tabular-nums">
            <span className="truncate">
              {passCount} / {items.length} PASS · {passPct}%
            </span>
            <span className="shrink-0">{failCount > 0 ? `${failCount} FAIL` : "ALL PASS"}</span>
          </div>
        </div>
      </div>

      {/* Eval case listbox (zero dead space) */}
      {visible.length === 0 ? (
        <p className="py-3 text-center text-caption text-fg-subtle">
          No {filter} cases in this run.
        </p>
      ) : (
        <div
          role="listbox"
          tabIndex={0}
          aria-label="Evaluation cases"
          aria-labelledby={`${uid}-title`}
          aria-activedescendant={selected ? `${uid}-eval-${selected.id}` : undefined}
          onKeyDown={onListKeyDown}
          className="grid min-w-0 gap-0 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {visible.map((item, idx) => {
            const isSel = selected?.id === item.id;
            const lamp = isSel
              ? "bg-select-ink"
              : item.status === "failed"
                ? "bg-signal"
                : "bg-lamp-on";
            return (
              <div
                key={item.id}
                id={`${uid}-eval-${item.id}`}
                role="option"
                aria-selected={isSel}
                onClick={() => selectIdx(idx)}
                className={
                  "flex min-h-10 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-control in-[[data-material=device]]:rounded-key px-2.5 py-1.5 select-none pointer-coarse:min-h-11 " +
                  "transition-colors duration-(--dur-instant) ease-litt " +
                  (isSel
                    ? "bg-select text-select-ink forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                    : "text-fg hover:bg-surface-2")
                }
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    data-part="light"
                    className={"inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " + lamp}
                  />
                  <div className="flex min-w-0 items-baseline gap-2">
                    <span className={"truncate text-small font-title " + (isSel ? "text-select-ink" : "text-fg")}>
                      {item.name}
                    </span>
                    <span className={"truncate font-mono text-caption " + (isSel ? "text-select-ink" : "text-fg-subtle")}>
                      {item.suite}
                    </span>
                  </div>
                </div>

                <span className={"shrink-0 text-caption tabular-nums " + (isSel ? "text-select-ink" : "text-fg-subtle")}>
                  {item.status === "failed" ? `Failed · ${item.latency}` : `${item.score} · ${item.latency}`}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Selected case Geist Mono trace */}
      {showTrace && selected && (
        <div className="border-t border-line pt-2.5">
          <p className="break-words font-mono text-caption text-fg-subtle">{selected.trace}</p>
        </div>
      )}

      {/* Footer hairline: Re-run failed + Reset keys + LCD readout */}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-part="key"
            disabled={failCount === 0}
            onClick={rerunFailed}
            className={
              "litt-target relative inline-flex h-7 cursor-pointer items-center rounded-control in-[[data-material=device]]:rounded-key px-3 text-caption font-title shadow-(--key-lift) select-none pointer-coarse:h-11 " +
              "transition-[transform,box-shadow,background-color] duration-(--dur-instant) ease-litt " +
              "active:shadow-(--block-press) active:[transform:translateY(var(--press-depth))] " +
              "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-fg-disabled disabled:shadow-none " +
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus forced-colors:border " +
              (failCount > 0 ? "bg-fg text-canvas" : "bg-surface-2 text-fg-disabled")
            }
          >
            {failCount > 0 ? `Re-run failed (${failCount})` : "All passing"}
          </button>

          <button type="button" data-part="key" onClick={resetSuite} className={MICRO_KEY}>
            Reset
          </button>
        </div>

        <span
          data-part="lcd"
          className="inline-flex shrink-0 items-center gap-2 rounded-control bg-field px-2.5 py-1 text-caption tabular-nums text-field-ink shadow-(--lcd-edge) forced-colors:border"
          style={{ backgroundImage: "var(--lcd)" }}
        >
          <span
            aria-hidden="true"
            data-part="light"
            className={"inline-block size-1.5 shrink-0 rounded-pill forced-colors:border " + (failCount > 0 ? "bg-signal" : "bg-field-ink/75")}
          />
          <span>{failCount > 0 ? `${failCount} FAIL` : "ALL PASS"}</span>
        </span>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
}
