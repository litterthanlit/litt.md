/**
 * CodeBlock: code in an answer, in a tool's output, or a diff (taste/anatomies.md, "Code block"). The loud thing is the
 * code: one grey well, and nothing else at rest.
 *
 * - Well: `--surface-2` at the surface radius, with no hairline and no header bar, in every world. The code is mono at the
 *   small size in `--fg`, padded `--space-4`, with a tab size of 2. A filename, when it matters, is one grey mono line
 *   above the well at the caption size in `--fg-subtle`. It is hidden from screen readers when it is also the well's name.
 * - Depth: paper too, for the same reason, and the grey well inside other paper.
 * - Matte: on the page's grey ground a grey well all but disappears, so there the block is paper (.matter-paper), white
 *   with Matte's soft shadow, as the LogView is. Inside other paper, Matte's paper rule makes it the grey well again.
 * - Copy: a ghost icon button in the well's top corner. It shows on hover and on focus within, and always on a coarse
 *   pointer, where it is 44px. Its tooltip says "Copy", then "Copied", and a polite live region says "Copied" (or that the
 *   copy failed). It copies `code` exactly as given, a diff with its signs included. No toast.
 *   Device draws Copy as a white key that stays down while it says Copied.
 * - Highlighting: tsx, ts, jsx and js go through sugar-high, and every other language is plain. Code is not
 *   data, so the colors are the foreground's tones and the accent text for strings (no data hues, R7).
 *   sugar-high paints each token with a syntax variable, so this file declares all of them on the block
 *   itself with arbitrary properties. It needs no stylesheet from the gallery and ships alone.
 * - Diff: with lang "diff" each line's first character is its sign, read into its own column: `+` in
 *   `--success`, `-` in `--danger`. Added lines are `--fg`, removed lines `--fg-subtle`, and both changed kinds
 *   take an fg 4% band that runs the whole scroll width (each row owns the side padding, so the band reaches
 *   the edges). Status color stays on the sign. Diff lines are not syntax-highlighted, so a removed line can
 *   step back to `--fg-subtle`. Header lines before the first hunk (`diff`, `---`, `+++`) and `@@` lines show
 *   as quiet text with no sign.
 * - Screen readers: the sign column is hidden from them and a changed line starts with hidden words, "Added:"
 *   or "Removed:". Color and glyphs are never the only signal. The hidden words cannot be selected, so a hand
 *   selection never picks them up.
 * - Line numbers: an optional gutter in mono at the caption size in `--fg-subtle`. It is hidden from screen
 *   readers, cannot be selected, and is not part of Copy.
 * - Overflow: long lines scroll sideways inside the well and long code scrolls down inside it, from 28rem tall. There is no
 *   wrap switch. The scroller is focusable and named by `label`, so a keyboard can scroll it.
 * - Touch: the Copy button grows to 44px on a coarse pointer and stays visible.
 * - Focus: the scroller and the Copy button both draw the 2px focus ring inside themselves, so an outer ring never runs
 *   past the well's edge.
 * - Forced colors: the well takes a real border, since its grey fill is dropped.
 * - Motion: none. The copy icon swaps at once. In Matte the copy mark becomes the check in one line (motion/copied.tsx).
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties } from "react";
import { highlight } from "sugar-high";
import { Button } from "@/components/button";
import { CheckIcon, CopyIcon } from "@/components/icons";
import { Tooltip } from "@/components/tooltip";
import { byWorld, useDevice, useMaterial } from "@/motion";
import { CopyMark } from "@/motion/copied";
import { CodeBlockMatteLines } from "@/worlds/matte/code-block";

/* Device's latched key, on a Button: its face and words sit the whole press down, the face a step darker. */
const LATCH =
  "[--key:color-mix(in_oklab,var(--block),var(--tray)_55%)]! [--key-edge:var(--block-press),0_0_0_1px_color-mix(in_oklab,black_18%,transparent)]! " +
  "[&>[data-part=key]]:translate-y-(--press-depth)! [&>[data-part=key]+span]:translate-y-(--press-depth)!";

/* A key in the corner of the well takes the well's curve less its own inset. */
const COPY_CORNER = "rounded-[calc(var(--radius-surface)-5px)]! **:rounded-[inherit]!";

export type CodeBlockProps = {
  /** The source to show. Copy puts exactly this text on the clipboard. */
  code: string;
  /** Names the scroll area for screen readers and keyboard users. Defaults to the filename, or "Code". */
  label?: string;
  /** tsx, ts, jsx and js are highlighted. diff reads each line's first character as its sign. shell and text are plain. */
  lang?: "tsx" | "ts" | "jsx" | "js" | "diff" | "shell" | "text";
  /** One grey mono line above the well, such as "next.config.ts". It also names the well when there is no `label`. */
  filename?: string;
  /** Shows a gutter of line numbers. It is hidden from screen readers, cannot be selected and is not copied. */
  lineNumbers?: boolean;
  /** Extra classes for the block, such as a top margin. It fills the width of its container. */
  className?: string;
};

type Lang = NonNullable<CodeBlockProps["lang"]>;

/* sugar-high paints every token with a color read from a variable of its own. Declaring those variables here, on
   the block, maps them to the tokens in both themes and keeps the component free of any stylesheet. Strings are
   the one place the accent text appears, mixed 90% into the foreground, so they sit quietly beside the code. */
const SYNTAX =
  "[--sh-identifier:var(--fg)] [--sh-class:var(--fg)] [--sh-property:var(--fg)] [--sh-entity:var(--fg)] " +
  "[--sh-keyword:var(--fg)] [--sh-sign:var(--fg-muted)] [--sh-comment:var(--fg-subtle)] " +
  "[--sh-string:color-mix(in_oklab,var(--accent-text)_90%,var(--fg))] [--sh-jsxliterals:var(--sh-string)] " +
  "[--sh-space:currentColor] [--sh-break:currentColor]";

const BESIDE_COPY = "max-sm:mr-12 pointer-coarse:mr-12 group-data-coarse/code:mr-12 ";
/* Matte's coloured bands run to both edges, so there a diff starts under Copy. */
const BELOW_COPY = "max-sm:pt-11 pointer-coarse:pt-11 group-data-coarse/code:pt-11 ";

/* The band behind an added or removed line: the foreground at 4%, so it follows both themes. Device draws none: the sign
   in its column says it, on the body. */
const BAND = "bg-[color-mix(in_oklab,var(--fg)_4%,transparent)] in-[[data-material=device]]:bg-transparent";

/* Depth's box, and Matte's grey ground, are as grey as the well, so there the block is paper, and a grey well again
   inside other paper. Copy takes the colour of whichever it sits on. */
const PAPER = "matter-paper bg-surface-1 in-[.matter-paper,.matter-raised]:bg-surface-2 in-[.matter-paper,.matter-raised]:shadow-none";
const PAPER_COPY = "bg-surface-1 [:is(.matter-paper,.matter-raised)_.matter-paper_&]:bg-surface-2";

const HIGHLIGHT: Partial<Record<Lang, "typescript" | "javascript">> = {
  tsx: "typescript",
  ts: "typescript",
  jsx: "javascript",
  js: "javascript",
};

type Kind = "code" | "add" | "remove" | "context" | "meta";
type Row = { kind: Kind; text: string; html?: string };

/** One row per line of a diff. The first character is the sign: + added, - removed, a space context. */
function diffRows(lines: string[]): Row[] {
  /* With hunks, everything before the first @@ is the file header (diff, index, ---, +++), which is not a change. */
  const hunks = lines.some((l) => l.startsWith("@@"));
  let inHunk = !hunks;
  return lines.map((line): Row => {
    if (line.startsWith("@@")) {
      inHunk = true;
      return { kind: "meta", text: line };
    }
    if (!inHunk || line.startsWith("\\")) return { kind: "meta", text: line };
    if (line.startsWith("+")) return { kind: "add", text: line.slice(1) };
    if (line.startsWith("-")) return { kind: "remove", text: line.slice(1) };
    return { kind: "context", text: line.startsWith(" ") ? line.slice(1) : line };
  });
}

const SIGN: Partial<Record<Kind, string>> = { add: "+", remove: "-" };
/* status-ok: diff count */
const SIGN_COLOR: Partial<Record<Kind, string>> = { add: "text-success", remove: "text-danger" };
/* What a screen reader hears before a changed line. */
const SAID: Partial<Record<Kind, string>> = { add: "Added: ", remove: "Removed: " };
const PRESS_DIFF: Partial<Record<Kind, string>> = {
  add: "text-fg bg-success-fill",
  remove: "text-fg bg-danger-fill",
};
const ROW_COLOR: Record<Kind, string> = {
  code: "text-fg",
  context: "text-fg",
  add: `text-fg ${BAND}`,
  remove: `text-fg-subtle ${BAND}`,
  meta: "text-fg-subtle",
};

/** The element that holds the lines. A world may draw it to give the changed ones bands of its own. */
const Lines = (props: ComponentProps<"code">) => <code {...props} />;

/** The older route for pages without the async clipboard API (plain http). It must run inside the click. */
function copyBySelection(text: string): boolean {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    area.remove();
  }
}

type CopyState = "idle" | "copied" | "failed";
/* How long "Copied" stays up. It is feedback, not animation. */
const FEEDBACK_MS = 2000;

/** Copy with feedback that needs no toast. `copy(text)` is called straight from the click, so Safari keeps the gesture. */
function useCopy(): [CopyState, (text: string) => void] {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = useCallback((text: string) => {
    const settle = (next: CopyState) => {
      setState(next);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setState("idle"), FEEDBACK_MS);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(
        () => settle("copied"),
        () => settle("failed"),
      );
    } else settle(copyBySelection(text) ? "copied" : "failed");
  }, []);
  return [state, copy];
}

/**
 * Code in one grey well, with the filename, when it matters, as a grey line above it and Copy in the corner on hover or focus.
 * On touch and on a narrow screen Copy has a column of its own, so the code never runs under it.
 * tsx, ts, jsx and js are highlighted in the foreground's tones; lang "diff" shows signs, bands and hidden
 * "Added" and "Removed" words; the rest is plain. Long code scrolls inside the well, and a focusable,
 * labelled scroller lets a keyboard reach it.
 */
export function CodeBlock({
  code,
  label,
  lang = "text",
  filename,
  lineNumbers = false,
  className = "",
}: CodeBlockProps) {
  const [state, copy] = useCopy();
  const { coarse } = useDevice();
  const material = useMaterial();
  const paper = material === "flat" || material === "matte";
  const Code = byWorld(material, { press: Lines, matte: CodeBlockMatteLines });
  /* Press: the code is on a pale sheet cut into the page, and a changed line is washed green or red under its sign. */
  const press = material === "press";
  const face = press ? "bg-cut" : "bg-surface-2";
  const diff = lang === "diff";
  const diffClear = byWorld(material, { press: BESIDE_COPY, matte: BELOW_COPY });

  const rows = useMemo<Row[]>(() => {
    /* One trailing line break is the end of the last line, not a blank line. */
    const lines = code.replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n");
    if (diff) return diffRows(lines);
    const grammar = HIGHLIGHT[lang];
    /* sugar-high escapes the source itself, so its HTML is safe to inject. It makes one <span> per line, joined by line breaks. */
    const html = grammar ? highlight(lines.join("\n"), { lang: grammar }).split("\n") : null;
    return lines.map((text, i) => ({ kind: "code", text, html: html?.[i] }));
  }, [code, lang, diff]);

  const digits = String(rows.length).length;
  const name = label ?? filename ?? "Code";

  return (
    <div data-coarse={coarse ? "" : undefined} className={`group/code min-w-0 max-w-full ${SYNTAX} ${className}`}>
      {filename && (
        <p aria-hidden={name === filename ? "true" : undefined} className="mb-1.5 truncate font-mono text-caption font-normal text-fg-subtle">
          {filename}
        </p>
      )}
      <div data-hook="panel" className={"relative rounded-surface in-[[data-material=rack]]:shadow-[inset_0_0_0_1px_var(--line-strong)] forced-colors:border " + (paper ? PAPER : press ? "bg-cut shadow-(--cut-shade)" : face) + (diff ? " in-[[data-material=device]]:bg-transparent" : "")}>
        {/* The scroller. A diff's bands and the gutter live in the rows, so they scroll with the code. */}
        <pre
          tabIndex={0}
          role="group"
          aria-label={name}
          className={
            "m-0 max-h-[28rem] overflow-auto rounded-surface py-4 font-mono text-small font-normal text-fg [tab-size:2] " +
            /* Where Copy always shows, the code stops short of it, so no line ever runs under it. */
            (diff ? diffClear : BESIDE_COPY) +
            "focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-focus"
          }
        >
          <Code style={{ "--code-gutter": `${digits}ch` } as CSSProperties} className="block w-max min-w-full">
            {rows.map((row, i) => (
              <span key={i} className={`flex items-baseline gap-3 px-4 in-[[data-material=plain]]:px-0 ${press ? (PRESS_DIFF[row.kind] ?? ROW_COLOR[row.kind]) : ROW_COLOR[row.kind]}`} data-row={diff ? row.kind : undefined}>
                {lineNumbers && (
                  <span aria-hidden="true" className="w-(--code-gutter) shrink-0 select-none text-right font-mono text-caption font-normal text-fg-subtle">
                    {i + 1}
                  </span>
                )}
                {diff && (
                  <span aria-hidden="true" className={`w-[1ch] shrink-0 select-none ${SIGN_COLOR[row.kind] ?? ""}`}>
                    {SIGN[row.kind]}
                  </span>
                )}
                <span className="min-w-0 grow whitespace-pre">
                  {SAID[row.kind] && <span className="sr-only select-none">{SAID[row.kind]}</span>}
                  {/* An empty line holds a line break, so it keeps its height and a hand copy keeps the blank line. */}
                  {row.text === "" ? "\n" : row.html === undefined ? row.text : <span dangerouslySetInnerHTML={{ __html: row.html }} />}
                </span>
              </span>
            ))}
          </Code>
        </pre>
        {/* Copy sits over the well's corner, outside the scroller so it stays put while the code scrolls. */}
        <div
          className={
            "absolute top-1 right-1 opacity-0 transition-[opacity] duration-(--dur-instant) ease-matter " +
            "group-hover/code:opacity-100 group-focus-within/code:opacity-100 group-data-coarse/code:opacity-100 pointer-coarse:opacity-100"
          }
        >
          <Tooltip content={state === "copied" ? "Copied" : "Copy"}>
            <Button
              icon={material === "matte" ? <CopyMark done={state === "copied"} /> : state === "copied" ? <CheckIcon /> : <CopyIcon />}
              /* Device: Copy is a white key like the rest, and it stays down while it says Copied. */
              variant={material === "device" ? "secondary" : "ghost"}
              size="sm"
              aria-label={label || filename ? `Copy ${name}` : "Copy code"}
              className={`${material === "device" ? `${COPY_CORNER} ${state === "copied" ? LATCH : ""}` : paper ? PAPER_COPY : face} focus-visible:-outline-offset-(--focus-width) pointer-coarse:h-control-md pointer-coarse:w-control-md group-data-coarse/code:h-control-md group-data-coarse/code:w-control-md`}
              onClick={() => copy(code)}
            />
          </Tooltip>
        </div>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {state === "copied" ? "Copied" : state === "failed" ? "Copy failed. Select the text and copy it by hand." : ""}
      </span>
    </div>
  );
}
