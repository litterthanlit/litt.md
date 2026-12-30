/**
 * Avatar: a face for a person, a client or a company, and AvatarGroup, a stack of them. Props are `name`, `src`, `size`,
 * `status` and `company` (skills/matter-ui/taste/anatomies.md, Avatar).
 *
 * - The loud thing is the face: a picture when `src` is given (and loads), else the initials of `name` on a colour the
 *   name picks, the same one everywhere (one of the five data hues, by a hash). Nothing else is drawn at rest.
 * - Matte (worlds/matte/avatar.tsx) paints a small bright picture from the name in that colour, in place of the initials.
 * - A company (`company`) is not given a person's colour: its mark sits on the paper's white inside a hairline, and one with
 *   no mark is its initials in grey. A photo in `src` still comes first.
 * - Shape: a circle (rounded-pill, which is round in Depth and Matte and the world's own pill elsewhere). Three sizes: sm 24,
 *   md 32 (default) and lg 44. A photo gets an inset hairline so a white one keeps its edge.
 * - `status` ("online", "away", "busy" or "offline") draws a small dot at the lower right, and only then. The word is part of
 *   the accessible name ("Ines Duarte, online"), and the dot is never colour alone: online is a disc, away a crescent,
 *   busy a disc with a bar through it and offline a ring.
 * - Semantics: the avatar is one image named by the name (plus the status). Where the name is written beside it, set
 *   `aria-hidden` on the avatar like on any other element; it passes through with the other HTML attributes.
 * - AvatarGroup shows the first three and then a "+N" circle. It is one image whose label has every name: "Ines Duarte,
 *   Tomas Berg, Ava Okafor and 23 more", so no member is read twice. `total` is how many there are when you pass only the
 *   first few. One face is cut out of the next by a 2px mask, not a ring, so a stack looks right on any surface.
 * - Plain (tokens.css): grey initials with no disc, colour or edge, a square photo, and a stack that stands side by side.
 * - Static: no hover, no focus stop, no motion. Wrapping an avatar in a link or a button is the caller's job.
 */
import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { byWorld, useMaterial } from "@/motion";
import { AvatarMatteFace } from "@/worlds/matte/avatar";

/** Whether someone is there. Leave it out for no dot. */
export type AvatarStatus = "online" | "away" | "busy" | "offline";

type Size = "sm" | "md" | "lg";
type Hue = "blue" | "amber" | "teal" | "violet" | "rose";

/* Hue classes are literal strings, because Tailwind only generates what it can read. */
const FILL: Record<Hue, string> = {
  blue: "bg-data-blue-tint text-data-blue-text",
  amber: "bg-data-amber-tint text-data-amber-text",
  teal: "bg-data-teal-tint text-data-teal-text",
  violet: "bg-data-violet-tint text-data-violet-text",
  rose: "bg-data-rose-tint text-data-rose-text",
};

/* Press: fuller faces with ink letters, so none reads as brown or washed out on the blue. */
const PRESS_FILL: Record<Hue, string> = {
  blue: "bg-[color-mix(in_oklab,var(--data-blue)_var(--face-mix),white)] text-(--face-ink)",
  amber: "bg-[color-mix(in_oklab,color-mix(in_oklab,var(--data-amber),var(--status-warning-mark))_var(--face-mix),white)] text-(--face-ink)",
  teal: "bg-[color-mix(in_oklab,var(--data-teal)_var(--face-mix),white)] text-(--face-ink)",
  violet: "bg-[color-mix(in_oklab,var(--data-violet)_var(--face-mix),white)] text-(--face-ink)",
  rose: "bg-[color-mix(in_oklab,var(--data-rose)_var(--face-mix),white)] text-(--face-ink)",
};

/* The edge sits on its own layer above the fill and any photo. */
const EDGE: Record<Hue, string> = {
  blue: "shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--data-blue)_24%,transparent),var(--highlight)]",
  amber:
    "shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--data-amber)_24%,transparent),var(--highlight)]",
  teal: "shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--data-teal)_24%,transparent),var(--highlight)]",
  violet:
    "shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--data-violet)_24%,transparent),var(--highlight)]",
  rose: "shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--data-rose)_24%,transparent),var(--highlight)]",
};
/* Rack: a person is a plain full-strength tile with their letters in dark ink. */
const RACK_FILL: Record<Hue, string> = {
  blue: "bg-[var(--tile-blue-1)] text-[var(--tile-ink)]",
  amber: "bg-[var(--tile-orange-1)] text-[var(--tile-ink)]",
  teal: "bg-[var(--tile-mint-1)] text-[var(--tile-ink)]",
  violet: "bg-[var(--tile-lilac-1)] text-[var(--tile-ink)]",
  rose: "bg-[var(--tile-pink-1)] text-[var(--tile-ink)]",
};
const PHOTO_EDGE = "shadow-[inset_0_0_0_1px_var(--line)]";

const ORDER: Hue[] = ["blue", "amber", "teal", "violet", "rose"];

const BOX: Record<Size, string> = { sm: "size-6", md: "size-8", lg: "size-11" };
const SIDE: Record<Size, number> = { sm: 24, md: 32, lg: 44 };
const BOX_MIN: Record<Size, string> = {
  sm: "h-6 min-w-6",
  md: "h-8 min-w-8",
  lg: "h-11 min-w-11",
};
const TEXT: Record<Size, string> = {
  sm: "text-caption",
  md: "text-small",
  lg: "text-body",
};
/* A quarter of the size: 6, 8 and 11px. */
const LAP: Record<Size, string> = {
  sm: "-ml-1.5",
  md: "-ml-2",
  lg: "-ml-[11px]",
};
/* The next avatar and its 2px gap take that much of the right of a face (8, 10 and 13px), so --cover says how much and
   the initials are centred in what is left. A face nothing covers has none. */
const COVER: Record<Size, string> = { sm: "[--cover:8px]", md: "[--cover:10px]", lg: "[--cover:13px]" };
const UNCOVER = "pr-[var(--cover,0px)]";
/* The cut-outs are masks, so they work on any surface. A face behind the next one in a stack loses a circle 2px wider than
   the next face; centre and radius, in px, from this face's top left. The status dot cuts the same way from its own face. */
const CUT_NEXT: Record<Size, string> = {
  sm: "[mask-image:radial-gradient(circle_at_30px_12px,transparent_13.5px,#000_14px)]",
  md: "[mask-image:radial-gradient(circle_at_40px_16px,transparent_17.5px,#000_18px)]",
  lg: "[mask-image:radial-gradient(circle_at_55px_22px,transparent_23.5px,#000_24px)]",
};
const CUT_DOT: Record<Size, string> = {
  sm: "[mask-image:radial-gradient(circle_at_20px_20px,transparent_5.5px,#000_6px)]",
  md: "[mask-image:radial-gradient(circle_at_28px_28px,transparent_5.5px,#000_6px)]",
  lg: "[mask-image:radial-gradient(circle_at_39px_39px,transparent_6.5px,#000_7px)]",
};

/* The presence dot: 8, 8 and 10px, on the circle's edge with the surface's ring around it. Each state has its own
   shape, so none is colour alone: online a disc, away a crescent, busy a disc cut by a bar, offline a ring. The cuts
   are masks, so the surface shows through, in forced colors too. */
const DOT: Record<Size, string> = {
  sm: "size-2",
  md: "size-2",
  lg: "size-2.5",
};
const DOT_FILL: Record<AvatarStatus, string> = {
  online: "bg-[var(--status-success-mark)] forced-colors:bg-[Highlight]",
  away: "bg-[var(--status-warning-mark)] forced-colors:bg-[Highlight] [mask-image:radial-gradient(55%_55%_at_20%_20%,transparent_95%,#000_100%)]",
  busy:
    "bg-[var(--status-danger-mark)] forced-colors:bg-[Highlight] [mask-image:linear-gradient(#000,#000),linear-gradient(#000,#000)] " +
    "[mask-size:calc(100%-3px)_2px,100%_100%] [mask-position:center] [mask-repeat:no-repeat] [mask-composite:exclude]",
  offline: "border-[1.5px] border-solid border-fg-subtle",
};

const MAX_SHOWN = 3;

/** A 32-bit hash of a name, which also picks its hue, so the five come out about evenly: FNV-1a with a final mix. Case and outer spaces do not matter. */
function hashOf(name: string, seed: number): number {
  let h = (2166136261 ^ seed) >>> 0;
  for (const ch of name.trim().toLowerCase()) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return h >>> 0;
}

/** The first letter of the first two words that have one. "@stripe.com" is S and "Ines Duarte" is ID. */
function initialsOf(name: string): string {
  const out: string[] = [];
  for (const word of name.split(/\s+/)) {
    const letter = /\p{L}/u.exec(word)?.[0];
    if (letter) out.push(letter.toLocaleUpperCase());
    if (out.length === 2) break;
  }
  return out.join("");
}

/** What a screen reader says: the name, then the status word when there is one. */
const nameOf = (name: string, status?: AvatarStatus) =>
  status ? `${name}, ${status}` : name;

/* A group sets the size of every avatar in it, so a child cannot disagree. */
const GroupContext = createContext<{ size: Size } | null>(null);

export type AvatarProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Who or what it is, such as "Ines Duarte" or "Stripe". It makes the initials and their colour, or Matte's painting, and it names the avatar for a screen reader. */
  name: string;
  /** A photo or a logo. If it is missing or fails to load, the initials show instead. */
  src?: string;
  /** Sm is 24, md is 32 and lg is 44. Inside an AvatarGroup the group's size wins. */
  size?: Size;
  /** Whether they are there: a dot at the lower right, and the word in the avatar's name ("Ines Duarte, online"). Leave it out for no dot. */
  status?: AvatarStatus;
  /** It is a company, not a person. Pass its mark (an svg), which is sized to half the face, or `true` when it has none, for quiet grey initials. */
  company?: ReactNode;
};

/** A face: a photo, or the initials of the name on a colour the name picks. A status dot shows only when `status` is set. */
export function Avatar({
  name,
  src,
  size: own = "md",
  status,
  company,
  className = "",
  ...rest
}: AvatarProps) {
  const size = useContext(GroupContext)?.size ?? own;
  /* Heat's faces are square, as everything of Heat's is. The presence dot stays a dot. */
  const material = useMaterial();
  const press = material === "press";
  const face = byWorld(material, { press: "rounded-pill", heat: "rounded-none", rack: "rounded-none" });
  /* Matte and Rack mix the hash another way, so the sample team does not come out two of a colour. */
  const seed = hashOf(name, byWorld(material, { press: 0, matte: 28, rack: 28 }));
  const tone = ORDER[seed % ORDER.length]!;
  /* A world may draw the face itself, from the name's hue and number. */
  const Painting = byWorld<ComponentType<{ hue: Hue; seed: number; size: number }> | null>(material, { press: null, matte: AvatarMatteFace });
  /* A photo that failed stays failed until the address changes. */
  const [failed, setFailed] = useState<string | undefined>(undefined);
  const photo = src !== undefined && src !== "" && failed !== src;
  const img = useRef<HTMLImageElement>(null);

  /* A photo that failed before hydration fired its error with nothing listening yet. decode() rejects for one that is broken. */
  useLayoutEffect(() => {
    const el = img.current;
    if (!el?.complete) return;
    let live = true;
    el.decode().catch(() => live && setFailed(src));
    return () => {
      live = false;
    };
  }, [src]);

  const isCompany = company !== undefined && company !== null && company !== false;
  /* A mark on its own white, or grey initials: neither takes a hue. */
  const mark = isCompany && company !== true && !photo;
  const fill = !isCompany ? (press ? PRESS_FILL : material === "rack" ? RACK_FILL : FILL)[tone] : mark ? "bg-surface-1 text-fg" : "bg-[color-mix(in_oklab,var(--fg)_8%,transparent)] text-fg-muted";

  return (
    <span
      data-depth-part="avatar"
      data-avatar-tone={isCompany ? undefined : tone}
      data-avatar-size={size}
      data-avatar-media={photo ? "" : undefined}
      data-avatar-status={status}
      role="img"
      aria-label={nameOf(name, status)}
      data-body={material === "heat" ? "heat" : undefined}
      className={`relative inline-grid shrink-0 select-none place-items-center ${face} ${BOX[size]} ${className}`}
      {...rest}
    >
      {/* The face clips its photo to the circle; the dot sits outside it, on the edge. */}
      <span
        aria-hidden="true"
        className={`absolute inset-0 grid place-items-center overflow-hidden ${face} ${fill} ${status ? CUT_DOT[size] : ""}`}
      >
        {photo ? (
          <img
            ref={img}
            src={src}
            alt=""
            draggable={false}
            className="absolute inset-0 size-full object-cover"
            onError={() => setFailed(src)}
          />
        ) : mark ? (
          <span className="grid size-1/2 place-items-center [&>svg]:size-full">{company}</span>
        ) : Painting && !isCompany ? (
          <Painting hue={tone} seed={seed} size={SIDE[size]} />
        ) : (
          <span className={`matter-trim ${press || material === "rack" ? "font-title" : "font-normal"} ${UNCOVER} ${TEXT[size]}`}>
            {initialsOf(name)}
          </span>
        )}
        <span
          data-avatar-edge=""
          className={`pointer-events-none absolute inset-0 ${face} ${mark ? "shadow-[inset_0_0_0_1px_var(--line-strong)] forced-colors:border" : `in-[[data-material=flat],[data-material=matte]]:shadow-none ${photo ? PHOTO_EDGE : isCompany ? "forced-colors:border" : press ? "shadow-(--highlight)" : material === "rack" ? "forced-colors:border" : EDGE[tone]}`}`}
        />
      </span>
      {status && (
        <span
          aria-hidden="true"
          data-avatar-dot={status}
          className={`absolute right-0 bottom-0 rounded-pill ${DOT[size]} ${DOT_FILL[status]}`}
        />
      )}
    </span>
  );
}

export type AvatarGroupProps = Omit<
  HTMLAttributes<HTMLSpanElement>,
  "children" | "role" | "aria-label"
> & {
  /** The Avatars, first in front. Three show; every name is in the group's label. Pass only the first few and set `total` when there are more. */
  children: ReactNode;
  /** Sm is 24, md is 32 and lg is 44. Every avatar in the group takes it. */
  size?: Size;
  /** How many people there are in all, for when you pass only the first few. Leave it out to count the children. */
  total?: number;
};

/* The names of the Avatars in a node, looking through wrappers (a motion span around one, say), in order. */
function namesIn(node: ReactNode): string[] {
  return Children.toArray(node).flatMap((c) => {
    if (!isValidElement(c)) return [];
    const p = c.props as {
      name?: unknown;
      status?: AvatarStatus;
      children?: ReactNode;
    };
    return typeof p.name === "string"
      ? [nameOf(p.name, p.status)]
      : namesIn(p.children);
  });
}

/** The first three Avatars overlapping, the first on top, then a "+N" circle. One image to a screen reader, labelled with every name. */
export function AvatarGroup({
  children,
  size = "md",
  total,
  className = "",
  ...rest
}: AvatarGroupProps) {
  const all = Children.toArray(children).filter(isValidElement);
  const shown = all.slice(0, MAX_SHOWN);
  const count = Math.max(total ?? 0, all.length);
  const more = count - shown.length;
  const names = namesIn(all);
  const label = [
    ...names,
    ...(count > names.length ? [`${count - names.length} more`] : []),
  ];
  const said =
    label.length > 1
      ? `${label.slice(0, -1).join(", ")} and ${label[label.length - 1]}`
      : (label[0] ?? "No one");
  /* The round cuts and the overlap are for round faces. Heat's square ones stand side by side. */
  const square = byWorld(useMaterial(), { press: false, heat: true, rack: true });
  /* Rack's are tiles, so they stand shoulder to shoulder. */
  const apart = useMaterial() === "rack" ? "" : "gap-1";
  const wrap = "relative inline-flex shrink-0 " + (square ? "rounded-none" : "rounded-pill");
  /* Every face but the last drawn is cut where the next one overlaps it. */
  const drawn = shown.length + (more > 0 ? 1 : 0);
  /* isolate keeps the stack's z-index inside the group, so it never rises above a sticky header. A role of img makes the
     children presentational, so the label is the only thing read. */
  return (
    <GroupContext.Provider value={{ size }}>
      <span
        role="img"
        aria-label={said}
        data-avatar-group=""
        {...rest}
        className={`isolate inline-flex flex-wrap items-center ${square ? apart : ""} ${className}`}
      >
        {shown.map((child, i) => (
          <span
            key={child.key ?? i}
            aria-hidden="true"
            style={{ zIndex: shown.length - i }}
            className={`${wrap} ${!square && i > 0 ? LAP[size] : ""} ${!square && i < drawn - 1 ? `${CUT_NEXT[size]} ${COVER[size]}` : ""}`}
          >
            {child}
          </span>
        ))}
        {more > 0 && (
          <span
            aria-hidden="true"
            className={`${wrap} ${!square && shown.length > 0 ? LAP[size] : ""}`}
          >
            <span
              data-depth-part="avatar"
              data-avatar-more=""
              className={`inline-grid select-none place-items-center ${square ? "rounded-none" : "rounded-pill"} bg-surface-2 px-1 text-caption tabular-nums font-normal text-fg-muted shadow-[inset_0_0_0_1px_var(--line)] in-[[data-material=flat]]:bg-surface-3 in-[[data-material=matte]]:bg-[color-mix(in_oklab,var(--fg)_6%,transparent)] in-[[data-material=flat],[data-material=matte]]:shadow-none ${BOX_MIN[size]}`}
            >
              <span className={`matter-trim ${UNCOVER}`}>+{more}</span>
            </span>
          </span>
        )}
      </span>
    </GroupContext.Provider>
  );
}
