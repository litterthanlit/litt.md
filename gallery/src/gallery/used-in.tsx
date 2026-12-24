/**
 * The quiet line under a part's description: "Used in Team, Settings", or on a block or screen "Made with Sparkline,
 * Stat". Read from the blocks' imports (scripts/gen-parts.mjs), so nobody keeps it by hand. At most four, only what
 * exists in the world you are in, and no line when there is nothing to say.
 */
import { Fragment } from "react";
import { MADE_WITH } from "@/generated/parts";
import type { Material } from "./look";
import { partOrder } from "./part-index";
import { routeHref } from "./route";

const LINK =
  "matter-target relative inline-flex min-h-6 min-w-6 items-center rounded-control text-fg underline underline-offset-4 pointer-coarse:min-h-control-md " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";

export function UsedIn({ material, id }: { material: Material; id: string }) {
  const made = MADE_WITH[material] ?? {};
  const all = partOrder(material);
  const own = made[id];
  const label = own ? "Made with" : "Used in";
  const links = (own
    ? own.flatMap((part) => all.find((p) => p.id === part) ?? [])
    : all.filter((p) => (made[p.id] as readonly string[] | undefined)?.includes(id))
  ).slice(0, 4);
  if (!links.length) return null;
  return (
    <nav aria-label={label} data-used-in="" className="text-small text-fg-muted">
      {label}{" "}
      {links.map((part, i) => (
        <Fragment key={part.id}>
          <a href={routeHref(part.route)} className={LINK}>
            {part.title}
          </a>
          {i < links.length - 1 && ", "}
        </Fragment>
      ))}
    </nav>
  );
}
