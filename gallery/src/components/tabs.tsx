/**
 * Tabs: one row of words over one panel, on Radix Tabs (roles, arrow keys, Home and End come from Radix; everything
 * visual is ours). The anatomy is in taste/anatomies.md, Tabs.
 *
 * - One part, four props: `tabs` (each a `value`, a `label` and its `panel`), `value`, `onValueChange` and `label`, the
 *   row's name. There is one look: the open tab in ink with a 2px rule under it, the others grey words, and no box
 *   around the panel. A view switch is the Segmented part's job, not a variant here.
 * - Labels sit at the title weight (R8) and never change weight or size. Only the color changes (fg-subtle to fg), on the
 *   instant tier.
 * - Arrow keys move and the panel follows. When the tabs do not fit, the row scrolls; there is no More menu. Past six
 *   tabs the row is a Select instead, with the panel under it.
 * - The indicator slides between tabs with Motion layoutId on the responsive tier. It moves through transform, so it is
 *   allowed.
 * - Panels crossfade. The incoming panel fades in and travels travel/2 from the side of the tab that was just chosen
 *   (right if the new tab sits to the right of the old one, left if it sits to the left). The outgoing panel leaves with
 *   useExit and drifts travel/4 the other way. It is taken out of the flow while it leaves (popLayout), so the two never
 *   stack and the page below does not jump. Give panels a shared min-height to keep it still when their content differs.
 * - Fun mode (motion/fun.tsx, a trial, off unless a <FunMode> is on): the chosen face (Press's raised tab, Flat's rule)
 *   glides on fun mode's glide spring instead of the responsive one. It rests exactly as it does without fun mode.
 *   Reduced motion turns it off.
 * - Bodies (proposals/worlds.md): this file keeps the contract (value, the roles, the roving focus and arrow keys, which
 *   Radix supplies) and Press's body. It resolves each piece into TabsListBodyProps and TabsTriggerBodyProps and picks a
 *   body by the material on <html> (byWorld, useMaterial).
 *   - Press, the instrument: folder tabs cut from the top edge of a plate. The panel is the plate (--block, --plate-lift),
 *     the chosen tab stands forward in the plate's own face, lit on its top edge and open at its foot, so it and the panel
 *     are one lit surface; the others sit lower in --tray, seated, a shade darker. A tab under the hand sinks
 *     --press-depth (--block-press).
 *   - Flat's grey words over one 2px rule is worlds/flat/tabs.tsx; Device's engraved legends with a lamp under the current
 *     one is worlds/device/tabs.tsx. Only Press's and Flat's faces glide.
 *   - Rack's square keys (worlds/rack/tabs.tsx): a strip of outlined keys over a rule, the chosen key lit in the ink;
 *     nothing glides.
 * - Touch: there is no hover, so on a coarse pointer a tab that is held down fills and takes the --fg text (PRESS, color
 *   only, instant tier). The box never moves, and the OS tap flash is off so the two do not double. A tab is 44px tall, so
 *   no touch target is smaller.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { AnimatePresence, LayoutGroup, motion, type Variants } from "motion/react";
import { TabsListMatteBody, TabsTriggerMatteBody } from "@/worlds/matte/tabs";
import { byWorld, useExit, useFun, useMaterial, useTransition, useTravel } from "@/motion";
import { TabsListFlatBody, TabsTriggerFlatBody } from "@/worlds/flat/tabs";
import { TabsListDeviceBody, TabsTriggerDeviceBody } from "@/worlds/device/tabs";
import { TabsListPlainBody, TabsTriggerPlainBody } from "@/worlds/plain/tabs";
import { TabsListRackBody, TabsTriggerRackBody } from "@/worlds/rack/tabs";
import { TabsListHeatBody, TabsTriggerHeatBody } from "@/worlds/heat/tabs";
import { Select } from "@/components/select";

/** Past this many tabs the row is a Select. */
const MAX_TABS = 6;

type Ctx = {
  /** The open tab's value. */
  value: string;
  /** +1 when the newest tab sits after the previous one, -1 before it. */
  dir: 1 | -1;
  register: (value: string, el: HTMLElement | null) => void;
};
const TabsContext = createContext<Ctx | null>(null);
function useTabs() {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error("Tabs parts must be used inside <Tabs>");
  return ctx;
}

export type TabItem = {
  /** Which tab this is. Keep it unique. It is what `value` and onValueChange carry. */
  value: string;
  /** The words on the tab. Keep it to a word or two. */
  label: ReactNode;
  /** What shows when this tab is open. Only the open tab's panel is mounted, so state inside the others resets when you leave them. */
  panel?: ReactNode;
};

export type TabsProps = {
  /** The tabs, in order. They scroll when they do not fit; past six the row becomes a Select. */
  tabs: TabItem[];
  /** The open tab's value, when you control it. Pair it with onValueChange. Leave it out and the first tab starts open. */
  value?: string;
  /** Called with the new tab's value each time the open tab changes, by click, tap or key. */
  onValueChange?: (value: string) => void;
  /** The row's name, read out with each tab. It is never drawn. */
  label: string;
  /** Native: extra classes for the root, such as a width. */
  className?: string;
};

/** One row of tabs over the open tab's panel: the open tab in ink with a 2px rule, the others grey. For a view switch use Segmented. */
export function Tabs({ tabs, value: valueProp, onValueChange, label, className = "" }: TabsProps) {
  const [inner, setInner] = useState(tabs[0]?.value ?? "");
  const value = valueProp ?? inner;
  const group = useId();
  const change = (v: string) => {
    setInner(v);
    onValueChange?.(v);
  };

  /* Trigger elements, so the direction can come from their DOM order. */
  const triggers = useRef(new Map<string, HTMLElement>());
  const register = useCallback((v: string, el: HTMLElement | null) => {
    if (el) triggers.current.set(v, el);
    else triggers.current.delete(v);
  }, []);

  /* Derive the direction while rendering, so panels get it in the same pass as
     the new value, whether the value is controlled or not. */
  const [seen, setSeen] = useState(value);
  const [dir, setDir] = useState<1 | -1>(1);
  if (seen !== value) {
    setSeen(value);
    const from = triggers.current.get(seen);
    const to = triggers.current.get(value);
    if (from && to) setDir(from.compareDocumentPosition(to) & Node.DOCUMENT_POSITION_FOLLOWING ? 1 : -1);
    else {
      const a = tabs.findIndex((t) => t.value === seen);
      const b = tabs.findIndex((t) => t.value === value);
      if (a >= 0 && b >= 0) setDir(b > a ? 1 : -1);
    }
  }

  const many = tabs.length > MAX_TABS;
  return (
    <TabsContext.Provider value={{ value, dir, register }}>
      <LayoutGroup id={group}>
        <TabsPrimitive.Root value={value} onValueChange={change} className={"min-w-0 " + className}>
          {many ? (
            <Select aria-label={label} value={value} onValueChange={change} options={tabs.map((t) => ({ value: t.value, label: t.label }))} />
          ) : (
            <TabList label={label}>
              {tabs.map((t) => (
                <Tab key={t.value} value={t.value}>
                  {t.label}
                </Tab>
              ))}
            </TabList>
          )}
          <Panels>
            {tabs.map((t) => (
              <Panel key={t.value} value={t.value} regionLabel={many ? label : undefined}>
                {t.panel}
              </Panel>
            ))}
          </Panels>
        </TabsPrimitive.Root>
      </LayoutGroup>
    </TabsContext.Provider>
  );
}

/** What a list body gets from the contract: the extra classes, and the tablist's own attributes. A body adds its look and its data-body, and nothing else about what the list is. */
export type TabsListBodyProps = {
  className: string;
  rootProps: ComponentPropsWithoutRef<typeof TabsPrimitive.List>;
};

/** Press's list: the row of folder tabs standing on the plate's top edge. */
function PressListBody({ className, rootProps }: TabsListBodyProps) {
  /* The row sits 1px into the plate (-mb-px), above it (z-10), so the chosen tab's face, which runs to the row's foot,
     covers the plate's lit top edge and ring under it: tab and plate are one surface. The 1px of padding keeps the
     tab's ring from being clipped by the scroll. */
  return (
    <div data-body="press" className="relative z-10 -mb-px">
      <TabsPrimitive.List
        className={"-mx-px flex w-[calc(100%+2px)] items-end gap-0.5 overflow-x-auto px-px pt-px [scrollbar-width:none] " + className}
        {...rootProps}
      />
    </div>
  );
}

/** The row of tabs. It is a named group. */
function TabList({ label, children }: { label: string; children: ReactNode }) {
  const Body = byWorld(useMaterial(), { press: PressListBody, flat: TabsListFlatBody, device: TabsListDeviceBody, plain: TabsListPlainBody, rack: TabsListRackBody, heat: TabsListHeatBody, matte: TabsListMatteBody });
  return <Body className="" rootProps={{ "aria-label": label, children }} />;
}

/* isolate: the faces sit at -z-10 inside the tab, behind the label and the focus ring. The chosen tab is above its
   neighbours (z-10), so its face glides over them whichever way it goes. */
const triggerBase =
  "matter-target group/tab relative isolate inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap select-none font-title " +
  "text-fg-subtle transition-colors duration-(--dur-instant) ease-matter hover:text-fg data-[state=active]:z-10 data-[state=active]:text-fg " +
  "[-webkit-tap-highlight-color:transparent] enabled:pointer-coarse:active:text-fg " +
  "disabled:cursor-not-allowed disabled:text-fg-disabled " +
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus";

/* The radius is the body's: Press's tab is cut square at its foot. */
const SHAPE = "h-control-md px-control-pad-md text-body";

/** What a trigger body gets from the contract: the tab's value, its geometry on the control scale (without a radius), whether the sliding face belongs on this tab, and the button's attributes. A body adds its look, its radius and its data-body; the selected state is Radix's (aria-selected, data-state). */
export type TabsTriggerBodyProps = {
  value: string;
  /** The size and padding classes the control scale gives a tab. */
  shapeClass: string;
  /** Whether the sliding face (Press's raised tab, Flat's rule) belongs on this tab: it is the open one. */
  active: boolean;
  /** The spring the face slides on. */
  enter: ReturnType<typeof useTransition>;
  className: string;
  triggerRef: (el: HTMLButtonElement | null) => void;
  rootProps: Omit<ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>, "value" | "className" | "children">;
  children: ReactNode;
};

/** Press's tab: a folder tab cut from the plate's top edge. */
function PressTriggerBody({ value, shapeClass, active, enter, className, triggerRef, rootProps, children }: TabsTriggerBodyProps) {
  return (
    <TabsPrimitive.Trigger
      ref={triggerRef}
      value={value}
      data-body="press"
      className={[triggerBase, shapeClass, "rounded-t-control", className].join(" ")}
      {...rootProps}
    >
      {/* Every tab has its seated face: a tab a shade darker and lower than the plate. */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-1 bottom-0.5 -z-10 rounded-t-control bg-tray shadow-(--tray-shade) forced-colors:border group-hover/tab:bg-[color-mix(in_oklab,var(--tray),var(--fg)_4%)] group-active/tab:translate-y-(--press-depth) transition-colors duration-(--dur-instant) ease-matter"
      />
      {active && (
        <motion.span
          layoutId="tabs-indicator"
          transition={enter}
          aria-hidden="true"
          /* Standing forward: the plate's own face, lit on its top edge, open at its foot (the cast below is clipped). */
          className="absolute inset-x-0 top-0 bottom-0 -z-10 rounded-t-control bg-block shadow-(--plate-lift) [clip-path:inset(-4px_-4px_0_-4px)] forced-colors:border forced-colors:border-b-0 forced-colors:border-[Highlight] forced-colors:[forced-color-adjust:none]"
        />
      )}
      <span className={"matter-trim relative" + (!active ? " translate-y-0.5" : "")}>{children}</span>
    </TabsPrimitive.Trigger>
  );
}

/** One tab. Its label only changes color, so the tab never moves or resizes. */
function Tab({ value, children }: { value: string; children: ReactNode }) {
  const { value: current, register } = useTabs();
  const responsive = useTransition("responsive");
  const material = useMaterial();
  /* Fun mode: the chosen face glides on the glide spring. */
  const fun = useFun();
  const enter = fun ? fun.glide : responsive;
  const ref = useCallback((el: HTMLButtonElement | null) => register(value, el), [register, value]);
  const Body = byWorld(material, { press: PressTriggerBody, flat: TabsTriggerFlatBody, device: TabsTriggerDeviceBody, plain: TabsTriggerPlainBody, rack: TabsTriggerRackBody, heat: TabsTriggerHeatBody, matte: TabsTriggerMatteBody });

  return (
    <Body value={value} shapeClass={SHAPE} active={current === value} enter={enter} className="" triggerRef={ref} rootProps={{}}>
      {children}
    </Body>
  );
}

/** The positioned box the panels live in. */
function Panels({ children }: { children: ReactNode }) {
  /* Press's tabs stand on a plate: the panel box is that plate (the chosen tab joins it), square at the corner the
     first tab stands on. Every other body leaves the panel bare. */
  const plate = useMaterial() === "press";
  return (
    <div
      data-body={plate ? "press" : undefined}
      className={"relative " + (plate ? "rounded-surface rounded-tl-none bg-block px-control-pad-md pt-6 pb-4 shadow-(--plate-lift) forced-colors:border" : "pt-6")}
    >
      {children}
    </div>
  );
}

/** The content for one tab. Only the open panel is mounted. */
function Panel({ value, regionLabel, children }: { value: string; regionLabel?: string; children: ReactNode }) {
  const { value: current, dir } = useTabs();
  const enter = useTransition("responsive");
  const exit = useExit("responsive");
  const travel = useTravel();

  /* The first panel appears without a fade. Not through AnimatePresence initial={false}: that reaches
     every motion component inside the panel and swallows their own entrances, such as a list cascade. */
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);

  const variants: Variants = {
    in: (d: 1 | -1) => ({ opacity: 0, x: d * (travel / 2) }),
    show: { opacity: 1, x: 0, transition: enter },
    out: (d: 1 | -1) => ({ opacity: 0, x: -d * (travel / 4), transition: exit }),
  };
  const motionProps = {
    custom: dir,
    variants,
    initial: mounted.current ? "in" : false,
    animate: "show",
    exit: "out",
    className: "data-[state=inactive]:pointer-events-none",
  } as const;

  return (
    <AnimatePresence mode="popLayout" custom={dir}>
      {current === value &&
        (regionLabel ? (
          <motion.div key={value} role="region" aria-label={regionLabel} {...motionProps}>
            {children}
          </motion.div>
        ) : (
          <TabsPrimitive.Content key={value} value={value} forceMount asChild>
            <motion.div {...motionProps}>{children}</motion.div>
          </TabsPrimitive.Content>
        ))}
    </AnimatePresence>
  );
}
