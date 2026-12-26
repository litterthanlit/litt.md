/**
 * The look of the page, strict (plans/019): each world is closed, so a page in a world (#device, #device/button) shows
 * that world alone, in its own accent, face, shape and Calm, and every other page shows the gallery's, Flat. Nothing is
 * chosen: there is no Customize panel, nothing saved and no link's look applied. The material follows the address
 * (worldOfHash in look.ts), on <html> like data-theme, which index.html paints first.
 *
 * The context keeps the shape the Customize panel had (type, shape, the look, a link), so look.ts's looks, their links
 * and the sentences they produce can come back with it; today every setter but the theme is a no-op and every value is
 * the world's own.
 *
 * The home page is the one exception: it shows the world you were in last (Matte on a first visit), and its world row
 * changes it in place. index.html paints the same first frame from a hand copy.
 *
 * The theme stays a choice (light, dark or the system's): data-theme on <html>, under its own key, as the pre-paint
 * script reads it.
 *
 * Heat alone has one more: black by day. It is the dark theme held on <html> while the address is in Heat, kept under
 * its own key. Asking for the light theme there asks for paper again, so the header's switch is never a dead control.
 */
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { LIMITS, PILL } from "@/motion/rules";

/* Rack opens square (tokens.css): its --radius-control, one of SHAPES. */
const RACK_RADIUS = 2;
import { GALLERY_LOOK, materialOf, MATERIALS, worldOfPath, worldPageOf, type Look, type Material } from "./look";
import { NAV_EVENT } from "./route";
import { useTypefaces, type Typeface } from "./typeface";

/**
 * A theme, accent, material or shape switch is instant (foundations.md, Motion): every hover fade on the page would
 * otherwise run at once. Transitions are off while the change is written and the styles are worked out, then back on.
 */
function instantly(change: () => void) {
  const off = document.createElement("style");
  off.textContent = "*,*::before,*::after{transition:none!important}"; // matter-allow: turns every transition off for the one frame a theme is written
  document.head.append(off);
  change();
  void getComputedStyle(document.body).color; // work the new styles out while nothing transitions
  off.remove();
}
export type ThemeChoice = "system" | "light" | "dark";
const THEME_KEY = "matter-gallery:theme";
const WORLD_KEY = "matter-gallery:world";

const HEAT_DAY_KEY = "matter-gallery:heat-day";
/** Heat by day: its sepia paper, the default, or black as at night. */
export type HeatDay = "paper" | "black";

const writeTheme = (t: ThemeChoice) => {
  if (t === "system") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", t);
};
const stored = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const store = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
};

/** The home page's address, under / or /systems/. A legacy hash that names a page is not home. */
const atHome = () => /^\/(systems\/?)?(index\.html)?$/.test(location.pathname) && /^(#(systems)?)?$/.test(location.hash);

/** The world the address is in; on the home page the last one a visit was in. */
function worldNow(): Material {
  if (atHome()) {
    const last = lastWorld();
    if (last) return last;
  }
  return worldOfPath(location.pathname, location.hash);
}

const remember = (world: Material) => store(WORLD_KEY, world);

/** The last world a visit was in, so a page of the gallery's own keeps pointing there; null before the first. */
export const lastWorld = (): Material | null => MATERIALS.find((m) => m.id === stored(WORLD_KEY))?.id ?? null;

type Ctx = {
  /** Light, dark or the system's, on <html> as data-theme. */
  theme: ThemeChoice;
  setTheme: (t: ThemeChoice) => void;
  heatDay: HeatDay;
  setHeatDay: (day: HeatDay) => void;
  /** Whether Heat's black by day is holding the page dark now. */
  blackByDay: boolean;
  /** The theme the page is shown in: the choice, or dark while black by day holds it. What a theme control shows. */
  shownTheme: ThemeChoice;
  typefaces: Typeface[];
  typeface: Typeface;
  setTypeface: (id: string) => void;
  /** Control radius in px (PILL for the pill), the locked one when nothing is chosen. */
  radius: number;
  lockedRadius: number;
  setRadius: (r: number) => void;
  /** Changes the home page's world in place. A world's own address still decides everywhere else. */
  chooseWorld: (world: Material) => void;
  /** The accent and motion every page shows: the link's while the address names one, else your own. */
  look: Look;
  /** The one write for the accent and motion. During a preview it keeps the link's look first, then applies the patch. */
  setLook: (patch: Partial<Look>) => void;
  /** Set only while the address names a look that differs from your own. */
  link: LinkedLook | null;
  /** Whether anything shown differs from the gallery's defaults. */
  modified: boolean;
  /** Type, shape and your look back to the gallery's defaults, and the end of any preview. */
  reset: () => void;
};

/** A look from the address: keep it (it becomes yours, saved), or drop it (out of the address, back to yours). */
export type LinkedLook = { look: Look; keep: () => void; drop: () => void };

const CustomizeContext = createContext<Ctx | null>(null);

export function CustomizeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeChoice>(() => {
    const t = stored(THEME_KEY);
    return t === "light" || t === "dark" ? t : "system";
  });
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const [heatDay, setHeatDayState] = useState<HeatDay>(() => (stored(HEAT_DAY_KEY) === "black" ? "black" : "paper"));
  const setHeatDay = (day: HeatDay) => {
    setHeatDayState(day);
    store(HEAT_DAY_KEY, day);
  };

  /* The world the address is in, and on the home page the last one visited. */
  const [material, setMaterial] = useState(worldNow);
  useEffect(() => {
    const read = () => {
      setMaterial(worldNow());
      const visited = worldPageOf(location.pathname, location.hash);
      if (visited) remember(visited.id);
    };
    read();
    window.addEventListener(NAV_EVENT, read);
    window.addEventListener("hashchange", read);
    window.addEventListener("popstate", read);
    return () => {
      window.removeEventListener(NAV_EVENT, read);
      window.removeEventListener("hashchange", read);
      window.removeEventListener("popstate", read);
    };
  }, []);
  const look = useMemo<Look>(() => ({ ...GALLERY_LOOK, material }), [material]);
  const blackByDay = material === "heat" && heatDay === "black";
  const setTheme = (t: ThemeChoice) => {
    themeRef.current = t;
    setThemeState(t);
    instantly(() => writeTheme(t));
    store(THEME_KEY, t);
    if (material === "heat" && t === "light") setHeatDay("paper");
  };
  useLayoutEffect(() => {
    if (!blackByDay) return;
    instantly(() => writeTheme("dark"));
    return () => instantly(() => writeTheme(themeRef.current));
  }, [blackByDay, theme]);

  /* The world's own face and shape: Flat at the Pill, Plain and Heat square, Rack at 2px, Press and Device at Matter UI's
     control radius, all from tokens.css with nothing written. */
  const typefaces = useTypefaces(material);
  const typeface = typefaces[0]!;
  const lockedRadius = material === "flat" ? PILL : material === "matte" ? 14 : material === "plain" || material === "heat" ? 0 : material === "rack" ? RACK_RADIUS : LIMITS.control;

  /* Only the material is written, on <html>; whatever an older visit left on <body> or <html> is taken off. */
  useLayoutEffect(() => instantly(() => {
    document.documentElement.style.removeProperty("--font-choice");
    document.body.style.removeProperty("--radius-control");
    document.body.style.removeProperty("--radius-surface");
    delete document.body.dataset.accent;
    const attribute = materialOf(material).attribute;
    if (attribute) document.documentElement.dataset.material = attribute;
    else delete document.documentElement.dataset.material;
  }), [material]);

  const value = useMemo<Ctx>(
    () => ({
      theme,
      setTheme,
      heatDay,
      setHeatDay,
      blackByDay,
      shownTheme: blackByDay ? "dark" : theme,
      typefaces,
      typeface,
      setTypeface: () => {},
      radius: lockedRadius,
      lockedRadius,
      setRadius: () => {},
      chooseWorld: (world: Material) => {
        remember(world);
        /* The wall stays where it is on screen: the line above it can be a little taller in one world's type. */
        const wall = scrollY > 0 ? document.querySelector("[data-home-wall]") : null;
        const top = wall?.getBoundingClientRect().top;
        instantly(() => flushSync(() => setMaterial(world)));
        if (!wall || top === undefined) return;
        const keep = () => scrollBy(0, wall.getBoundingClientRect().top - top);
        keep();
        /* Once more when the new world's type has arrived, if that is soon enough to be before you scroll. */
        const at = performance.now();
        void document.fonts.ready.then(() => performance.now() - at < 500 && keep());
      },
      look,
      setLook: () => {},
      link: null,
      modified: false,
      reset: () => {},
    }),
    /* The setters write state, <html> and storage; setTheme also reads the world, which look carries. */
    [theme, heatDay, blackByDay, typefaces, typeface, lockedRadius, look],
  );

  return <CustomizeContext.Provider value={value}>{children}</CustomizeContext.Provider>;
}

export function useCustomize(): Ctx {
  const ctx = useContext(CustomizeContext);
  if (!ctx) throw new Error("useCustomize needs a <CustomizeProvider>");
  return ctx;
}

/** Whether the page is dark right now: the theme choice, or the system's when the choice is System. */
export function useDark(): boolean {
  const { theme, blackByDay } = useCustomize();
  const [systemDark, setSystemDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const on = () => setSystemDark(media.matches);
    media.addEventListener("change", on);
    return () => media.removeEventListener("change", on);
  }, []);
  return blackByDay || (theme === "system" ? systemDark : theme === "dark");
}

