/**
 * File drop (taste/anatomies.md, File drop): where someone adds files, and where they watch them upload.
 *
 * - Loud: the sentence that says what to do ("Drop PDFs here, or choose files"). The part writes it from `accept`, and
 *   "choose files" is a real button drawn as an underlined word. On a touch screen nothing can be dragged in, so the
 *   sentence is the button alone ("Choose PDFs"), 44px tall.
 * - The dashed well is the one box that carries. It is unfilled at rest; with a file over it the line turns solid ink
 *   and the floor takes a soft fill, so the state never rests on colour. A grey line under the sentence says the size
 *   limit. A click anywhere in the well opens the picker; only the button is a tab stop.
 * - A file it can't take gets its own row under the well: the danger mark, the reason and a × to dismiss it. It is
 *   announced once, and goes when the next files come.
 * - FileList and FileRow show what was added: rows split by a hairline, the name in ink, the size in grey, a × when
 *   reached for, and a thin data line under the row while it uploads. A failed row says why and offers Retry. The app
 *   does the uploading; a row draws the progress it is given.
 * - Bodies: a world draws the well in its own line and corner (worlds/<world>/file-drop.tsx) and the rows in its own
 *   hairline. This file is the contract and Press's body; Plain uses Press's. Matte's (worlds/matte/file-drop.tsx) marks each row with
 *   where its file is and draws the well's edge red while a file was turned away.
 * - Motion: none beyond the well's own colour, on the instant tier.
 */
import { useId, useRef, useState, type ComponentProps, type DragEvent, type MouseEvent, type ReactNode } from "react";
import { Button } from "@/components/button";
import { XCircleIcon, XIcon } from "@/components/icons";
import { FieldErrorWords } from "@/components/input";
import { byWorld, useDevice, useMaterial } from "@/motion";
import { inWords } from "@/motion/words";
import { FileDropDeviceBody, FileRowDeviceBody } from "@/worlds/device/file-drop";
import { FileDropFlatBody, FileRowFlatBody } from "@/worlds/flat/file-drop";
import { FileDropMatteBody, FileRowMatteBody, FileRowWhyMatteBody } from "@/worlds/matte/file-drop";
import { FileDropHeatBody, FileRowHeatBody } from "@/worlds/heat/file-drop";
import { FileDropRackBody, FileRowRackBody } from "@/worlds/rack/file-drop";

const MB = 1024 * 1024;

/** 2048 to "2.0 KB": the size in the units people read. */
function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < MB) return `${bytes < 10 * 1024 ? (bytes / 1024).toFixed(1) : Math.round(bytes / 1024)} KB`;
  return `${(bytes / MB).toFixed(1)} MB`;
}

/* A limit is read in a sentence, so a small whole number of megabytes is said in words. */
function limitWords(bytes: number): string {
  const mb = bytes / MB;
  if (Number.isInteger(mb) && mb >= 1 && mb <= 20) return `${inWords(mb)} ${mb === 1 ? "megabyte" : "megabytes"}`;
  if (mb >= 1024) return `${+(mb / 1024).toFixed(1)} GB`;
  if (mb >= 1) return `${+mb.toFixed(1)} MB`;
  return formatSize(bytes);
}

/** Does a file match one entry of an accept list: ".pdf", "image/*" or "image/png"? */
function matches(file: File, rule: string): boolean {
  const r = rule.trim().toLowerCase();
  if (r.startsWith(".")) return file.name.toLowerCase().endsWith(r);
  if (r.endsWith("/*")) return file.type.toLowerCase().startsWith(r.slice(0, -1));
  return file.type.toLowerCase() === r;
}

type Kind = { many: string; one: string };

const office = (app: string, ...rules: string[]) =>
  Object.fromEntries(rules.map((r) => [r, { many: `${app} files`, one: `${app === "Excel" ? "an" : "a"} ${app} file` }]));

const KINDS: Record<string, Kind> = {
  ".pdf": { many: "PDFs", one: "a PDF" },
  "application/pdf": { many: "PDFs", one: "a PDF" },
  "image/*": { many: "images", one: "an image" },
  "video/*": { many: "videos", one: "a video" },
  "audio/*": { many: "sound files", one: "a sound file" },
  ".csv": { many: "CSV files", one: "a CSV file" },
  "text/csv": { many: "CSV files", one: "a CSV file" },
  "image/svg+xml": { many: "SVG files", one: "an SVG file" },
  "text/plain": { many: "text files", one: "a text file" },
  ".txt": { many: "text files", one: "a text file" },
  "text/*": { many: "text files", one: "a text file" },
  ...office("Word", ".doc", ".docx", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
  ...office("Excel", ".xls", ".xlsx", "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
  ...office("PowerPoint", ".ppt", ".pptx", "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation"),
};

/* What any file is called, and one the well can't put a name to. */
const ANY: Kind = { many: "files", one: "a file" };

/* Any other entry is named by its extension or its subtype: ".zip" is "ZIP files". */
function kindOf(rule: string): Kind {
  const r = rule.trim().toLowerCase();
  const known = KINDS[r];
  if (known) return known;
  const name = (r.startsWith(".") ? r.slice(1) : (r.split("/")[1] ?? r).replace(/^x-/, "")).toUpperCase();
  if (!/^[A-Z0-9]+$/.test(name)) return ANY;
  /* "an MP4 file", "an SVG file", "a FLAC file": the article follows how the name is said, not only its first letter. */
  return { many: `${name} files`, one: `${/^([AEIOX]|MP|SVG|SRT|HTML|RTF|M4|STL)/.test(name) ? "an" : "a"} ${name} file` };
}

const joined = (words: string[]) => (words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} or ${words[words.length - 1]}`);

/** What the files are called, several and one: "PDFs or images", "a PDF or an image". */
function namesOf(accept: string[] | undefined): Kind {
  const kinds = [...new Map((accept ?? []).map((r) => [kindOf(r).many, kindOf(r)])).values()];
  if (!kinds.length || kinds.includes(ANY)) return ANY; // one type without a name, and a list of the others would be wrong
  return { many: joined(kinds.map((k) => k.many)), one: joined(kinds.map((k) => k.one)) };
}

/* A row's ×: a 24px box under a mouse and 44px on a coarse pointer, drawn when its row is reached for. */
const REACH =
  "relative grid size-6 shrink-0 cursor-pointer place-items-center rounded-control text-fg-muted opacity-0 hover:text-fg " +
  "matter-press group-hover/row:opacity-100 group-focus-within/row:opacity-100 in-[[data-material=rack]]:opacity-100 " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-0 focus-visible:outline-focus " +
  "pointer-coarse:-mr-2.5 pointer-coarse:size-11 pointer-coarse:opacity-100 forced-colors:opacity-100 " +
  /* Plain: always there to press, or it leaves a blank tail, and its sign ends where the row does. */
  "in-[[data-material=plain]]:opacity-100 in-[[data-material=plain]]:pointer-fine:-mr-1.5 in-[[data-material=plain]]:pointer-coarse:-mr-4";

/* The one row every list here is made of, before a world gives it its hairline. */
const ROW = "group/row grid min-h-11 grid-cols-[minmax(0,1fr)_auto] content-center items-center gap-x-3 gap-y-2 py-1.5";

/* ------------------------------------------------------------------ FileDrop */

export type FileDropProps = {
  /** What the files are for, as the area's name: "Supplier invoices". Screen readers hear it with the button. */
  label: string;
  /** The types it takes, as a file input's accept: [".pdf", "image/*"]. The sentence is written from it. Leave it out to take any file. */
  accept?: string[];
  /** The largest file it takes, in bytes. The line under the sentence says it. */
  maxSize?: number;
  /** Takes several files at once. Default true. */
  multiple?: boolean;
  /** Runs with the files that passed the checks, in the order they came. */
  onFiles: (files: File[]) => void;
  /** No drop, no picker and no tab stop. Say why, and when it opens again, beside it. */
  disabled?: boolean;
  /** Extra classes for the wrapper, such as a width. */
  className?: string;
  /** The id of the choose button, for a link from an error summary. */
  id?: string;
};

type Rejection = { key: string; name: string; reason: string };

/** A dashed well to drop files on or choose them from. It checks type and size, says what it can't take, and hands over the rest. */
export function FileDrop({ label, accept, maxSize, multiple = true, onFiles, disabled = false, className = "", id }: FileDropProps) {
  const { coarse } = useDevice();
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const sentenceId = useId();
  /* What was last taken in, for a body that shows it going. */
  const [taken, setTaken] = useState<FileDropBodyProps["taken"]>();
  const limitId = useId();
  const batch = useRef(0);
  const [over, setOver] = useState(0); // how many dragged items are over the well: enter and leave fire for children too
  const [turnedAway, setTurnedAway] = useState<Rejection[]>([]);
  const [said, setSaid] = useState<{ batch: number; words: string }>({ batch: 0, words: "" });
  const Well = byWorld(useMaterial(), { press: PressWell, flat: FileDropFlatBody, device: FileDropDeviceBody, rack: FileDropRackBody, heat: FileDropHeatBody, matte: FileDropMatteBody });
  const Row = byWorld(useMaterial(), { press: PressRow, flat: FileRowFlatBody, device: FileRowDeviceBody, rack: FileRowRackBody, heat: FileRowHeatBody, matte: FileRowMatteBody });

  const names = namesOf(accept);
  const each = maxSize === undefined ? "" : `Up to ${limitWords(maxSize)}${multiple ? " each" : ""}`;

  const take = (list: FileList | null) => {
    if (!list || disabled) return;
    const files = [...list].slice(0, multiple ? undefined : 1);
    const ok: File[] = [];
    const no: Rejection[] = [];
    batch.current += 1;
    for (const file of files) {
      const key = `${batch.current}-${no.length}`;
      if (accept?.length && !accept.some((r) => matches(file, r))) no.push({ key, name: file.name, reason: `${file.name} isn't ${names === ANY ? "a type this takes" : names.one}` });
      else if (maxSize !== undefined && file.size > maxSize) no.push({ key, name: file.name, reason: `${file.name} is over ${limitWords(maxSize)}` });
      else ok.push(file);
    }
    setTurnedAway(no);
    setSaid({ batch: batch.current, words: no.map((r) => r.reason).join(". ") });
    if (ok.length) {
      setTaken({ batch: batch.current, name: ok[0]!.name, count: ok.length });
      onFiles(ok);
    }
  };

  const dismiss = (key: string) => {
    setTurnedAway((all) => all.filter((r) => r.key !== key));
    setSaid((s) => ({ ...s, words: "" })); // taking words away is not announced
    button.current?.focus();
  };

  const dragging = over > 0 && !disabled;
  const drag = (e: DragEvent<HTMLDivElement>, step: number) => {
    if (disabled || !e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    setOver((n) => Math.max(0, n + step));
  };

  const area: ComponentProps<"div"> = {
    role: "group",
    "aria-label": label,
    onDragEnter: (e) => drag(e, 1),
    onDragLeave: (e) => drag(e, -1),
    onDragOver: (e) => {
      if (disabled || !e.dataTransfer.types.includes("Files")) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
    },
    onDrop: (e) => {
      if (disabled) return;
      e.preventDefault();
      setOver(0);
      take(e.dataTransfer.files);
    },
    /* A click anywhere chooses files too; the button is the keyboard's way in, so the well is no tab stop. */
    onClick: (e) => {
      if (!disabled && !(e.target as Element).closest("button")) input.current?.click();
    },
  };

  const choose = (words: string) => (
    <button
      ref={button}
      id={id}
      type="button"
      disabled={disabled}
      aria-describedby={[coarse ? "" : sentenceId, each ? limitId : ""].filter(Boolean).join(" ") || undefined}
      onClick={() => input.current?.click()}
      className={
        "matter-target relative inline-block cursor-pointer rounded-control font-title underline underline-offset-4 " +
        "decoration-[color-mix(in_oklab,var(--fg)_30%,transparent)] focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
        "pointer-coarse:min-h-11 disabled:cursor-not-allowed disabled:no-underline in-[[data-material=plain]]:rounded-pill in-[[data-material=plain]]:bg-canvas in-[[data-material=plain]]:px-3 in-[[data-material=plain]]:py-0.5"
      }
    >
      {words}
    </button>
  );

  return (
    <div className={"grid grid-cols-[minmax(0,1fr)] " + className}>
      <Well area={area} dragging={dragging} disabled={disabled} invalid={turnedAway.length > 0} taken={taken}>
        <p id={sentenceId} className={"text-body text-balance " + (disabled ? "text-fg-subtle" : "text-fg")}>
          {coarse ? (
            choose(`Choose ${multiple ? names.many : names.one}`)
          ) : (
            <>
              Drop {multiple ? names.many : names.one} here, or {choose(multiple ? "choose files" : "choose a file")}
            </>
          )}
        </p>
        {each && (
          <p id={limitId} className="text-small text-fg-subtle">
            {each}
          </p>
        )}
        <input
          ref={input}
          type="file"
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          multiple={multiple}
          accept={accept?.join(",")}
          disabled={disabled}
          onChange={(e) => {
            take(e.target.files);
            e.target.value = ""; // so choosing the same file again still counts
          }}
        />
      </Well>
      {/* Said once, as they arrive. A new batch is a new node, so the same reason twice is still said. */}
      <div role="alert" className="sr-only">
        <span key={said.batch}>{said.words}</span>
      </div>
      {turnedAway.length > 0 && (
        <ul aria-label={`${label}, not added`} className="grid grid-cols-[minmax(0,1fr)]">
          {turnedAway.map((r) => (
            <Row key={r.key} className={ROW}>
              {/* status-ok: field error */}
              <p className="flex min-w-0 items-start gap-2 text-small wrap-anywhere text-danger">
                <FieldErrorWords mark={<XCircleIcon size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-danger-mark" />}>{r.reason}</FieldErrorWords>
              </p>
              <button type="button" aria-label={`Dismiss ${r.name}`} onClick={() => dismiss(r.key)} className={REACH}>
                <XIcon size={12} aria-hidden="true" />
              </button>
            </Row>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * What the contract hands the well's body: the group's own attributes (`area`: its role, name, drag and drop handlers
 * and the click that chooses, to be kept whole) and what stands in it. The body adds its line, corner, fill and
 * data-body, and says `dragging` with a solid line as well as a fill.
 */
export type FileDropBodyProps = {
  area: ComponentProps<"div">;
  dragging: boolean;
  disabled: boolean;
  /** Something it was given could not be taken: a world with an error edge draws it. */
  invalid: boolean;
  /** The files last taken in: the first one's name and how many came, new for every batch. */
  taken?: { batch: number; name: string; count: number };
  children: ReactNode;
};

/* The well's room and layout, the same in every world. */
const WELL = "grid justify-items-center gap-1 px-4 py-6 text-center transition-colors duration-(--dur-instant) ease-matter ";

/* Press, the instrument: a dashed cut line at the surface radius; solid ink over a tray floor while a file is over it. */
function PressWell({ area, dragging, disabled, children }: FileDropBodyProps) {
  return (
    <div
      {...area}
      data-body="press"
      className={
        WELL +
        "rounded-surface -outline-offset-2 in-[[data-material=plain]]:outline-0 in-[[data-material=plain]]:py-9 " +
        (dragging
          ? "cursor-pointer bg-tray in-[[data-material=plain]]:bg-(--shape-held) outline-2 outline-solid outline-fg forced-colors:outline-[Highlight]"
          : "outline-1 outline-dashed in-[[data-material=plain]]:bg-(--shape) " + (disabled ? "cursor-not-allowed outline-line" : "cursor-pointer outline-line-control"))
      }
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ FileList and FileRow */

/** What the contract hands a row's body: what stands in the row. The body adds its hairline and data-body. */
export type FileRowBodyProps = {
  className: string;
  /** Where the file is, for a world that marks it. A row for a file turned away has none. */
  state?: "uploading" | "done" | "failed";
  children: ReactNode;
};

/* Why the upload failed: the danger mark and the reason. */
function PressWhy({ children }: { children: ReactNode }) {
  return (
    <p className="col-span-2 flex min-w-0 items-start gap-2 text-small text-fg">
      <XCircleIcon size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-danger-mark" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}

/* Press: a row on the cut line. */
function PressRow({ className, children }: FileRowBodyProps) {
  return (
    <li data-body="press" className={className + " border-b border-line"}>
      {children}
    </li>
  );
}

/** The files that were added, one row each. Name it, so a screen reader knows whose files these are. */
export function FileList({
  label,
  children,
  className = "",
}: {
  /** Whose files these are: "Invoices added". */
  label: string;
  /** The FileRows. */
  children: ReactNode;
  /** Extra classes for the list. */
  className?: string;
}) {
  /* Retry and the × leave with the press, and a retried file may come back as a new row. The row now in that place takes
     the focus, or the last one, and the list itself once it is empty. */
  const keepFocus = (e: MouseEvent<HTMLUListElement>) => {
    const list = e.currentTarget;
    const pressed = (e.target as Element).closest("button");
    const at = [...list.children].findIndex((row) => row.contains(pressed));
    if (!pressed || at < 0) return;
    requestAnimationFrame(() => {
      if (pressed.isConnected || document.activeElement !== document.body) return;
      const next = (list.children[Math.min(at, list.children.length - 1)] ?? list) as HTMLElement;
      next.tabIndex = -1;
      next.focus({ preventScroll: true });
    });
  };
  return (
    <ul
      aria-label={label}
      onClickCapture={keepFocus}
      className={
        "grid grid-cols-[minmax(0,1fr)] focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus " +
        "*:focus-visible:outline-(length:--focus-width) *:focus-visible:outline-offset-(--focus-gap) *:focus-visible:outline-focus " +
        className
      }
    >
      {children}
    </ul>
  );
}

export type FileRowProps = {
  /** The file: its name, and its size in bytes when you know it. A browser's File fits. */
  file: { name: string; size?: number };
  /** How far the upload is, 0 to 100. Leave it out once the file is in. */
  progress?: number;
  /** Why the upload failed, said in the row beside the danger mark. */
  error?: ReactNode;
  /** Offers Retry on a failed row. */
  onRetry?: () => void;
  /** Offers the ×, which says Cancel while the file uploads and Remove after. */
  onRemove?: () => void;
};

/** One file in a FileList: its name and size, a thin line while it uploads, why it failed, Retry and the ×. */
export function FileRow({ file, progress, error, onRetry, onRemove }: FileRowProps) {
  const Row = byWorld(useMaterial(), { press: PressRow, flat: FileRowFlatBody, device: FileRowDeviceBody, rack: FileRowRackBody, heat: FileRowHeatBody, matte: FileRowMatteBody });
  const Why = byWorld(useMaterial(), { press: PressWhy, matte: FileRowWhyMatteBody });
  const { name, size } = file;
  const uploading = progress !== undefined && progress < 100 && !error;
  const percent = Math.round(Math.max(0, Math.min(100, progress ?? 0)));
  return (
    <Row className={ROW} state={error ? "failed" : uploading ? "uploading" : "done"}>
      <p className="flex min-w-0 items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-small text-fg" title={name}>
          {name}
        </span>
        {size !== undefined && <span className="shrink-0 text-caption font-normal tabular-nums text-fg-subtle">{formatSize(size)}</span>}
      </p>
      <span className="flex items-center gap-2 justify-self-end">
        {error && onRetry && (
          <Button size="sm" variant="ghost" aria-label={`Retry ${name}`} onClick={onRetry}>
            Retry
          </Button>
        )}
        {onRemove ? (
          <button type="button" aria-label={`${uploading ? "Cancel" : "Remove"} ${name}`} onClick={onRemove} className={REACH}>
            <XIcon size={12} aria-hidden="true" />
          </button>
        ) : (
          /* Its room is kept, so sizes line up down the list. */
          <span aria-hidden="true" className="w-6 in-[[data-material=plain]]:w-4.5" />
        )}
      </span>
      {uploading && (
        <div
          role="progressbar"
          aria-label={`Uploading ${name}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-valuetext={`${percent}%`}
          className="col-span-2 h-[3px] overflow-hidden rounded-control bg-slot forced-colors:border"
        >
          {/* Only a transform changes as the value grows. */}
          <div
            data-line=""
            className="h-full w-full origin-left bg-data-blue transition-[transform] duration-(--dur-instant) ease-matter forced-colors:bg-[CanvasText]"
            style={{ transform: `scaleX(${percent / 100})` }}
          />
        </div>
      )}
      {error && <Why>{error}</Why>}
      <span role="status" className="sr-only">
        {error ? `Uploading ${name}: failed.` : progress !== undefined && progress >= 100 ? `Uploading ${name}: done.` : ""}
      </span>
    </Row>
  );
}
