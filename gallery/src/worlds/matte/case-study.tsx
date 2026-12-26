/**
 * Case study, the Matte body: the work first.
 *
 * - The first picture is large, edge to edge inside a 16px margin (12px on a phone).
 * - Then the title at left and two lines at right, and the other pictures on an uneven grid: a wide one beside a narrow
 *   one, turning about each row. A picture left over takes the row.
 * - The story, the facts and the next project follow, in plain type on the page.
 *
 * Every picture opens the lightbox on itself and it runs through them all in order. The words and pictures are the
 * block's (blocks/case-study.tsx).
 */
import { NEXT, PAIRED, PROJECT, type CaseStudyProps, type Photo } from "@/blocks/case-study";
import { useId, useRef, useState, type ReactNode } from "react";
import { Heading } from "@/components/framed";
import { Lightbox } from "@/components/lightbox";
import { Media } from "@/components/media";

const link =
  "inline-flex min-h-11 items-center rounded-control text-body text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";
const column = "mx-auto w-full max-w-[76rem] px-3 @min-[40rem]:px-10";

/* The frame inside Media's button takes the shape asked for here, whatever the picture's own. */
const HERO_SHAPE = "[&>span]:aspect-[11/12] @min-[40rem]:[&>span]:aspect-[47/20]";
const WIDE = "[&>span]:aspect-[7/5] @min-[40rem]:[&>span]:aspect-[1.86]";
const NARROW = "[&>span]:aspect-[7/8] @min-[40rem]:[&>span]:aspect-[1.1625]";
const ALONE = "[&>span]:aspect-[7/5] @min-[40rem]:[&>span]:aspect-[21/9]";

/** A labelled part of the story: the label at left from a tablet up, the text at a reading measure. */
function Part({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="grid gap-2 @min-[48rem]:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @min-[48rem]:gap-16">
      <Heading level={2} id={id} className="text-body font-title text-fg">
        {title}
      </Heading>
      <div className="grid max-w-(--measure) gap-4 text-body text-fg-muted">{children}</div>
    </section>
  );
}

export function CaseStudyMatteBody({ pictures = PAIRED }: CaseStudyProps) {
  const [open, setOpen] = useState<number | null>(null);
  const workId = useId();
  const page = useRef<HTMLElement>(null);
  const [hero, ...rest] = pictures;
  const rows: Photo[][] = [];
  for (let i = 0; i < rest.length; i += 2) rows.push(rest.slice(i, i + 2));
  const client = PROJECT.facts.find((f) => f.label === "Client");

  const shot = (image: Photo, index: number, shape: string, sizes: string, priority = false) => (
    <Media key={image.id} src={image.src} srcSet={image.srcSet} sizes={sizes} alt={image.alt} priority={priority} onOpen={() => setOpen(index)} className={"matter-press matter-press-wide " + shape} />
  );

  return (
    <article ref={page} data-body="matte" className="@container grid w-full min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-10 p-3 @min-[40rem]:p-4">
      {hero && shot(hero, 0, HERO_SHAPE, "(min-width: 40rem) 100vw, 195vw", true)}

      <header className={column + " grid gap-5 @min-[48rem]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] @min-[48rem]:items-end @min-[48rem]:gap-16 @min-[48rem]:py-2"}>
        <Heading level={1} className="text-figure-lg text-[length:min(2.5rem,13cqi)]! leading-[1.05]! text-fg [overflow-wrap:anywhere] @min-[40rem]:text-[length:3.5rem]!">
          {PROJECT.name}
        </Heading>
        <p className="text-body text-fg-muted">
          <span className="text-fg">{PROJECT.line}</span>
          {client && ` Built for ${client.value}.`}
        </p>
      </header>

      {rows.length > 0 && (
        <section aria-labelledby={workId} className="grid gap-3 @min-[40rem]:gap-4">
          <Heading level={2} id={workId} className="sr-only">
            The work
          </Heading>
          {rows.map((row, r) => {
            const first = 1 + r * 2;
            if (row.length === 1) return shot(row[0]!, first, ALONE, "100vw");
            /* The wide one is first on even rows and second on odd ones. */
            const turned = r % 2 === 1;
            return (
              <div key={row[0]!.id} className={"grid grid-cols-[minmax(0,1fr)] gap-3 @min-[40rem]:gap-4 " + (turned ? "@min-[40rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]" : "@min-[40rem]:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]")}>
                {row.map((image, i) => {
                  const wide = (i === 0) !== turned;
                  return shot(image, first + i, wide ? WIDE : NARROW, wide ? "(min-width: 40rem) 62vw, 100vw" : "(min-width: 40rem) 38vw, 100vw");
                })}
              </div>
            );
          })}
        </section>
      )}

      <div className={column + " grid gap-10 pt-4 pb-8"}>
        <Part title="The brief">
          <p>
            Ines paints long series of one place, often over a year. Her old site showed them as a wall of thumbnails, so
            nobody saw a series in order and nobody saw a frame at size.
          </p>
          <p>She wanted the work first, in the order she made it, and a site she could update herself between paintings.</p>
        </Part>
        <Part title="The grid">
          <p>
            One column on a phone and two from a tablet up, with every crop set by hand, so a horizon never lands under a
            caption. The frames keep their shape while they load, so the page never jumps as you read.
          </p>
        </Part>
        <dl className="grid grid-cols-[repeat(auto-fill,minmax(min(10rem,100%),1fr))] gap-x-8 gap-y-6">
          {PROJECT.facts
            .filter((f) => f !== client)
            .map((fact) => (
              <div key={fact.label} className="grid content-start gap-1">
                <dt className="text-small text-fg-muted">{fact.label}</dt>
                <dd className="text-body text-fg">{fact.value}</dd>
              </div>
            ))}
        </dl>
        <nav aria-label="More work" className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-t border-line pt-8">
          <div className="grid min-w-0 gap-1">
            <p className="text-small text-fg-muted">Next</p>
            <a href={NEXT.href} className={link + " justify-self-start"}>
              {NEXT.name}
            </a>
            <p className="text-small text-fg-muted">{NEXT.note}</p>
          </div>
          {PROJECT.trail[0] && (
            <a href={PROJECT.trail[0].href} className={link}>
              All work
            </a>
          )}
        </nav>
      </div>

      <Lightbox
        label={PROJECT.name}
        items={pictures}
        index={open}
        onIndexChange={setOpen}
        /* The pictures' buttons are in page order, the same as the lightbox's. */
        returnFocus={(i) => page.current?.querySelectorAll<HTMLElement>("[aria-haspopup=dialog]")[i]}
      />
    </article>
  );
}
