/**
 * A tile of the home wall: one real part, small enough to stand whole, with its name linking to its page. It is apart
 * from the showcase's WallTile so the home page does not load what that one saves and compares.
 *
 * - Every tile has the same least height, which holds its part in every world, so changing world changes only the
 *   material. A part that needs more (larger text) makes its row taller and is never cut off.
 * - The part is held still until a pointer, a press or focus reaches it, and nothing runs by itself. Far off screen its
 *   effects are torn down (Activity) and its state kept.
 */
import { Activity, Suspense, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/button";
import { Progress } from "@/components/progress";
import { Segmented } from "@/components/segmented";
import { Switch } from "@/components/switch";
import { StillMotion } from "@/motion";
import { DEVICE_PLATE, PreviewContext, WorldContext } from "./kit";
import type { PageEntry } from "./registry";

/* Where a page's own demo is more than a tile holds, or shows nothing at rest, the wall draws the part itself. */
const OWN: Record<string, ReactNode> = {
  button: (
    <div className="flex flex-wrap justify-center gap-3">
      <Button variant="primary">Save changes</Button>
      <Button>Preview</Button>
    </div>
  ),
  switch: (
    <div className="grid w-full max-w-64 gap-2">
      <Switch label="Alerts" defaultChecked />
      <Switch label="Digest" />
    </div>
  ),
  segmented: (
    <Segmented
      label="Range"
      defaultValue="week"
      options={[
        { value: "day", label: "Day" },
        { value: "week", label: "Week" },
        { value: "month", label: "Month" },
      ]}
    />
  ),
  progress: <Progress label="Uploading brief.pdf" value={3.2} max={8} format={(v, max) => `${v} of ${max} MB`} className="w-full max-w-64" />,
};

/** Whether the element is within half a screen of the viewport, now, and the height it had as it last left. */
function useOnScreen(ref: React.RefObject<HTMLElement | null>): [boolean, number] {
  const [on, setOn] = useState(false);
  const [held, setHeld] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const next = entries.at(-1)!.isIntersecting;
        /* A tile that had grown keeps its height while its part is hidden, so nothing below it moves. */
        if (!next) setHeld(el.offsetHeight);
        setOn(next);
      },
      { rootMargin: "50% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return [on, held];
}

export function HomeTile({ page, href }: { page: PageEntry; href: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, held] = useOnScreen(ref);
  const [mounted, setMounted] = useState(false);
  const [awake, setAwake] = useState(false);
  const world = useContext(WorldContext);
  useEffect(() => {
    if (on) setMounted(true);
  }, [on]);
  const depth = world === "flat";
  /* Matte's parts are drawn for paper: on its pale ground their tracks and fields disappear. */
  const ground =
    world === "device" ? DEVICE_PLATE : depth ? "flat-stage" : world === "matte" ? "rounded-surface bg-surface-1 shadow-(--block-lift)" : "rounded-surface bg-well";
  /* The side margin gives way to large text (16px, 8px at 200%), so a row that cannot wrap still fits a phone. */
  const room = "px-[clamp(8px,24px-0.5rem,16px)] py-4 ";
  return (
    <div data-tile={page.id} className="grid min-w-0 grid-rows-[1fr_auto] gap-1">
      <div
        ref={ref}
        data-tile-stage=""
        data-part={world === "device" ? "plate" : depth ? "ground" : undefined}
        data-flat-study={depth ? page.id : undefined}
        onPointerEnter={(e) => e.pointerType !== "touch" && setAwake(true)}
        onPointerDown={() => setAwake(true)}
        onFocus={() => setAwake(true)}
        style={!on && held ? { minHeight: held } : undefined}
        className={"@container grid min-h-60 min-w-0 place-items-center " + room + ground}
      >
        {mounted && (
          <Activity mode={on ? "visible" : "hidden"}>
            <StillMotion active={!awake}>
              <div data-tile-part="" className="grid w-full min-w-0 place-items-center [&>*]:min-w-0 [&>*]:max-w-[min(100%,20rem)]">
                {OWN[page.id] ?? (
                  <PreviewContext.Provider value="tile">
                    <Suspense fallback={null}>
                      <page.Component />
                    </Suspense>
                  </PreviewContext.Provider>
                )}
              </div>
            </StillMotion>
          </Activity>
        )}
      </div>
      <h2 className="flex min-w-0 px-2 text-small font-normal">
        <a
          href={href}
          className="matter-target relative flex h-8 items-center rounded-control text-fg-muted select-none [-webkit-tap-highlight-color:transparent] hover:text-fg hover:underline underline-offset-4 focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus pointer-coarse:h-11"
        >
          {page.title}
        </a>
      </h2>
    </div>
  );
}
