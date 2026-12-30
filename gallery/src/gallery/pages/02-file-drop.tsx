import { useEffect, useRef, useState } from "react";
import { FileDrop, FileList, FileRow } from "@/components/file-drop";
import { Page, Stage, TryIt, type PageDocs, type PageMeta } from "../kit";

export const meta: PageMeta = {
  id: "file-drop",
  title: "File drop",
  lede: "A sentence in a dashed well. Drop files in, or choose them.",
  ledeByWorld: { matte: "A sentence in a white well. Drop files in, or choose them.", device: "A sentence over a slot. Drop files in, or choose them." },
  order: 2.05,
  group: "Inputs",
  verbs: ["drag", "press"],
  summary:
    "A dashed well with one sentence that says what to do, written from the types it takes: \"Drop PDFs here, or choose files\". With a file over it the line turns solid ink. A file it can't take says why on its own row, and the files that got in land as rows: name, size, a thin line while they upload, and a × when reached for.",
  summaryByWorld: {
    device:
      "One sentence over a slot, written from the types it takes: \"Drop PDFs here, or choose files\". With a file near, the slot opens and a light comes on, and what you give it goes down into it. A file it can't take says why on its own row, and the files that got in land as rows: name, size, a thin line while they upload, and a × when reached for.",
    matte:
      "A white well with one sentence that says what to do, written from the types it takes: \"Drop PDFs here, or choose files\". With a file over it the edge turns to thick ink. A file it can't take says why on its own row, and the files that got in land as rows: a mark, the name, the size, a thin line while they upload, and a × when reached for.",
  },
  tiers: ["instant"],
};

export const docs: PageDocs = {
  components: ["file-drop"],
  exports: ["FileDrop", "FileList", "FileRow"],
  usage: `import { useState } from "react";
import { FileDrop, FileList, FileRow } from "@/components/file-drop";

const [files, setFiles] = useState<File[]>([]);

// The sentence comes from accept, the grey line from maxSize.
<FileDrop
  label="Supplier invoices"
  accept={[".pdf"]}
  maxSize={10 * 1024 * 1024}
  onFiles={(added) => setFiles((all) => [...all, ...added])}
/>

// Your app uploads. A row draws the progress, error and onRetry you give it.
<FileList label="Invoices added">
  {files.map((file) => (
    <FileRow key={file.name} file={file} onRemove={() => setFiles((all) => all.filter((f) => f !== file))} />
  ))}
</FileList>`,
  use: [
    "Adding files to something: a month's invoices, a brief to a project, a CSV to import.",
    "People already have the files open in another window, so dragging them in is quicker than finding them again.",
  ],
  skip: [
    "Attaching a file to a message to an agent. The Composer has its own attach button and file chips.",
    "Changing one picture, such as an avatar. A button that opens the picker is enough.",
  ],
  keyboard: [
    [["Tab"], "Moves to \"choose files\", then to each row's × and Retry. The well itself is not a tab stop."],
    [["Enter", "Space"], "On \"choose files\": opens the file picker. On ×: dismisses, cancels or removes."],
  ],
  a11y: [
    "\"choose files\" is a real button, described by the sentence and the size limit, so both are heard before the picker opens. Dragging is never the only way.",
    "The well is a group named by the label. A click anywhere in it opens the picker too, for the pointer's convenience.",
    "A file it can't take is announced once, by name, with the reason. Its row has \"Dismiss <file>\", and focus then goes back to the choose button.",
    "A row's line is a progressbar named \"Uploading <file>\" with the percent as its value. Retry and the × are named for their file; the × says Cancel while the file uploads and Remove after.",
    "On a touch screen nothing is dragged in, so the sentence is the button alone, 44px tall, and every × shows.",
  ],
};

type Upload = { id: string; file: { name: string; size: number }; progress?: number; error?: string };

/** A pretend upload, standing in for your app's: each file climbs at its own pace, and the third one added stops partway. */
function useUploads(start: Upload[], stopped: string) {
  const [uploads, setUploads] = useState<Upload[]>(start);
  const next = useRef(0);
  const running = uploads.some((u) => u.progress !== undefined && !u.error);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setUploads((all) =>
        all.map((u) => {
          if (u.progress === undefined || u.error) return u;
          const at = Math.min(100, u.progress + 6 + (u.file.name.length % 5) * 3);
          if (u.id === "added-3" && at >= 40) return { ...u, progress: 40, error: `${stopped} at 40%.` };
          return { ...u, progress: at >= 100 ? undefined : at };
        }),
      );
    }, 300);
    return () => window.clearInterval(timer);
  }, [running, stopped]);
  return {
    uploads,
    add: (files: File[]) => setUploads((all) => [...all, ...files.map((file) => ({ id: `added-${++next.current}`, file, progress: 0 }))]),
    retry: (id: string) => setUploads((all) => all.map((u) => (u.id === id ? { ...u, id: `${id}-again`, progress: 0, error: undefined } : u))),
    remove: (id: string) => setUploads((all) => all.filter((u) => u.id !== id)),
  };
}

/* ---------- a month's invoices ---------- */

const INVOICES: Upload[] = [
  { id: "march", file: { name: "March invoices.pdf", size: 2_516_582 } },
  { id: "kiln", file: { name: "Kiln repair, Haldis.pdf", size: 6_291_456 }, progress: 64, error: "The connection dropped at 64%." },
];

function InvoicesDemo() {
  const { uploads, add, retry, remove } = useUploads(INVOICES, "The connection dropped");
  return (
    <div className="grid w-full max-w-md gap-2">
      <FileDrop label="Supplier invoices" accept={[".pdf"]} maxSize={10 * 1024 * 1024} onFiles={add} />
      {uploads.length > 0 && (
        <FileList label="Invoices added">
          {uploads.map((u) => (
            <FileRow key={u.id} file={u.file} progress={u.progress} error={u.error} onRetry={() => retry(u.id)} onRemove={() => remove(u.id)} />
          ))}
        </FileList>
      )}
    </div>
  );
}

function OneFileDemo() {
  const [cover, setCover] = useState<File | null>(null);
  return (
    <div className="grid w-full max-w-md gap-8">
      <div className="grid gap-2">
        <FileDrop label="Cover image" multiple={false} accept={["image/*"]} maxSize={25 * 1024 * 1024} onFiles={([file]) => setCover(file ?? null)} />
        {cover && (
          <FileList label="Cover image chosen">
            <FileRow file={cover} onRemove={() => setCover(null)} />
          </FileList>
        )}
      </div>
      <div className="grid gap-2">
        <FileDrop label="Payroll export" disabled accept={[".csv"]} onFiles={() => {}} />
        <p className="text-small text-fg-muted">Payroll is locked until the books for March are closed.</p>
      </div>
    </div>
  );
}

/* ---------- Device's own (plans/024, phase 3): sending takes from a computer to the recorder's card ---------- */

const TAKES: Upload[] = [
  { id: "take_03", file: { name: "take_03.wav", size: 182_452_224 } },
  { id: "take_04", file: { name: "take_04.wav", size: 241_172_480 }, progress: 64, error: "The cable came out at 64%." },
];

function CopyTakesDemo() {
  const { uploads, add, retry, remove } = useUploads(TAKES, "The cable came out");
  return (
    <div className="grid w-full max-w-md gap-2">
      <FileDrop label="Takes for card A" accept={[".wav", ".flac"]} maxSize={2 * 1024 * 1024 * 1024} onFiles={add} />
      {uploads.length > 0 && (
        <FileList label="Takes on card A">
          {uploads.map((u) => (
            <FileRow key={u.id} file={u.file} progress={u.progress} error={u.error} onRetry={() => retry(u.id)} onRemove={() => remove(u.id)} />
          ))}
        </FileList>
      )}
    </div>
  );
}

export default function FileDropPage() {
  return (
    <Page meta={meta} docs={docs}>
      <Stage
        title="Send this month's invoices"
        tier="instant"
        code="InvoicesDemo"
        caption={"Drag files over the well and its line turns solid. Drop them, or press \"choose files\". A file that isn't a PDF, or is over ten megabytes, gets its own row with the reason. Each one that gets in uploads under its row; the third you add stops partway and offers Retry."}
        byWorld={{
          matte: {
            demo: <InvoicesDemo />,
            caption: "Drag files over the well and its edge turns to thick ink. Drop them, or press \"choose files\". A file that isn't a PDF, or is over ten megabytes, gets its own row with the reason. Each one that gets in uploads under its row; the third you add stops partway and offers Retry.",
          },
          device: {
            demo: <CopyTakesDemo />,
            title: "Copy takes to the card",
            code: "CopyTakesDemo",
            caption: "The recorder, mounted on a computer, takes WAV and FLAC files onto its card. Drop takes on the slot, or press \"choose files\". A file of another type, or over 2 GB, gets its own row with the reason.",
          },
        }}
      >
        <InvoicesDemo />
      </Stage>

      <Stage
        title="One file, and disabled"
        tier="instant"
        code="OneFileDemo"
        caption={"Set to take one file, the well says so, and choosing again replaces the file. Disabled has no drop and no tab stop; say beside it when it opens again."}
      >
        <OneFileDemo />
      </Stage>

      <TryIt lead={false} of="FileDrop" component={FileDrop} props={{ label: "Supplier invoices", accept: [".pdf"], maxSize: 10 * 1024 * 1024, onFiles: () => {}, className: "w-full max-w-md" }} controls={["multiple", "disabled"]} />
    </Page>
  );
}
