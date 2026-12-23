/**
 * Lint fixture (not compiled, not shipped): a gallery component with the plain token names that
 * breaks the rules. `node scripts/lint-matter.mjs --self-test` lints it in gallery mode. Every line
 * that ends in `// expect: <rule>` must fail exactly that rule, and no other line may fail. A line
 * that ends in `// warn: <rule>` must warn exactly that rule, and no other line may warn.
 */
import { motion } from "motion/react";
import { Button } from "@/components/button";

/* Touch targets: a constant that holds its own positioning, and one joined from elsewhere, both pass. */
const TARGET_ROW = "matter-target relative flex h-control-sm";
const POSITION = "relative";

export function ProjectCard({ open }: { open: boolean }) {
  return (
    <div className="grid gap-4 rounded-surface bg-surface-1 p-4 shadow-float">
      <h3
        className="text-h4 font-bold text-fg" // expect: weight
      />
      <span className="text-warning" /> {/* expect: color */}
      <span className="border-l-2 border-fg" /> {/* expect: other */}
      <span className="border-s-[3px] border-line" /> {/* expect: other */}
      <span className="border-l border-line" />
      <span className="border-l-[1px] border-line" />
      <span className="border-l-[length:3px] border-fg" /> {/* expect: other */}
      <span className="border-r-2 border-fg" /> {/* expect: other */}
      <span className="border-e-4 border-fg" /> {/* expect: other */}
      <span className="relative before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-fg" /> {/* expect: other */}
      <span className="relative before:absolute before:size-1 before:w-1 before:rounded-pill" />
      <span data-rail="inset 3px 0 0 var(--fg)" /> {/* expect: other */}
      <span style={{ borderLeft: "3px solid var(--fg)" }} /> {/* expect: other */}
      <span className="hover:text-warning" /> {/* expect: color */}
      <span className="text-success" /> {/* expect: color */}
      <span className="text-danger" /> {/* expect: color */}
      <span className="text-success-mark" />
      {/* status-ok: diff count */}
      <span className="text-success">+12</span>
      <p id={noteId} className={error ? "text-danger" : "text-fg-subtle"} />
      <span className="rounded-control bg-surface-2 p-2" /> {/* expect: radius */}
      <span className="rounded-well bg-surface-2 p-2" />
      <span className="rounded-panel bg-block p-2 text-warning-mark" />
      <span className="rounded-control bg-surface-3 p-2" />
      <h3
        className="text-h4 text-fg"
        style={{ fontWeight: 700 }} // expect: weight
      />
      <h3
        className="text-body text-fg font-[500]" // expect: weight
      />
      <p
        className="text-caption text-fg-subtle"
        style={{ fontWeight: 300 }} // expect: weight
      />
      <h3 className="text-body text-fg font-title" style={{ fontWeight: 500 }} />
      <span className="text-caption text-fg-subtle font-label" /> {/* expect: weight */}
      <span className="text-figure font-label" style={{ fontWeight: 600 }} />
      <span className="font-mono text-caption font-normal text-fg-subtle" />
      <div
        className="rounded-md bg-surface-2" // expect: radius
      />
      <div
        className="rounded-full bg-surface-2" // expect: radius
      />
      <div
        className="rounded bg-surface-2" // expect: radius
      />
      <div
        style={{ borderRadius: 8 }} // expect: radius
      />
      <div className="rounded-[min(var(--radius-control),calc(var(--control-md)/2))] bg-surface-2" />
      <div className="rounded-[calc(var(--radius-surface)-4px)] bg-surface-2" />
      <div className="rounded-[calc(var(--radius-surface)-8px)] bg-surface-2" />
      <div
        className="rounded-[calc(var(--radius-surface)-3px)] bg-surface-2" // expect: radius
      />
      <div
        className="rounded-[calc(var(--radius-pill)-4px)] bg-surface-2" // expect: radius
      />
      {/* Device's em radii (R9's exception) are Device's alone: outside a Device body or its variant they fail. */}
      <div
        className="rounded-key bg-surface-2" // expect: radius
      />
      <div
        className="hover:rounded-plate bg-surface-2" // expect: radius
      />
      <div className="in-[[data-material=device]]:rounded-well bg-surface-2" />
      <div
        className="rounded-[min(var(--radius-control),12px)] bg-surface-2" // expect: radius
      />
      <div
        className="shadow-md" // expect: shadow
      />
      <div
        className="shadow-[0_4px_12px_var(--line)]" // expect: shadow
      />
      <div
        className="inset-shadow-[0_2px_4px_var(--line)]" // expect: shadow
      />
      <div
        className="transition-all duration-(--dur-instant) ease-matter" // expect: motion
      />
      <div
        className="transition-colors duration-300" // expect: motion
      />
      <div
        className="transition-colors duration-(--dur-instant) ease-responsive" // expect: motion
      />
      <div
        className="transition-transform duration-(--dur-responsive) ease-matter" // expect: motion
      />
      <div
        className="transition-colors duration-(--dur-instant) ease-in" // expect: motion
      />
      <div
        className="animate-pulse" // expect: motion
      />
      <div
        className="animate-spin" // expect: motion
      />
      <motion.div
        transition={{ type: "spring" }} // expect: motion
      />
      <motion.div
        animate={{ stiffness: 300 }} // expect: motion
      />
      <motion.div
        animate={{ width: open ? 200 : 0 }} // expect: motion
      />
      <div
        className="bg-[#fafbfc]" // expect: color
      />
      <a
        className="text-accent underline" // expect: color
      />
      <span
        className="text-data-amber" // expect: color
      />
      <div
        style={{ color: "#fff" }} // expect: color
      />
      <div
        style={{ background: "rgb(0, 0, 0)" }} // expect: color
      />
      <div
        style={{ background: "oklch(0.7 0.1 200)" }} // expect: color
      />
      <div className="rounded-surface rounded-t-surface rounded-none rounded-control rounded-pill shadow-float shadow-glow shadow-[0_0_0_1px_var(--line)]" />
      <div className="transition-[background-color] duration-(--dur-instant) ease-matter font-normal bg-surface-2 text-fg-muted" />
      <div className="transition-transform duration-(--dur-responsive) ease-responsive" />
      <div className="transition-transform duration-(--dur-exit-expressive) ease-matter" />
      <p
        className="uppercase text-caption" // warn: type
      />
      <p
        className="tracking-wide text-caption" // warn: type
      />
      <p
        className="text-[13px]" // warn: type
      />
      <div
        onMouseEnter={() => undefined} // warn: other
      />
      {/* Touch targets: a matter-target needs a positioning class in its own class list. */}
      <a href="#a" className="matter-target inline-flex h-control-sm" /> {/* expect: other */}
      <button
        type="button"
        className={
          "matter-target inline-flex h-control-sm " + // expect: other
          "text-small text-fg-muted"
        }
      />
      <a href="#b" className="matter-target relative inline-flex h-control-sm" />
      <button
        type="button"
        className={
          "matter-target inline-flex h-control-sm " +
          "text-small text-fg-muted absolute"
        }
      />
      <a href="#c" className={TARGET_ROW + " justify-between"} />
      <a href="#d" className={"matter-target " + POSITION} />
      <a href="#e" className="matter-target sm:relative" /> {/* expect: other */}
      {/* outline-none hides the ring drawn under focus-visible: in the same list. */}
      <input className="outline-none focus-visible:outline-(length:--focus-width) focus-visible:outline-focus" /> {/* expect: other */}
      <input className="outline-none" />
      <button type="button" className="focus-visible:outline-(length:--focus-width) focus-visible:outline-focus">Go</button>
      {/* Flat has no dots: outside a Flat part only what sits behind Flat's variant is judged. */}
      <span className="size-2 rounded-pill bg-success" />
      <span className="before:size-2 before:rounded-pill in-[[data-material=device]]:size-1.5 in-[[data-material=device]]:rounded-pill" />
      <span className="in-[[data-material=flat]]:before:size-2 in-[[data-material=flat]]:before:rounded-pill" /> {/* expect: other */}
      <Button size="lg">Open</Button>
      <table className="[&_tbody_tr:hover>td]:bg-surface-1" /> {/* expect: other */}
      <table className="[@media(hover:hover)_and_(pointer:fine)]:[&_tbody_tr:hover>td]:bg-surface-1 hover:bg-surface-1 in-[[data-material=flat]]:hover:bg-surface-2" />
    </div>
  );
}
